# Official Windows distribution. Uses a non-exported certificate from CurrentUser\My.
param(
 [string]$Thumbprint = $env:AGENTFOCUS_CERT_THUMBPRINT,
 [string]$Previous,
 [ValidatePattern('^v[0-9]+\.[0-9]+\.[0-9]+$')][string]$PreviousVersion
)
$ErrorActionPreference='Stop'
if ($Thumbprint -notmatch '^[A-Fa-f0-9]{40}$') { throw 'Release requires a code signing certificate thumbprint.' }
$cert=Get-Item -LiteralPath "Cert:\CurrentUser\My\$Thumbprint"
if (!$cert.HasPrivateKey -or $cert.NotAfter -le (Get-Date) -or $cert.NotBefore -gt (Get-Date) -or $cert.EnhancedKeyUsageList.ObjectId -notcontains '1.3.6.1.5.5.7.3.3') { throw 'Invalid signing certificate.' }
$pin=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($cert.RawData)).Replace('-','')
$tool=(Get-Command signtool.exe -CommandType Application -ErrorAction Stop).Source
function Confirm-ReleaseSignature([string]$Path) {
 & $tool verify /pa /all /v $Path
 if ($LASTEXITCODE) { throw 'Windows verification failed.' }
 $sig=Get-AuthenticodeSignature -LiteralPath $Path
 if ($sig.Status -ne 'Valid' -or !$sig.TimeStamperCertificate -or $sig.SignerCertificate.Thumbprint -ne $Thumbprint) { throw 'Untrusted publisher or missing timestamp.' }
}
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
 if (Test-Path -LiteralPath dist) { throw 'Choose a clean build tree without dist.' }
 go vet ./...
 if ($LASTEXITCODE) { throw 'Vet failed.' }
 go test ./...
 if ($LASTEXITCODE) { throw 'Tests failed.' }
 node --test scripts/agents.test.cjs scripts/arcade.test.cjs scripts/plugins.test.cjs
 if ($LASTEXITCODE) { throw 'Node tests failed.' }
 python -B scripts/desktop_test.py
 if ($LASTEXITCODE) { throw 'UI regression failed.' }
 $stage=New-Item -ItemType Directory -Path (Join-Path $PWD ('.stage-'+[guid]::NewGuid()))
 $exe=Join-Path $stage.FullName 'AgentFocus.exe'
 $setup=Join-Path $stage.FullName 'AgentFocus-Setup.exe'
 go build -trimpath -buildvcs=false -ldflags="-H windowsgui -s -w -X agentfocus/internal/updater.Publisher=$pin" -o $exe ./cmd/agentfocus
 if ($LASTEXITCODE) { throw 'Build failed.' }
 & $tool sign /sha1 $Thumbprint /fd SHA256 /tr https://timestamp.digicert.com /td SHA256 $exe
 if ($LASTEXITCODE) { throw 'Signing failed.' }
 Confirm-ReleaseSignature $exe
 Copy-Item -LiteralPath $exe -Destination $setup
 Confirm-ReleaseSignature $setup
 python -B scripts/bridge_test.py $exe
 if ($LASTEXITCODE) { throw 'ACP bridge validation failed.' }
 Copy-Item -LiteralPath integrations/agentfocus.cjs,docs/agent-hub.md,docs/agent-hub.zh-CN.md,docs/agent-icons.md,docs/ICON-NOTICES.txt,LICENSE -Destination $stage.FullName
 if ($Previous) {
  if (!$PreviousVersion) { throw 'PreviousVersion required.' }
  Confirm-ReleaseSignature $Previous
  go run ./cmd/patchgen $Previous $exe (Join-Path $stage.FullName "from-$PreviousVersion.afd")
  if ($LASTEXITCODE) { throw 'Delta verification failed.' }
 }
 Get-ChildItem -LiteralPath $stage.FullName -File | Get-FileHash -Algorithm SHA256 | ForEach-Object { "$($_.Hash)  $([IO.Path]::GetFileName($_.Path))" } | Set-Content -Encoding ascii (Join-Path $stage.FullName 'SHA256SUMS')
 Rename-Item -LiteralPath $stage.FullName -NewName dist
} finally {
 if ($stage -and $stage.Parent.FullName -eq $PWD.Path -and $stage.Name -match '^\.stage-[0-9a-f-]{36}$' -and (Test-Path -LiteralPath $stage.FullName)) {
  Get-ChildItem -LiteralPath $stage.FullName -File -Attributes !ReparsePoint | Remove-Item
  [IO.Directory]::Delete($stage.FullName)
 }
 Pop-Location
}
