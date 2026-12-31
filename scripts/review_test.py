"""Exercise Windows hook processes against a local, synthetic decision service."""
import json, os, secrets, subprocess, sys, tempfile, threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

exe = str(Path(sys.argv[1]).resolve())
probe = str(Path(__file__).with_name("hook_probe.ps1").resolve())
token = secrets.token_hex(32)
calls = []


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        assert self.headers["Authorization"] == "Bearer " + token
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        calls.append((self.path, body))
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(dict(decision=choice)).encode())


with tempfile.TemporaryDirectory() as tmp, HTTPServer(("127.0.0.1", 0), Handler) as server:
    d = Path(tmp) / "AgentFocus"
    (d / "auth").mkdir(parents=True)
    (d / "auth/hook.token").write_text(token)
    (d / "config.json").write_text(json.dumps(dict(hookServerPort=server.server_port)))
    env = dict(os.environ, APPDATA=tmp, LOCALAPPDATA=tmp, USERPROFILE=tmp)
    threading.Thread(target=server.serve_forever, daemon=True).start()

    def invoke(agent, event, tool):
        args = (["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", probe]
                if agent == "codex" else [exe, "-hook", agent, "review"])
        packet = dict(session_id="fixture", hook_event_name=event, tool_name=tool,
                      tool_input=dict(command="echo 测试"), prompt="private-fixture")
        out = subprocess.check_output(args, input=json.dumps(packet, ensure_ascii=False).encode(),
                                      cwd=tmp, env=env, timeout=12)
        return json.loads(out or b"{}")

    try:
        for choice in ("allow", "deny", "skip"):
            for agent in ("claude", "gemini", "codex"):
                gem = agent == "gemini"
                result = invoke(agent, "BeforeTool" if gem else "PermissionRequest",
                                "run_shell_command" if gem else "Bash")
                path, data = calls.pop()
                assert path == "/approval" and data["tool_input"]["command"] == "echo 测试"
                if agent != "codex":
                    assert data["agent"] == agent and "prompt" not in data
                if choice == "skip" or gem and choice == "allow":
                    assert result == {}
                elif gem:
                    assert result["decision"] == "deny"
                else:
                    assert result["hookSpecificOutput"] == dict(
                        hookEventName="PermissionRequest", decision=dict(behavior=choice))
        invoke("codex", "Stop", "")
        assert calls.pop()[0] == "/hook"
        assert invoke("claude", "PermissionRequest", "Read") == {}
        assert invoke("gemini", "BeforeTool", "Read") == {}
        assert not calls
    finally:
        server.shutdown()
print("Passed custom port, Unicode, decision mapping and tool filters.")
