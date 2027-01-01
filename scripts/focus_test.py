"""Check foreground transitions using only dedicated fixture windows."""
from pathlib import Path
import os,sys,tempfile,time,subprocess as sp,json,urllib.request
import win32gui,win32process,psutil
def wait(fn,what):
 for i in range(120):
  if fn():return
  time.sleep(.1)
 raise AssertionError(what)
def front():
 hwnd=win32gui.GetForegroundWindow()
 return win32process.GetWindowThreadProcessId(hwnd)[1] if hwnd else 0
exe=Path(sys.argv[1]).resolve(strict=True)
with tempfile.TemporaryDirectory(prefix='af080-focus-') as tmp:
 env=dict(os.environ,APPDATA=tmp,LOCALAPPDATA=tmp,USERPROFILE=tmp)
 root=Path(tmp)/'AgentFocus';root.mkdir()
 (root/'desktop.json').write_text(json.dumps(dict(Open=True,Native=True,Return=True,AllowFullscreen=True,Timeout=30,Language='en',Delay=1,Rules={'claude':dict(Delay=2)})))
 app=sp.Popen([exe],cwd=tmp,env=env)
 windows=[]
 try:
  auth=root/'auth'
  wait(lambda:(auth/'active.port').exists(),'tray startup')
  port=int((auth/'active.port').read_text())
  token=(auth/'hook.token').read_text()
  opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
  def send(kind):
   data=json.dumps(dict(agent='claude',hook_event_name=kind,session_id='sample')).encode()
   req=urllib.request.Request(f'http://127.0.0.1:{port}/hook',data,{'Content-Type':'application/json','Authorization':'Bearer '+token})
   opener.open(req,timeout=2).close()
  def fixture():
   w=sp.Popen(['powershell.exe','-NoProfile','-NonInteractive','-STA','-Command',"""
   Add-Type -AssemblyName System.Windows.Forms
   $w=New-Object System.Windows.Forms.Form
   $w.Text='AgentFocus focus test'
   $w.Add_Shown({$w.Activate()})
   [Windows.Forms.Application]::Run($w)"""],cwd=tmp,env=env,creationflags=sp.CREATE_NO_WINDOW)
   windows.append(w)
   wait(lambda:front()==w.pid,'foreground fixture')
   return w
  def deck():return any('-deck' in p.cmdline() and p.pid==front() for p in psutil.Process(app.pid).children() if p.is_running())
  first=fixture()
  send('start');time.sleep(.3);send('stop');time.sleep(2.5)
  assert front()==first.pid and not deck()
  send('start');wait(deck,'delayed open');time.sleep(1)
  send('stop');wait(lambda:front()==first.pid,'automatic return')
  print('PASS short-task silence and automatic return')
  send('start');wait(deck,'reuse');time.sleep(.5)
  other=fixture();send('stop');time.sleep(3)
  assert front()==other.pid
  print('PASS no focus theft')
 finally:
  if app.poll() is None:app.terminate();app.wait()
  for w in windows:
   if w.poll() is None:
    def close(h,_):
     if win32process.GetWindowThreadProcessId(h)[1]==w.pid:win32gui.PostMessage(h,16,0,0)
     return True
    win32gui.EnumWindows(close,None)
    try:w.wait(3)
    except sp.TimeoutExpired:w.terminate();w.wait()
  time.sleep(4)
