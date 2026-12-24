# dash.py - estate hardware visibility dashboard. lean by doctrine:
# one python process, stdlib+psutil only, browser tab ui, 2s refresh.
# serves http://127.0.0.1:8899 - gpu/vram/temps via nvidia-smi,
# ram/cpu/processes via psutil. cpu temp awaits LibreHardwareMonitor (v2).
import json, subprocess, threading, time, os, sys

# single-instance guard: two dashes on one port has already burned us twice
LOCKF = os.path.join(os.environ.get("TEMP", "."), "estate-dash.pid")
if os.path.exists(LOCKF):
    try:
        old = int(open(LOCKF).read().strip())
        if psutil.pid_exists(old):
            cl = " ".join(psutil.Process(old).cmdline())
            if "dash.py" in cl:
                print("dash already running pid", old, "- refusing duplicate")
                sys.exit(0)
    except Exception:
        pass
with open(LOCKF, "w") as f:
    f.write(str(os.getpid()))
from http.server import BaseHTTPRequestHandler, HTTPServer
import psutil

state = {}

# estate telemetry publishing: copilot-ingestable canon
TELEM_DIR = "C:/Users/htsou/CascadeProjects/sentinal-ops/telemetry"
os.makedirs(TELEM_DIR, exist_ok=True)
LATEST = os.path.join(TELEM_DIR, "latest.json")
last_journal = 0
alerted = {}

def publish(s):
    """latest.json always current; jsonl at 15s cadence; events on crossings"""
    global last_journal
    try:
        with open(LATEST, "w") as f:
            json.dump(s, f)
    except Exception:
        pass
    now = time.time()
    path = os.path.join(TELEM_DIR, time.strftime("hw-%Y-%m-%d.jsonl"))
    events = []
    if s.get("ram_pct", 0) > 85:
        events.append("RAM-CRIT")
    elif s.get("ram_pct", 0) > 75:
        events.append("RAM-HIGH")
    g = s.get("gpu")
    if g:
        if g.get("temp", 0) > 80:
            events.append("GPU-TEMP-CRIT")
        if g.get("vram_used", 0) / max(g.get("vram_total", 1), 1) > 0.9:
            events.append("VRAM-CRIT")
    for ev in events:
        # alert once per crossing, re-arm when clear for 10min
        key = ev
        if key not in alerted or now - alerted[key] > 600:
            alerted[key] = now
            with open(path, "a") as f:
                f.write(json.dumps({"t": s["t"], "event": ev, "ram_pct": s.get("ram_pct"),
                                    "gpu_temp": g["temp"] if g else None}) + "\n")
    if now - last_journal >= 15:
        last_journal = now
        line = {"t": s["t"], "ram_pct": round(s.get("ram_pct", 0), 1),
                "ram_gb": round(s.get("ram_used", 0), 1), "cpu": s.get("cpu"),
                "top": [p["name"] for p in s.get("top_procs", [])[:3]]}
        if g:
            line.update({"gpu_temp": g["temp"], "gpu_util": g["util"],
                         "vram_pct": round(g["vram_used"] / max(g["vram_total"], 1) * 100, 1),
                         "gpu_w": g["power"]})
        try:
            with open(path, "a") as f:
                f.write(json.dumps(line) + "\n")
        except Exception:
            pass

def nvidia():
    try:
        out = subprocess.run(
            ["nvidia-smi", "--query-gpu=name,temperature.gpu,utilization.gpu,memory.used,memory.total,power.draw,power.limit,fan.speed,clocks.sm,clocks.mem",
             "--format=csv,noheader,nounits"],
            capture_output=True, text=True, timeout=5,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)).stdout.strip()
        parts = [p.strip() for p in out.split(",")]
        return {
            "name": parts[0], "temp": float(parts[1]), "util": float(parts[2]),
            "vram_used": float(parts[3]), "vram_total": float(parts[4]),
            "power": float(parts[5]), "power_limit": float(parts[6]),
            "fan": parts[7], "clock_sm": parts[8], "clock_mem": parts[9],
        }
    except Exception:
        return None

# THE SENSOR SPINE: librehardwaremonitor + pawnio is the primary source for
# everything it exposes (ram/cpu/gpu/temps/power/clocks). psutil remains only
# for what lhm cannot see: per-process table, disk free. degradation contract:
# a failed poll returns last-good stamped with age, never a frozen zero.
_lhm_last = {"data": None, "t": 0.0}

