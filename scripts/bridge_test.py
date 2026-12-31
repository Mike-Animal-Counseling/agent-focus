"""Process-level test with a local stdio peer and isolated Windows profile."""
import json, os, subprocess as sp, sys, tempfile, time, socket, urllib.request, ctypes
from pathlib import Path
from ctypes import wintypes as wt

def send(packet):
    print(json.dumps(dict(jsonrpc="2.0", **packet)), flush=True)

if sys.argv[1] == "peer":
    for line in sys.stdin:
        p=json.loads(line)
        if p.get('method')=='session/prompt':
            send(dict(id=p['id'],method='session/request_permission',params={'sessionId':'fixture'}))
        elif 'result' in p:
            send(dict(id=p['id'],result={'stopReason':'end_turn'}))
        elif p.get('method')=='exit':
            sys.exit(17)
        else:
            send(dict(id=p['id'],result={'protocolVersion':1}))
    sys.exit(0)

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
with tempfile.TemporaryDirectory(prefix='af07-') as tmp:
    env={**os.environ,'APPDATA':tmp,'LOCALAPPDATA':tmp,'USERPROFILE':tmp,'CODEX_HOME':str(Path(tmp)/'.codex')}
    with socket.socket() as s:
        s.bind(('127.0.0.1',0));port=s.getsockname()[1]
    url=f'http://127.0.0.1:{port}/deck/state'
    d=Path(tmp)/'AgentFocus';d.mkdir()
    (d/'config.json').write_text(json.dumps(dict(hookServerPort=port,relaxEnabled=False)))
    (d/'desktop.json').write_text(json.dumps(dict(Open=False,Return=False,Delay=3,Timeout=120,Language='en')))
    app=sp.Popen([exe],env=env,cwd=tmp)
    try:
        check('OpenCode',0)
        peer=sp.Popen([exe,'-acp','opencode','--',sys.executable,'-B',str(Path(__file__).resolve()),'peer'],stdin=sp.PIPE,stdout=sp.PIPE,text=True,env=env,cwd=tmp)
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
    finally:close_app(app)
