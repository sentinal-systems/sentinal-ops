# spawnwatch.py - intermittent-console-flash hunter. logs births of
# console-capable processes with parentage+time. windowless itself.
import json, time
from pathlib import Path
import psutil

LOG = Path(__file__).parent / 'spawnwatch.jsonl'
WATCH = ('cmd.exe','powershell.exe','powershell_ise.exe','conhost.exe','python.exe',
         'node.exe','java.exe','javaw.exe','wscript.exe','cscript.exe','bash.exe',
         'schtasks.exe','pwsh.exe','py.exe')
POLL = 0.8

def snapshot():
    out = {}
    for p in psutil.process_iter(['pid','name','cmdline','create_time','ppid']):
        try:
            n = (p.info['name'] or '').lower()
            if n in WATCH:
                out[p.info['pid']] = p.info
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass
    return out

def main():
    seen = snapshot()
    while True:
        time.sleep(POLL)
        try:
            now = snapshot()
            for pid, info in now.items():
                if pid not in seen:
                    try:
                        pp = psutil.Process(info['ppid'])
                        parent = f"{pp.name()}({info['ppid']})"
                    except Exception:
                        parent = f"pid:{info['ppid']}"
                    rec = {'ts': time.strftime('%H:%M:%S'), 'pid': pid, 'name': info['name'],
                           'parent': parent, 'cmd': ' '.join(str(c) for c in (info['cmdline'] or []))[:220]}
                    with open(LOG, 'a', encoding='utf-8') as f:
                        f.write(json.dumps(rec) + '\n')
            seen = now
        except Exception:
            pass

if __name__ == '__main__':
    main()
