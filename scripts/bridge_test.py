"""Process-level test with a local stdio peer and isolated Windows profile."""
import json, os, subprocess as sp, sys, tempfile, time, socket, urllib.request, ctypes
from pathlib import Path
from ctypes import wintypes as wt

def send(packet):
    print(json.dumps(dict(jsonrpc="2.0", **packet)), flush=True)

dialogs="--dialogs" in sys.argv
if sys.argv[1] == "peer":
    for line in sys.stdin:
        p=json.loads(line)
        if p.get('method')=='session/prompt':
            params=dict(sessionId=p['params']['sessionId'])
            if dialogs:
                params.update(toolCall=dict(title="Edit demo",kind="edit",rawInput=dict(file="example.txt")),options=[
                    dict(name="Yes",kind="allow_once",optionId="yes"),
                    dict(name="No",kind="reject_once",optionId="no")])
            send(dict(id=p['id'],method='session/request_permission',params=params))
        elif 'result' in p:
            send(dict(id=p['id'],result=p['result'] if dialogs else {'stopReason':'end_turn'}))
        elif p.get('method')=='session/cancel':continue
        elif p.get('method')=='exit':
            sys.exit(17)
        else:
            send(dict(id=p['id'],result={'protocolVersion':1}))
    sys.exit(0)