def _lhm_harvest():
    import urllib.request, json as _json
    while True:
        try:
            with urllib.request.urlopen("http://127.0.0.1:8085/data.json", timeout=4) as r:
                raw = r.read()
            parsed = _lhm_parse(_json.loads(raw))
            if parsed:
                _lhm_last["data"] = parsed
                _lhm_last["t"] = time.time()
        except Exception:
            pass
        time.sleep(1.5)

def lhm():
    if _lhm_last["data"]:
        age = round(time.time() - _lhm_last["t"])
        out = dict(_lhm_last["data"])
        out["_age"] = age
        return out
    return None

def _lhm_parse(d):
    if True:

        def find(n, target):
            if target.lower() in n.get("Text", "").lower():
                return n
            for c in n.get("Children", []):
                r = find(c, target)
                if r:
                    return r

        def num(v):
            try:
                return float(str(v).replace("°C", "").split()[0])
            except Exception:
                return None

        def grab(node, group, names):
            res = {}
            for grp in node.get("Children", []):
                if grp.get("Text") == group:
                    for s in grp.get("Children", []):
                        t = s.get("Text", "")
                        if t in names:
                            v = num(s.get("Value", ""))
                            if v is not None:
                                res[names[t]] = v
            return res

        out = {}
        cpu = find(d, "intel core") or find(d, "amd")
        if cpu:
            out.update(grab(cpu, "Temperatures", {"Core Max": "cpu_max", "Core Average": "cpu_avg", "CPU Package": "cpu_pkg"}))
            if "cpu_max" not in out and "cpu_pkg" in out:
                out["cpu_max"] = out["cpu_pkg"]
            out.update(grab(cpu, "Powers", {"CPU Package": "cpu_w"}))
            out.update(grab(cpu, "Load", {"CPU Total": "cpu_util"}))
            clocks, loads = [], []
            for grp in cpu.get("Children", []):
                if grp.get("Text") == "Clocks":
                    for s in grp.get("Children", []):
                        v = num(s.get("Value", ""))
                        if v:
                            clocks.append(v)
                if grp.get("Text") == "Load":
                    for s in grp.get("Children", []):
                        t = s.get("Text", "")
                        if t.startswith("CPU Core #") and "Thread #1" in t:
                            v = num(s.get("Value", ""))
                            if v is not None:
                                loads.append(v)
            if clocks:
                out["clk_max"] = max(clocks)
                out["clk_avg"] = sum(clocks) / len(clocks)
            if loads:
                out["core_loads"] = loads
        mem = find(d, "memory")
        if mem:
            out.update(grab(mem, "Load", {"Memory": "ram_pct"}))
            got = grab(mem, "Data", {"Memory Used": "ram_used", "Memory Available": "ram_avail"})
            out.update(got)
            if "ram_used" in out and "ram_avail" in out:
                out["ram_total"] = out["ram_used"] + out["ram_avail"]
        gpu = find(d, "geforce") or find(d, "radeon")
        if gpu:
            out.update(grab(gpu, "Temperatures", {"GPU Core": "gpu_temp", "GPU Hot Spot": "gpu_hot"}))
            out.update(grab(gpu, "Load", {"GPU Core": "gpu_util"}))
            out.update(grab(gpu, "Powers", {"GPU Package": "gpu_w", "GPU Core": "gpu_w"}))
            out.update(grab(gpu, "Fans", {"GPU": "gpu_fan"}))
            got = grab(gpu, "Data", {"GPU Memory Used": "vram_used", "GPU Memory Total": "vram_total", "GPU Memory Free": "vram_free"})
            out.update(got)
            if "vram_used" in out and "vram_free" in out and "vram_total" not in out:
                out["vram_total"] = out["vram_used"] + out["vram_free"]
            clk = grab(gpu, "Clocks", {"GPU Core": "gpu_clk", "GPU Memory": "gpu_clk_mem"})
            out.update(clk)
        nvme = find(d, "TWSC")
        if nvme:
            for grp in nvme.get("Children", []):
                if grp.get("Text") == "Temperatures":
                    for s in grp.get("Children", []):
                        v = num(s.get("Value", ""))
                        if v:
                            out["nvme_temp"] = v
                            break
        return out if out else None

