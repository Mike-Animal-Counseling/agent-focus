"""Real tray and WebView2, isolated profile, no network except loopback."""
import os,sys,json,subprocess as sp,socket,tempfile,time,urllib.request
from pathlib import Path
exe=Path(sys.argv[1]).resolve(strict=True)
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
with tempfile.TemporaryDirectory(prefix='af080-recovery-') as folder,socket.socket() as held:
 env={**os.environ,'APPDATA':folder,'LOCALAPPDATA':folder,'USERPROFILE':folder,'CODEX_HOME':str(Path(folder)/'.codex')}
 held.bind(('127.0.0.1',0));held.listen()
 preferred=held.getsockname()[1]
 base=Path(folder)/'AgentFocus';base.mkdir()
 (base/'config.json').write_text(json.dumps(dict(hookServerPort=preferred,relaxEnabled=False)))
 (base/'language.txt').write_text('en')
 (base/'desktop.json').write_text(json.dumps(dict(Open=False,DoNotDisturb=True,Language='en',Timeout=30,Delay=3)))
 auth=base/'auth'
 last=''
 def request(route,body):
  req=urllib.request.Request(f'http://127.0.0.1:{port}/'+route,json.dumps(body).encode(),{'Authorization':'Bearer '+token,'Content-Type':'application/json'})
  return opener.open(req,timeout=2).read()
 def state():return json.loads(request('tasks',{'Action':'state'}))
 for restart in [False,True]:
  app=sp.Popen([exe],env=env,cwd=folder)
  view=None
  try:
   for _ in range(90):
    try:
     port=int((auth/'active.port').read_text())
     token=(auth/'hook.token').read_text()
     if token!=last and port!=preferred and state()['Recovered']==restart:break
    except (OSError,ValueError):pass
    time.sleep(.1)
   else:raise AssertionError('tray did not recover')
   assert not state()['Rows']
   last=token
   request('hook',dict(agent='claude',hook_event_name='start',session_id='fixture',cwd='Orbit',task_type='edit'))
   time.sleep(.3)
   row,=state()['Rows']
   assert row['Project']=='Orbit' and row['Category']=='edit' and 'fixture' not in str(row),row
   if restart:
    view=sp.Popen([exe,'-tasks'],env=env,cwd=folder)
    sp.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',f'''
    Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
    $p=Get-Process -Id {view.pid}
    $condition=New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::NameProperty,'Claude Code')
    for($i=0;$i -lt 40;$i++){{
     Start-Sleep -Milliseconds 250
     $p.Refresh()
     if($p.MainWindowHandle -eq [IntPtr]::Zero){{continue}}
     $root=[Windows.Automation.AutomationElement]::FromHandle($p.MainWindowHandle)
     if($root.FindFirst([Windows.Automation.TreeScope]::Descendants,$condition)){{$p.CloseMainWindow();exit 0}}
    }}
    exit 1'''],check=True,timeout=18)
    view.wait(5)
  finally:
   if view and view.poll() is None:view.terminate();view.wait()
   if app.poll() is None:app.terminate();app.wait()
   if view:time.sleep(3)
print('PASS occupied port, credential rotation, clean recovery, task privacy and native task window')