# procwatch.py - estate process-army detector. DETECTION ONLY, no hands.
# logs army signatures (orphans, crash-loop respawn clusters) to a dedicated
# jsonl log. the actuation guardian is a future spike; this is the sensor.
import json, time, sys
from pathlib import Path
from collections import defaultdict

try:
    import psutil
except ImportError:
    sys.exit("psutil required")

LOG = Path(__file__).parent / "procwatch.jsonl"
ORPHAN_MB = 100          # parent gone + holding this much = orphan finding
ARMY_MIN_COUNT = 6       # this many same-image procs = candidate army
ARMY_RESPAWN_SPREAD_S = 3600  # spawn times spread across the last hour = crash-loop shape

def scan():
    now = time.time()
    procs = []
    for p in psutil.process_iter(['pid','name','ppid','create_time','memory_info','exe']):
        try:
            procs.append(p.info)
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue
    live_pids = {p['pid'] for p in procs}
    by_name = defaultdict(list)
    for p in procs:
        if p['name']:
            by_name[p['name'].lower()].append(p)

    findings = []

    # orphans: parent dead + holding real memory
    for p in procs:
        mb = (p['memory_info'].rss / 1e6) if p['memory_info'] else 0
        if p['ppid'] not in live_pids and p['ppid'] != 0 and mb >= ORPHAN_MB:
            findings.append({
                'kind': 'orphan',
                'pid': p['pid'], 'image': p['name'], 'mb': round(mb),
                'exe': p['exe'],
            })

    # armies: same-image clusters with staggered spawn times = crash-loop shape
    for name, group in by_name.items():
        if len(group) < ARMY_MIN_COUNT:
            continue
        young = [g for g in group if now - (g['create_time'] or 0) < ARMY_RESPAWN_SPREAD_S]
        times = sorted((g['create_time'] or 0) for g in young)
        spread = (times[-1] - times[0]) if len(times) > 1 else 0
        if len(young) >= 3 and 60 < spread < ARMY_RESPAWN_SPREAD_S:
            total_mb = sum((g['memory_info'].rss / 1e6) for g in group if g['memory_info'])
            findings.append({
                'kind': 'crash-loop-army',
                'image': name, 'count': len(group),
                'respawned_last_hour': len(young),
                'total_mb': round(total_mb),
                'exe': group[0]['exe'],
            })

    return findings

def main():
    findings = scan()
    rec = {'ts': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
           'ts_ms': int(time.time()*1000),
           'host': 'hazacer',
           'findings': findings,
           'finding_count': len(findings)}
    LOG.parent.mkdir(parents=True, exist_ok=True)
    with open(LOG, 'a', encoding='utf-8') as f:
        f.write(json.dumps(rec) + '\n')
    print(json.dumps(rec, indent=1) if findings else f"clean - no armies at {rec['ts']}")

if __name__ == '__main__':
    main()