# in-house infrastructure awareness: the telemetry must know which estate
# infra is active, or numbers get misread. win11-lean = static ram layer
# (snapshots prove state), gameoptimizer = dynamic layer (process presence)
LEAN_SNAPS = "C:/Users/htsou/CascadeProjects/win11-lean/snapshots"
_infra_cache = {"t": 0, "data": {}}

def infra():
    now = time.time()
    if now - _infra_cache["t"] < 60 and _infra_cache["data"]:
        return _infra_cache["data"]
    data = {"win11_lean": "unknown", "lean_latest_snap": None, "gameoptimizer": False}
    try:
        if os.path.isdir(LEAN_SNAPS):
            snaps = sorted(os.listdir(LEAN_SNAPS))
            if snaps:
                data["lean_latest_snap"] = snaps[-1]
                data["win11_lean"] = "measured"
    except Exception:
        pass
    try:
        for p in psutil.process_iter(["name"]):
            n = (p.info["name"] or "").lower()
            if "gameopt" in n or "game-optim" in n:
                data["gameoptimizer"] = True
                break
    except Exception:
        pass
    _infra_cache["t"] = now
    _infra_cache["data"] = data
    return data


# estate jobs readback: what in-flight work exists, narrated from its own logs
def jobs():
    found = {}
    for p in psutil.process_iter(["pid", "name", "cmdline", "create_time"]):
        try:
            cl = " ".join(p.info["cmdline"] or [])
            nm = (p.info["name"] or "")
            key = None
            if "cook_all" in cl and nm == "python.exe": key = "cook batch"
            elif "supervisor" in cl and nm == "python.exe": key = "cook supervisor"
            elif "Unity.exe" in nm and "batchmode" in cl.lower(): key = "unity build"
            elif "CesiumEval.exe" in nm: key = "globe player"
            elif "blender.exe" in nm: key = "blender"
            elif "mirror" in cl and ".py" in cl: key = "imagery mirror"
            if key:
                found[key] = {"pid": p.info["pid"],
                              "up": round((time.time() - p.info["create_time"]) / 60)}
        except Exception:
            pass
    # batch log tail: the cook narrates itself every 500 tiles
    try:
        with open("E:/cooked-tiles/batch.log") as f:
            lines = [l for l in f.read().splitlines() if l.startswith("progress") or l.startswith("BATCH")]
            if lines and "cook batch" in found:
                found["cook batch"]["log"] = lines[-1]
            elif lines:
                found["cook batch (finished)"] = {"pid": None, "up": None, "log": lines[-1]}
    except Exception:
        pass
    # build log tail when a build is in flight
    if "unity build" in found:
        try:
            import glob as g
            logs = sorted(g.glob("C:/Users/htsou/CascadeProjects/cesium-eval/build*.log"),
                          key=os.path.getmtime)
            if logs:
                with open(logs[-1], errors="ignore") as f:
                    tail = f.read().splitlines()
                    interesting = [l for l in tail[-40:] if "error" in l.lower() or "Build" in l]
                    if interesting:
                        found["unity build"]["log"] = interesting[-1][:120]
        except Exception:
            pass
    return found


# lane completion truth: counts per zoom vs scan-known totals.
# heavy directory scans cached slow (60s), display stays fast
LANE_TOTALS = {10: 15837, 11: 4834, 12: 16799, 13: 7324, 14: 12624, 15: 786}
_lane_cache = {"t": 0, "data": {}}

def lanes():
    now = time.time()
    if now - _lane_cache["t"] < 60 and _lane_cache["data"]:
        return _lane_cache["data"]
    data = {}
    for z, total in LANE_TOTALS.items():
        d = f"E:/cooked-tiles/z{z}"
        try:
            n = sum(1 for f in os.listdir(d) if f.endswith((".glb", ".skip"))) if os.path.isdir(d) else 0
        except Exception:
            n = 0
        data[z] = {"done": n, "total": total}
    _lane_cache["t"] = now
    _lane_cache["data"] = data
    return data

