# hw_watchdog.py - hot/live-updatable runner for the estate hw agent.
# watches the canonical agent file; on ANY change (git pull, edit, sync)
# the agent restarts within seconds. one scheduled task pointing here =
# updates flow through git forever, zero split-level work ever again.
# canonical agent: sentinal-ops/telemetry/hw_agent.py
import os, sys, time, subprocess, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
AGENT = os.path.join(HERE, "hw_agent.py")

def digest(path):
    try:
        return hashlib.sha256(open(path, "rb").read()).hexdigest()
    except Exception:
        return None

def main():
    cur = None
    proc = None
    while True:
        d = digest(AGENT)
        if d != cur:
            if proc and proc.poll() is None:
                print("hw_watchdog: agent file changed - hot reloading", flush=True)
                try: proc.kill()
                except Exception: pass
            proc = subprocess.Popen([sys.executable, AGENT],
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            cur = d
            print(f"hw_watchdog: agent running pid {proc.pid}", flush=True)
        elif proc and proc.poll() is not None:
            print("hw_watchdog: agent died - restarting", flush=True)
            cur = None
        time.sleep(5)

if __name__ == "__main__":
    main()
