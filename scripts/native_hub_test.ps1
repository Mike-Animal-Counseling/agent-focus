# Isolated Windows UI smoke test. Does not touch the real installation or agent files.
param([Parameter(Mandatory=$true)][string]$Preview)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$base=(Resolve-Path -LiteralPath $Preview).Path
$root=[IO.Path]::GetTempPath()
$folder=Join-Path $root ('af07-hub-'+[guid]::NewGuid())
$null=New-Item -Type Directory -Path $folder
$env:APPDATA=$env:USERPROFILE=$env:LOCALAPPDATA=$folder
$env:CODEX_HOME=Join-Path $folder '.codex'
$null=New-Item -Type Directory -Path (Join-Path $folder '.config\opencode')
$null=New-Item -Type Directory -Path (Join-Path $folder 'AgentFocus')
[IO.File]::WriteAllText((Join-Path $folder 'AgentFocus\language.txt'),'en')
$exe=Join-Path $folder 'Programs\AgentFocus\AgentFocus.exe'
$plugin=Join-Path $folder '.config\opencode\plugins\agentfocus.js'
function Find-HubElement([string]$property,[string]$value){
 $filter=New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::$property,$value)
 for($i=0;$i -lt 40;$i++){
  Start-Sleep -Milliseconds 350
  $process.Refresh()
  if($process.HasExited){throw 'Unexpected process exit'}
  if($process.MainWindowHandle -eq [IntPtr]::Zero){continue}
  $window=[Windows.Automation.AutomationElement]::FromHandle($process.MainWindowHandle)
  $element=$window.FindFirst([Windows.Automation.TreeScope]::Descendants,$filter)
  if($value -eq 'OpenCode'){
    $element=$window.FindAll([Windows.Automation.TreeScope]::Descendants,$filter)|Where-Object {$_.Current.ControlType -eq [Windows.Automation.ControlType]::CheckBox}|Select-Object -First 1
  }
  if($element){return $element}
 }
 throw "Missing control $value"
}
function Invoke-HubButton($button){
 $button.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
}
function Test-HubView($path,$arg){
 $info=New-Object Diagnostics.ProcessStartInfo
 $info.FileName=$path
 $info.Arguments=$arg
 $info.WorkingDirectory=$folder
 $info.UseShellExecute=$false
 $process=[Diagnostics.Process]::Start($info)
 try{
  $save=Find-HubElement 'AutomationIdProperty' 'save'
  if(!$arg){
   Invoke-HubButton $save
   for($i=0;$i -lt 40 -and !(Test-Path $exe);$i++){Start-Sleep -Milliseconds 400}
   if(!(Test-Path $exe)){throw 'Setup failed'}
   $null=Find-HubElement 'NameProperty' 'Launch AgentFocus'
   'PASS native installation'
  }else{
   $null=Find-HubElement 'NameProperty' 'Agent Hub'
   $sw=Find-HubElement 'NameProperty' 'OpenCode'
   $sw.GetCurrentPattern([Windows.Automation.TogglePattern]::Pattern).Toggle()
   Start-Sleep -Milliseconds 450
   Invoke-HubButton $save
   for($i=0;$i -lt 30 -and !(Test-Path $plugin);$i++){Start-Sleep -Milliseconds 300}
   if(!(Test-Path $plugin)){throw 'OpenCode plugin missing'}
   'PASS native Agent Hub opt-in and plugin write'
  }
 }finally{
  if(!$process.HasExited){$null=$process.CloseMainWindow();if(!$process.WaitForExit(5000)){$process.Kill();$process.WaitForExit()}}
 }
}
try{
 Test-HubView (Join-Path $base 'AgentFocus-Setup.exe') ''
 Test-HubView $exe '-settings'
}finally{
 Start-Sleep -Seconds 3
 $item=Get-Item -LiteralPath $folder
 if($item.Parent.FullName -eq (Resolve-Path $root).Path.TrimEnd('\') -and $item.Name -match '^af07-hub-[a-f0-9-]{36}$' -and !($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){
  $all=Get-ChildItem -LiteralPath $folder -Recurse -Force
  if(!($all|Where-Object {$_.Attributes -band [IO.FileAttributes]::ReparsePoint})){
   try{
    foreach($f in $all){if(!$f.PSIsContainer){$s=[IO.File]::Open($f.FullName,'Open','Read','None');$s.Close()}}
    Remove-Item -LiteralPath $item.FullName -Recurse -Force
   }catch{Write-Warning "Locked fixture $folder"}
  }
 }
}