def poll():
    while True:
        vm = psutil.virtual_memory()
        cpu = psutil.cpu_percent(interval=None)
        per_core = psutil.cpu_percent(interval=None, percpu=True)
        procs = []
        for p in psutil.process_iter(["pid", "name", "memory_info", "cpu_percent"]):
            try:
                procs.append({"pid": p.info["pid"], "name": p.info["name"],
                              "ram": p.info["memory_info"].rss / 1048576,
                              "cpu": p.info["cpu_percent"] or 0})
            except Exception:
                pass
        procs.sort(key=lambda x: -x["ram"])
        disk = psutil.disk_usage("C:/")
        disk_e = psutil.disk_usage("E:/") if os.path.exists("E:/") else None
        state.update({
            "t": time.strftime("%H:%M:%S"),
            "_ts_ms": int(time.time() * 1000),
            "ram_used": vm.used / 1073741824, "ram_total": vm.total / 1073741824,
            "ram_pct": vm.percent,
            "cpu": cpu, "cores": per_core,
            "gpu": nvidia(),
            "lhm": lhm(),
            "top_procs": procs[:10],
            "infra": infra(),
            "jobs": jobs(),
            "lanes": lanes(),
            "disk_c_free": disk.free / 1073741824,
            "disk_e_free": disk_e.free / 1073741824 if disk_e else None,
        })
        publish(state)
        time.sleep(2)

