# hw_publisher.py - one-way telemetry push: this node's vitals -> vps mirror.
# reads telemetry/latest.json (written by hw_agent.py), POSTs to the estate
# ingest endpoint behind the staff session gate. the vps never reaches in;
# when it's down we queue to disk and catch up - zero loss, zero blocking.
#
# provisioning (once, local only - nothing secret enters git):
#   publisher.creds  -> {"username": "<staff user>", "password": "<pass>"}
#   publisher.cookie -> written automatically after first login (7-day session)
#
# run beside the watchdog; same contract: print to stdout, never die.
import json, os, socket, sys, time, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
SNAP = os.path.join(HERE, "latest.json")
CREDS = os.path.join(HERE, "publisher.creds")
COOKIE_FILE = os.path.join(HERE, "publisher.cookie")
QUEUE_DIR = os.path.join(HERE, "queue")
LOG = os.path.join(HERE, "publisher.log")

BASE = os.environ.get("TELEM_BASE", "https://sentinal-systems.uk")
NODE = os.environ.get("TELEM_NODE", socket.gethostname().lower())
INTERVAL = int(os.environ.get("TELEM_INTERVAL", "60"))
QUEUE_MAX = 5000  # ~3.5 days at 60s cadence; beyond that drop oldest

def log(msg):
    line = f"{time.strftime('%H:%M:%S')} {msg}"
    print(line, flush=True)
    try:
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except Exception:
        pass

def http(method, path, body=None, cookie=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("User-Agent", f"estate-telemetry/{NODE}")
    if body is not None:
        req.add_header("Content-Type", "application/json")
    if cookie:
        req.add_header("Cookie", cookie)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.headers, r.read()
    except urllib.error.HTTPError as e:  # 4xx/5xx surface as status, not exceptions
        return e.code, e.headers, e.read()

def load_cookie():
    try:
        return open(COOKIE_FILE, encoding="utf-8").read().strip() or None
    except Exception:
        return None

def save_cookie(v):
    try:
        with open(COOKIE_FILE, "w", encoding="utf-8") as f:
            f.write(v)
    except Exception:
        pass

def login():
    try:
        with open(CREDS, encoding="utf-8") as f:
            c = json.load(f)
    except Exception:
        log("publisher: no publisher.creds - cannot authenticate (create it to enable)")
        return None
    try:
        st, hdrs, _ = http("POST", "/api/auth/login",
                           {"username": c["username"], "password": c["password"]})
        cookie = next((v.split(";", 1)[0] for v in hdrs.get_all("Set-Cookie", [])
                       if v.startswith("ss_session=")), None)
        if st == 200 and cookie:
            save_cookie(cookie)
            log("publisher: logged in, session stored")
            return cookie
        log(f"publisher: login failed HTTP {st}")
    except Exception as e:
        log(f"publisher: login error {e}")
    return None

def enqueue(payload):
    try:
        os.makedirs(QUEUE_DIR, exist_ok=True)
        p = os.path.join(QUEUE_DIR, f"q-{payload['ts_ms']}.json")
        with open(p, "w", encoding="utf-8") as f:
            json.dump(payload, f)
        queued = sorted(os.listdir(QUEUE_DIR))
        for old in queued[:-QUEUE_MAX]:
            os.remove(os.path.join(QUEUE_DIR, old))
    except Exception as e:
        log(f"publisher: queue write failed {e}")

def drain_queue(cookie):
    files = sorted(f for f in os.listdir(QUEUE_DIR) if f.endswith(".json"))
    sent = 0
    for fn in files:
        try:
            payload = json.load(open(os.path.join(QUEUE_DIR, fn), encoding="utf-8"))
            st, _, _ = http("POST", "/api/admin/telemetry/ingest", payload, cookie)
            if st == 200:
                os.remove(os.path.join(QUEUE_DIR, fn))
                sent += 1
            elif st == 401:
                return cookie, sent, "auth"
            else:
                return cookie, sent, f"http {st}"
        except urllib.error.HTTPError as e:
            return cookie, sent, f"http {e.code}"
        except Exception as e:
            return cookie, sent, f"net {e}"
    return cookie, sent, None

def main():
    os.makedirs(QUEUE_DIR, exist_ok=True)
    cookie = load_cookie()
    log(f"publisher: node={NODE} interval={INTERVAL}s -> {BASE}")
    while True:
        try:
            # drain backlog first - oldest snapshots go up before fresh ones
            if os.listdir(QUEUE_DIR):
                cookie, sent, err = drain_queue(cookie)
                if err == "auth":
                    cookie = login()
                    if cookie:
                        cookie, sent2, err = drain_queue(cookie)
                        sent += sent2
                if sent:
                    log(f"publisher: replayed {sent} queued snapshot(s)")
                if err:
                    log(f"publisher: backlog paused ({err})")
                    time.sleep(INTERVAL)
                    continue

            snap = json.load(open(SNAP, encoding="utf-8"))
            payload = {"node": NODE,
                       "ts_ms": snap.get("ts_ms") or snap.get("_ts_ms") or int(time.time() * 1000),
                       **snap}
            payload["node"] = NODE  # snap content must not override node identity
            try:
                st, _, _ = http("POST", "/api/admin/telemetry/ingest", payload, cookie)
                if st == 401:
                    cookie = login()
                    if cookie:
                        st, _, _ = http("POST", "/api/admin/telemetry/ingest", payload, cookie)
                if st != 200:
                    log(f"publisher: ingest HTTP {st} - queued")
                    enqueue(payload)
            except Exception as e:
                enqueue(payload)
                log(f"publisher: vps unreachable ({type(e).__name__}) - queued")
        except FileNotFoundError:
            pass  # latest.json not written yet - hw_agent still warming
        except Exception as e:
            log(f"publisher: cycle error {e}")
        time.sleep(INTERVAL)

if __name__ == "__main__":
    main()
