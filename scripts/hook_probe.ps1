# AgentFocus hook forwarder.
#
# Codex invokes this for UserPromptSubmit / PermissionRequest / Stop, passing a
# UTF-8 JSON payload on stdin.
#
#   - PermissionRequest: POST to /approval and BLOCK until AgentFocus returns the
#     user's decision, then emit that decision on stdout in the format Codex
#     expects (hookSpecificOutput). Codex reads stdout to allow/deny without
#     prompting. "skip" -> emit nothing, so Codex falls back to its own prompt.
#   - Other events: POST to /hook fire-and-forget (don't block Codex).
#
# Encoding: read and forward raw UTF-8 BYTES. On zh-CN Windows the default is
# GBK; decoding then re-encoding corrupts the Chinese `description` and breaks the
# JSON. Decode a copy to read the top-level event name.
#
# Must never fail or hang Codex unexpectedly: errors are swallowed and we exit 0.
# (The long block on /approval is intentional; timeout is set high in config.toml.)

$ErrorActionPreference = 'Stop'

$bytes = $null
try {
    $stdin = [Console]::OpenStandardInput()
    $ms = New-Object System.IO.MemoryStream
    $stdin.CopyTo($ms)
    $bytes = $ms.ToArray()
} catch {}

if (-not $bytes -or $bytes.Length -eq 0) { exit 0 }

if ($bytes.Length -gt 65536) { exit 0 }
try {
    $port = 27182
    $configPath = Join-Path $env:APPDATA 'AgentFocus/config.json'
    if (Test-Path -LiteralPath $configPath) {
        $configured = (ConvertFrom-Json ([IO.File]::ReadAllText($configPath))).hookServerPort
        if ($null -ne $configured) {
            if (($configured -isnot [int] -and $configured -isnot [long]) -or $configured -lt 1 -or $configured -gt 65535) { exit 0 }
            $port = $configured
        }
    }
    $active = Join-Path $env:APPDATA 'AgentFocus/auth/active.port'
    if (Test-Path -LiteralPath $active) {
        $actual = [int]([IO.File]::ReadAllText($active))
        if ($actual -lt 1 -or $actual -gt 65535) { exit 0 }
        $port = $actual
    }
    $hookTokenPath = Join-Path $env:APPDATA 'AgentFocus/auth/hook.token'
    $hookToken = [System.IO.File]::ReadAllText($hookTokenPath).Trim()
    if ($hookToken -notmatch '^[a-f0-9]{64}$') { exit 0 }
    $hookHeaders = @{ Authorization = 'Bearer ' + $hookToken }
} catch { exit 0 }

$text = [System.Text.Encoding]::UTF8.GetString($bytes)

try { $payload = ConvertFrom-Json -InputObject $text -ErrorAction Stop } catch { exit 0 }
if ($payload.agent -and $payload.agent -ne 'codex') { exit 0 }
if ($payload.hook_event_name -ceq 'PermissionRequest') {
    # Synchronous: ask AgentFocus, block for the user's decision.
    try {
        $resp = Invoke-WebRequest `
            -MaximumRedirection 0 `
            -Uri "http://127.0.0.1:$port/approval" `
            -Method Post `
            -Headers $hookHeaders `
            -ContentType 'application/json; charset=utf-8' `
            -Body $bytes `
            -TimeoutSec 600 `
            -UseBasicParsing
        $decision = (ConvertFrom-Json $resp.Content).decision
    } catch {
        # AgentFocus unreachable: skip (let Codex decide).
        $decision = 'skip'
    }

    if ($decision -eq 'allow' -or $decision -eq 'deny') {
        $out = '{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"' + $decision + '"}}}'
        [Console]::Out.Write($out)
        [Console]::Out.Flush()
    }
    # skip -> emit nothing; Codex uses its normal approval flow.
    exit 0
}

# Non-PermissionRequest: fire-and-forget to /hook.
try {
    Invoke-WebRequest `
        -MaximumRedirection 0 `
        -Uri "http://127.0.0.1:$port/hook" `
        -Method Post `
            -Headers $hookHeaders `
        -ContentType 'application/json; charset=utf-8' `
        -Body $bytes `
        -TimeoutSec 2 `
        -UseBasicParsing | Out-Null
} catch {}

exit 0