def test_dialogs(peer,app):
    import queue
    import threading
    received=queue.Queue()
    def reader():
        for line in peer.stdout:
            received.put(json.loads(line))
    threading.Thread(target=reader,daemon=True).start()
    def write(**p):
        peer.stdin.write(json.dumps(dict(jsonrpc="2.0",**p))+'\n')
        peer.stdin.flush()
    import psutil
    owner="OpenCode"
    def click(hwnd,button):
        pid=wt.DWORD()
        ctypes.windll.user32.GetWindowThreadProcessId(hwnd,ctypes.byref(pid))
        if pid.value==app.pid:
            ctypes.windll.user32.PostMessageW(hwnd,0x400+102,button,0)
            return
        assert psutil.Process(pid.value).ppid()==app.pid
        label={101:'Allow once',102:'Deny',103:'Skip Esc'}[button]
        sp.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',f'''
        $ErrorActionPreference='Stop'
        Add-Type -AssemblyName UIAutomationClient
        Add-Type -AssemblyName UIAutomationTypes
        $w=[Windows.Automation.AutomationElement]::FromHandle([IntPtr]{hwnd})
        $filter=New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::NameProperty,'{label}')
        for($i=0;$i -lt 40;$i++){{
          $b=$w.FindFirst([Windows.Automation.TreeScope]::Descendants,$filter)
          if($b -and $b.Current.IsEnabled -and !$b.Current.IsOffscreen){{
            $proc=Get-Process -Id {pid.value}
            if($proc.MainWindowHandle -ne [IntPtr]{hwnd}){{throw "Unexpected test window"}}
            $b.SetFocus()
            Start-Sleep -Milliseconds 350
            $b.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
            Start-Sleep -Milliseconds 250
            exit 0
          }}
          Start-Sleep -Milliseconds 100
        }}
        exit 1'''],check=True,timeout=10)
        wait_dialog(False)

    def dialog():
        found=[]
        children={p.pid for p in psutil.Process(app.pid).children()}
        @ctypes.WINFUNCTYPE(wt.BOOL,wt.HWND,wt.LPARAM)
        def visit(hwnd,_):
            pid=wt.DWORD()
            ctypes.windll.user32.GetWindowThreadProcessId(hwnd,ctypes.byref(pid))
            if pid.value==app.pid or pid.value in children:
                name=ctypes.create_unicode_buffer(128)
                ctypes.windll.user32.GetWindowTextW(hwnd,name,128)
                if name.value=='AgentFocus · '+owner:
                    found.append(hwnd)
            return True
        ctypes.windll.user32.EnumWindows(visit,0)
        return found
    def wait_dialog(visible):
        for _ in range(100):
            handles=dialog()
            if bool(handles)==visible:return handles
            time.sleep(.05)
        raise AssertionError(('OpenCode dialog',visible,app.poll(),peer.poll()))
    try:
        for idx,choice in enumerate(['cancel','no','yes','skip'],1):
            write(method='session/prompt',id=idx,params={'sessionId':'fixture'})
            hwnd,=wait_dialog(True)
            assert received.empty()
            if choice=='cancel':
                write(method='session/cancel',params={'sessionId':'fixture'})
            else:
                click(hwnd,{'yes':101,'no':102,'skip':103}[choice])
            packet=received.get(timeout=6)
            wait_dialog(False)
            if choice=='skip':
                assert packet['method']=='session/request_permission'
                write(id=idx,result={'outcome':{'outcome':'selected','optionId':'no'}})
                packet=received.get(timeout=6)
                choice='no'
            outcome=packet['result']['outcome']
            assert outcome==({'outcome':'cancelled'} if choice=='cancel' else {'outcome':'selected','optionId':choice})
            check('OpenCode',0)
        for agent,owner,tool,body in [
            ('claude','Claude Code','Edit',dict(file_path='a.txt',old_string='a',new_string='b')),
            ('claude','Claude Code','Write',dict(file_path='b.txt',content='one\r\ntwo')),
            ('claude','Claude Code','mcp__demo__lookup',dict(query='example')),
            ('codex','Codex','Bash',dict(command='echo demo')),
            ('deepseek','DeepSeek Harness','write',None),
            ('generic','Agent','preview',None)]:
            packet=dict(session_id="fixture",hook_event_name="PermissionRequest",tool_name=tool,tool_input=body)
            command=([exe,'-hook',agent,'review'] if body is not None else
                     ['node',str(Path(__file__).resolve().with_name('review_peer.cjs')),exe,agent])
            for button,decision in [(101,"allow"),(102,"deny"),(103,"skip")]:
                with sp.Popen(command,stdin=sp.PIPE,stdout=sp.PIPE,env=env,cwd=tmp) as hook:
                    try:
                        if body is not None:hook.stdin.write(json.dumps(packet).encode())
                        hook.stdin.close()
                        hwnd,=wait_dialog(True)
                        print(agent,tool,decision,flush=True)
                        click(hwnd,button)
                        hook.wait(7)
                        reply=json.loads(hook.stdout.read() or b'{}')
                        if body is None:assert reply==dict(decision=decision)
                        elif button==103:assert reply=={}
                        else:assert reply['hookSpecificOutput']['decision']==dict(behavior=decision)
                        wait_dialog(False)
                    finally:
                        if hook.poll() is None:hook.terminate();hook.wait(5)
        print("PASS Claude Edit, Write, MCP, Codex, DeepSeek plugin and Custom SDK native dialogs")
        print("PASS Windows ACP dialog, cancel, deny, allow once, skip to client")
    finally:
        peer.stdin.close()
        try:peer.wait(3)
        except sp.TimeoutExpired:peer.terminate();peer.wait()

def close_app(proc):
    @ctypes.WINFUNCTYPE(wt.BOOL,wt.HWND,wt.LPARAM)
    def close(hwnd,_):
        pid=wt.DWORD()
        ctypes.windll.user32.GetWindowThreadProcessId(hwnd,ctypes.byref(pid))
        if pid.value==proc.pid:ctypes.windll.user32.PostMessageW(hwnd,16,0,0)
        return True
    ctypes.windll.user32.EnumWindows(close,0)
    try:proc.wait(5)
    except sp.TimeoutExpired:proc.terminate();proc.wait()

def check(agent,active,waiting=0):
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    for _ in range(70):
        try:
            with opener.open(urllib.request.Request(url,headers={'X-Deck':'1'}),timeout=.5) as r:
                snapshot=json.load(r)
            row=snapshot['agents'].get(agent,{})
            if row.get('active',0)==active and row.get('waiting',0)==waiting:return
        except OSError:pass
        time.sleep(.1)
    raise AssertionError((agent,active,waiting))

exe=Path(sys.argv[1]).resolve(strict=True)
with tempfile.TemporaryDirectory(prefix='af080-dialog-') as tmp:
    env={**os.environ,'APPDATA':tmp,'LOCALAPPDATA':tmp,'USERPROFILE':tmp,'CODEX_HOME':str(Path(tmp)/'.codex')}
    with socket.socket() as s:
        s.bind(('127.0.0.1',0));port=s.getsockname()[1]
    url=f'http://127.0.0.1:{port}/deck/state'
    d=Path(tmp)/'AgentFocus';d.mkdir()
    (d/'config.json').write_text(json.dumps(dict(hookServerPort=port,relaxEnabled=False)))
    (d/'desktop.json').write_text(json.dumps(dict(Open=False,Return=False,AllowFullscreen=True,Delay=3,Timeout=120,Language='en',Rules=dict(opencode=dict(ReviewACP=dialogs)))))
    (d/'language.txt').write_text('en')
    app=sp.Popen([exe],env=env,cwd=tmp)
    try:
        check('OpenCode',0)
        peer=sp.Popen([exe,'-acp','opencode','--',sys.executable,'-B',str(Path(__file__).resolve()),'peer']+(['--dialogs'] if dialogs else []),stdin=sp.PIPE,stdout=sp.PIPE,text=True,env=env,cwd=tmp)
        if dialogs:
            test_dialogs(peer,app)
            sys.exit(0)
        def rpc(**p):
            peer.stdin.write(json.dumps(dict(jsonrpc="2.0",**p))+'\n');peer.stdin.flush()
            return json.loads(peer.stdout.readline())
        try:
            assert rpc(id=0,method='initialize')['result']['protocolVersion']==1
            for i in (1,2):
                assert rpc(id=i,method='session/prompt',params={'sessionId':str(i)})['method']=='session/request_permission'
                check('OpenCode',i,i)
            assert rpc(id=1,result={'outcome':{'outcome':'cancelled'}})['result']['stopReason']=='end_turn'
            check('OpenCode',1,1)
            peer.stdin.write('{"jsonrpc":"2.0","method":"exit"}\n');peer.stdin.flush()
            assert peer.wait(8)==17
            check('OpenCode',0)
            print('PASS ACP stdio, two permissions, interrupted prompt, exit code')
        finally:
            peer.stdin.close();peer.stdout.close()
            if peer.poll() is None:peer.kill();peer.wait()
        for ident,name,key in [('windsurf','Windsurf','trajectory_id'),('trae','Trae','session_id'),('droid','Droid','session_id'),('cursor','Cursor','conversation_id'),('copilot','GitHub Copilot CLI','sessionId'),('antigravity','Antigravity','conversationId')]:
            for kind in ['start','stop']:
                sp.run([exe,'-hook',ident,kind],stdout=sp.DEVNULL,input=json.dumps({key:'fixture'}).encode(),env=env,cwd=tmp,check=True,timeout=8)
                check(name,int(kind=='start'))
        profiles=json.loads((Path(__file__).resolve().parents[1]/'internal/agents/catalog.json').read_text(encoding='utf8'))
        for kind in ['start','stop']:
            for profile in profiles:
                sp.run([exe,'-hook',profile['id'],kind,'same-job'],stdout=sp.DEVNULL,env=env,cwd=tmp,check=True,timeout=8)
            for profile in profiles:
                check('Agent' if profile['id']=='generic' else profile['name'],int(kind=='start'))
        print('PASS shared job ID isolated across',len(profiles),'profiles')
        runner=sp.Popen([exe,'-run','aider','--',sys.executable,'-c','import sys,time;time.sleep(3);sys.exit(13)'],env=env,cwd=tmp)
        try:
            check('Aider',1)
            assert runner.wait(9)==13
            check('Aider',0)
        finally:
            if runner.poll() is None:runner.wait(8)
        print('PASS hooks and process wrapper')
    finally:
        close_app(app)
        if dialogs:time.sleep(2)