HTML = """<!doctype html><html><head><meta charset=utf-8><title>estate hw</title>
<style>
body{background:#0d1117;color:#c9d1d9;font:13px/1.5 monospace;margin:20px 24px;max-width:720px}
h2{color:#58a6ff;font-size:12px;letter-spacing:2px;margin:22px 0 8px;border-bottom:1px solid #21262d;padding-bottom:4px}
h2:first-child{border:none;margin-top:0}
.row{margin:5px 0;white-space:nowrap}
.lbl{display:inline-block;width:64px;color:#8b949e}
.bar{background:#21262d;border-radius:3px;height:12px;width:220px;display:inline-block;vertical-align:middle}
.fill{background:#3fb950;height:100%;border-radius:3px}
.warn .fill{background:#d29922}.crit .fill{background:#f85149}
.val{display:inline-block;margin-left:8px}
.num{display:inline-block;margin-left:10px;color:#c9d1d9}
table{border-collapse:collapse}td{padding:2px 12px 2px 0}
.hot{color:#f85149}.warm{color:#d29922}.cool{color:#3fb950}
.dim{color:#8b949e}
#hdr{color:#8b949e;font-size:11px}
.corebar{display:inline-block;width:14px;background:#21262d;border-radius:2px;vertical-align:bottom;margin-right:3px;position:relative}
.corefill{background:#3fb950;border-radius:2px;width:100%;position:absolute;bottom:0}
</style></head><body>
<h2>ESTATE HARDWARE <span id=hdr></span></h2>
<div id=out>loading</div>
<script>
function bar(pct,w){let c=pct>85?'crit':pct>65?'warn':'';
return `<div class="bar ${c}"><div class=fill style="width:${Math.min(pct,100)}%"></div></div><span class=val>${pct.toFixed(0)}%</span>`}
function tc(t){return `<span class="${t>80?'hot':t>60?'warm':'cool'}">${t.toFixed(0)}C</span>`}
async function tick(){
try{
let s=await (await fetch('/state.json')).json();
let h=`<div id=hdr>updated ${s.t}</div>`;
let L=s.lhm||{};
let ramPct=L.ram_pct??s.ram_pct, ramUsed=L.ram_used??s.ram_used, ramTotal=L.ram_total??s.ram_total;
h+=`<h2>RAM</h2><div class=row><span class=lbl>ram</span>${bar(ramPct)}<span class=num>${ramUsed.toFixed(1)} / ${ramTotal.toFixed(1)} GB</span></div>`;
if(L._age)h=`<div class=row><span class="lbl warm">SENSOR STALE ${L._age}s - last-good held</span></div>`+h;
if(s.infra)h+=`<h2>ESTATE INFRA</h2><div class=row><span class=lbl>lean</span><span class=dim>${s.infra.win11_lean}${s.infra.lean_latest_snap?' (snap '+s.infra.lean_latest_snap.replace(/\.\w+$/,'')+')':''}</span></div><div class=row><span class=lbl>gameopt</span><span class=dim>${s.infra.gameoptimizer?'ACTIVE':'not detected'}</span></div>`;
if(s.lanes){
let rows='';
for(let z of [10,11,12,13,14,15]){let l=s.lanes[z];if(!l)continue;let pct=l.total?100*l.done/l.total:0;
if(pct>=99.5)continue;
rows+=`<div class=row><span class=lbl>z${z}</span>${bar(pct)}<span class=num>${l.done}/${l.total}</span></div>`}
if(rows)h+=`<h2>COOK LANES</h2>`+rows}
if(s.jobs){
let rows='';
for(let[k,v]of Object.entries(s.jobs)){if(!v.pid)continue;
rows+=`<div class=row><span class=lbl>${k}</span><span class=cool>pid ${v.pid} up ${v.up||'?'}min</span></div>`+(v.log?`<div class=row><span class=lbl></span><span class=dim style="font-size:11px">${v.log}</span></div>`:'')}
if(rows)h+=`<h2>IN-FLIGHT JOBS</h2>`+rows}
h+=`<h2>CPU</h2>`;
if(s.lhm){let l=s.lhm;
h+=`<div class=row><span class=lbl>temp</span>max ${tc(l.cpu_max)} &nbsp;avg ${tc(l.cpu_avg)}`+(l.nvme_temp?` &nbsp;nvme ${tc(l.nvme_temp)}`:'')+`</div>`;
h+=`<div class=row><span class=lbl>util</span>${bar(s.cpu)}`+(l.cpu_w?`<span class=num>${l.cpu_w.toFixed(0)}W</span>`:'')+(l.clk_max?`<span class=num>${l.clk_max.toFixed(0)}/${l.clk_avg.toFixed(0)}MHz</span>`:'')+`</div>`}
else h+=`<div class=row><span class=lbl>util</span>${bar(s.cpu)}</div>`;
let coreData=(s.lhm&&s.lhm.core_loads)?s.lhm.core_loads:s.cores;
h+=`<div class=row style="height:42px;line-height:1"><span class=lbl>cores</span>`+coreData.map((c,i)=>`<span class=corebar style="height:38px" title="core ${i}: ${c.toFixed(0)}%"><span class=corefill style="height:${Math.max(c*0.38,1)}px"></span></span>`).join('')+`</div>`;
if(s.gpu){let g=s.gpu;
h+=`<h2>GPU - ${g.name}</h2>`;
h+=`<div class=row><span class=lbl>temp</span>${tc(g.temp)} &nbsp;<span class=lbl style="width:30px">fan</span>${g.fan}% &nbsp;<span class=lbl style="width:48px">power</span>${g.power.toFixed(0)}/${g.power_limit.toFixed(0)}W</div>`;
h+=`<div class=row><span class=lbl>util</span>${bar(g.util)}<span class=num>clk ${g.clock_sm}/${g.clock_mem}MHz</span></div>`;
h+=`<div class=row><span class=lbl>vram</span>${bar(g.vram_used/g.vram_total*100)}<span class=num>${(g.vram_used/1024).toFixed(1)}/${(g.vram_total/1024).toFixed(1)} GB</span></div>`;}
h+=`<h2>DISK</h2><div class=row><span class=lbl>C:</span>${s.disk_c_free.toFixed(0)} GB free</div>`+(s.disk_e_free?`<div class=row><span class=lbl>E:</span>${s.disk_e_free.toFixed(0)} GB free</div>`:'');
h+=`<h2>TOP PROCESSES (ram)</h2><table>`;
for(let p of s.top_procs)h+=`<tr><td>${p.name}</td><td>${p.ram.toFixed(0)} MB</td><td class=dim>${p.cpu.toFixed(0)}% cpu</td></tr>`;
h+='</table>';
document.getElementById('out').innerHTML=h;
}catch(e){}
setTimeout(tick,2000)}
tick();
</script></body></html>"""

class H(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/state.json":
            body = json.dumps(state).encode()
        else:
            body = HTML.encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json" if self.path == "/state.json" else "text/html")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *a):
        pass

threading.Thread(target=_lhm_harvest, daemon=True).start()
threading.Thread(target=poll, daemon=True).start()
print("dash on http://127.0.0.1:8899")
HTTPServer(("127.0.0.1", 8899), H).serve_forever()
