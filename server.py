#!/usr/bin/env python3
"""小小工程队 - 家庭内网小游戏服务。只用 Python 标准库，数据存在 data/state.json。"""
import json, os, re, shutil, socket, sys, threading, time, uuid
from datetime import date, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(ROOT, "public")
DATA = os.environ.get("KIDS_GAME_DATA") or os.path.join(ROOT, "data", "state.json")
# 游戏按这个时区算“今天”和早晚，与电脑、手机自己的时区无关
os.environ["TZ"] = "Asia/Tokyo"
time.tzset()
PORT = int(os.environ.get("KIDS_GAME_PORT", "8866"))
TYPES = {".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml"}
SCENES = ("mist", "brush", "feet", "bath", "dress", "sleep", "build")
PERIODS = ("am", "pm")
MOD_SLOTS = ("paint", "wheel", "light", "flag", "sticker")
# 设置项：默认值, 最小, 最大
NUMS = {"volume": (1, 0, 2), "voice": (1, 0, 1), "split": (14, 1, 23)}  # split: 几点以后算晚上
DEFAULT_TASKS = [
    {"id": "dress", "name": "穿衣服", "title": "穿工装", "scene": "dress", "sec": 120, "am": True, "pm": False},
    {"id": "brush", "name": "刷牙", "title": "洗牙齿", "scene": "brush", "sec": 120, "am": True, "pm": True},
    {"id": "mist", "name": "小雾化", "title": "开飞机", "scene": "mist", "sec": 45, "am": True, "pm": True},
    {"id": "feet", "name": "洗脚", "title": "洗轮胎", "scene": "feet", "sec": 150, "am": False, "pm": True},
    {"id": "bath", "name": "洗澡", "title": "大洗车", "scene": "bath", "sec": 300, "am": False, "pm": True, "alt": "feet", "gift": True},
    {"id": "pajama", "name": "换睡衣", "title": "换睡衣", "icon": "💤", "scene": "dress", "sec": 120, "am": False, "pm": True},
    {"id": "sleep", "name": "熄灯睡觉", "title": "熄灯啦", "scene": "sleep", "sec": 60, "am": False, "pm": True},
]
lock = threading.Lock()


def period_of(state, when):
    return "am" if when.hour < state["settings"]["split"] else "pm"


RETIRED = {"gate", "terminal"}


def load():
    state, existed = {"settings": {}, "log": []}, False
    try:
        with open(DATA, encoding="utf-8") as f:
            state.update(json.load(f))
        existed = True
    except FileNotFoundError:
        pass
    except (ValueError, TypeError):
        os.replace(DATA, DATA + ".broken-%d" % time.time())
    s = state["settings"]
    if "tasks" not in state:  # 第一版数据升级：保留进度、名字，以及刷牙和洗脚的时长
        if existed:
            shutil.copy(DATA, DATA + ".v1")
        state["tasks"] = [{"icon": "", "alt": None, **t} for t in DEFAULT_TASKS]
        for t in state["tasks"]:
            if t["id"] in ("brush", "feet"):
                t["sec"] = s.get(t["id"] + "Sec", t["sec"])
        state["settings"] = s = {k: v for k, v in s.items() if k in NUMS or k == "name"}
        names = {t["id"]: t["name"] for t in state["tasks"]}
        for e in state["log"]:
            e["period"] = "am" if int(e["time"][:2]) < NUMS["split"][0] else "pm"
            e["name"] = names.get(e["task"], e["task"])
    if "mods" not in state:  # 第二版数据升级：以前得到的奖励都算零件
        if existed:
            shutil.copy(DATA, DATA + ".v2")
        state["mods"] = []
        n = 0
        for e in state["log"]:
            e["got"] = "part" if e["reward"] else None
            n += e["reward"]
            if e["reward"] and n % 3 == 0:
                e["car"] = True
    if "garage" not in state:  # 第三版数据升级：车库改成记录每台车是怎么得到的，洗澡送车
        if existed:
            shutil.copy(DATA, DATA + ".v3")
        state["garage"] = []
        for e in state["log"]:
            if e.get("car"):
                state["garage"].append({"car": next_car(state)[0], "by": e["id"], "how": "build", "date": e["date"]})
        for t in state["tasks"]:
            t["gift"] = t["id"] == "bath"
    for t in state["tasks"]:
        t.setdefault("gift", False)
    # 道闸和航站楼后来变成停车楼、飞机场自带的了：已经装过的拆掉，改装机会退回去
    state["mods"] = [m for m in state["mods"] if not (m["slot"] == "decor" and m["item"] in RETIRED)]
    for k, (default, _, _) in NUMS.items():
        s.setdefault(k, default)
    s.setdefault("name", "小队长")
    return state


def save(state):
    os.makedirs(os.path.dirname(DATA), exist_ok=True)
    tmp = DATA + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=1)
    os.replace(tmp, DATA)


def root_of(t):
    return t["alt"] or t["id"]


def slots(state, period):
    """每个时段要完成的格子；二选一的项目在同一格里，做其中一个就算完成。"""
    out = {}
    for t in state["tasks"]:
        if t[period]:
            out.setdefault(root_of(t), []).append(t["id"])
    return list(out.values())


def count(state, got):
    return sum(1 for e in state["log"] if e.get("got") == got)


def nveh():
    """车的数量以 vehicles.js 为准，以后加车不用改这里。"""
    with open(os.path.join(PUBLIC, "vehicles.js"), encoding="utf-8") as f:
        return len(re.findall(r"^\s*\{ id: '", f.read(), re.M))


def counts(state):
    c = [0] * nveh()
    for x in state["garage"]:
        if x["car"] < len(c):
            c[x["car"]] += 1
    return c


def next_car(state):
    """下一台要造的车：这一轮还没有的车里排最前面的。返回 (序号, 第几轮)。"""
    c = counts(state)
    r = min(c)
    return c.index(r), r


def tickets(state):
    return count(state, "gift") - sum(1 for x in state["garage"] if x["how"] == "gift")


def free_mods(state):
    return count(state, "mod") - len(state["mods"])


def car_on(state, day):
    """这一天已经造好过一台车：每天最多一台，之后的奖励都是改装机会。"""
    return any(e.get("car") and e["date"] == day for e in state["log"])


def view(state):
    today = date.today()
    by_day = {}
    for e in state["log"]:
        by_day.setdefault(e["date"], []).append(e)
    days = [(today - timedelta(days=i)).isoformat() for i in range(27, -1, -1)]
    def done(day):
        return {p: sorted({e["task"] for e in by_day.get(day, []) if e["period"] == p}) for p in PERIODS}
    c = counts(state)
    r = min(c)
    nx = c.index(r)
    last = None
    for k, x in enumerate(state["garage"]):
        if x["how"] == "build" and x["date"] == days[-1]:
            last = {"i": x["car"], "cycle": sum(1 for y in state["garage"][:k] if y["car"] == x["car"])}
    fit = {}
    for m in state["mods"]:  # 同一个位置后装的换掉先装的；装饰不算车的改装件
        if m["slot"] == "decor":
            continue
        fit.setdefault(str(m["car"]), {})[m["slot"]] = m["item"]
    return {
        "settings": state["settings"], "tasks": state["tasks"],
        "slots": {p: slots(state, p) for p in PERIODS},
        "done": done(days[-1]), "doneYesterday": done(days[-2]),
        "carToday": car_on(state, days[-1]), "lastBuild": last, "tickets": tickets(state),
        "owned": {str(i): n - 1 for i, n in enumerate(c) if n}, "giftable": [i for i, n in enumerate(c) if n == r],
        "next": {"i": nx, "cycle": r, "have": count(state, "part") % 3}, "cars": len(state["garage"]), "free": free_mods(state), "fit": fit,
        "decor": [m["item"] for m in state["mods"] if m["slot"] == "decor"],
        "days": [{"date": d, "items": [{k: e[k] for k in ("id", "name", "period", "time", "reward", "got")}
                                       for e in by_day.get(d, [])]} for d in days],
        "parts": count(state, "part"),
        "ver": max(int(os.path.getmtime(os.path.join(PUBLIC, f))) for f in os.listdir(PUBLIC)),
        "urls": urls(), "utc": datetime.now().astimezone().utcoffset().total_seconds() / 3600,
    }


def find(state, tid):
    return next((t for t in state["tasks"] if t["id"] == tid), None)


def do_done(state, body):
    tid, eid = body.get("task"), body.get("id")
    if not isinstance(tid, str) or not isinstance(eid, str) or not 4 <= len(eid) <= 64:
        raise ValueError("bad request")
    for e in state["log"]:
        if e["id"] == eid:  # 断网重发，不重复计数
            return {"reward": e["reward"], "got": e["got"]}
    task = find(state, tid)
    if not task:  # 断网期间项目被删掉了
        return {"reward": False, "got": None}
    when = datetime.now()
    at = body.get("at")
    if isinstance(at, (int, float)) and 0 < time.time() - at / 1000 < 7 * 86400:
        when = datetime.fromtimestamp(at / 1000)
    late = body.get("yesterday") is True  # 家长补记昨天的
    if late:
        when = datetime.now() - timedelta(days=1)
    period = body.get("period") if body.get("period") in PERIODS else period_of(state, when)
    day = when.date().isoformat()
    slot = next((s for s in slots(state, period) if tid in s), None)
    if task.get("gift"):  # 送车的项目：每天一次，和其他奖励分开算
        reward = not any(e["date"] == day and e["task"] == tid and e.get("got") == "gift" for e in state["log"])
        got = "gift" if reward else None
    else:
        reward = slot is not None and not any(
            e["date"] == day and e["period"] == period and e["task"] in slot for e in state["log"])
        got = None if not reward else "mod" if car_on(state, day) else "part"
    entry = {"id": eid, "task": tid, "name": task["name"], "date": day, "period": period,
             "time": "补记" if late else when.strftime("%H:%M"), "reward": reward, "got": got}
    state["log"].append(entry)
    if got != "part":
        return {"reward": reward, "got": got}
    i, r = next_car(state)
    have = count(state, "part") % 3 or 3
    if have == 3:
        entry["car"] = True
        state["garage"].append({"car": i, "by": eid, "how": "build", "date": day})
    return {"reward": reward, "got": got, "car": i, "cycle": r, "have": have}


def do_undo(state, body):
    state["log"] = [e for e in state["log"] if e["id"] != body.get("id")]
    cars = [e for e in state["log"] if e.get("car")]
    for e in cars[count(state, "part") // 3:]:  # 零件不够了，最后一台车退回没造好的状态
        del e["car"]
    keep = {e["id"] for e in state["log"] if e.get("car")}
    state["garage"] = [x for x in state["garage"] if x["how"] != "build" or x["by"] in keep]
    while tickets(state) < 0:  # 撤销的那次已经领了车，收回最后领的那台
        k = max(k for k, x in enumerate(state["garage"]) if x["how"] == "gift")
        del state["garage"][k]
    if free_mods(state) < 0:  # 撤销的那次机会已经用掉了，拆下最后装的改装件
        state["mods"].pop()
    return {}


def do_mod(state, body):
    mid, car, slot, item = (body.get(k) for k in ("id", "car", "slot", "item"))
    if not isinstance(mid, str) or not 4 <= len(mid) <= 64 or type(car) is not int or not 0 <= car < 64 \
            or slot not in MOD_SLOTS or not isinstance(item, str) or not re.fullmatch(r"[a-z]{1,12}", item):
        raise ValueError("bad request")
    if any(m["id"] == mid for m in state["mods"]):
        return {}
    if car >= nveh() or not counts(state)[car]:
        raise ValueError("这台车还没造好")
    if free_mods(state) < 1:
        raise ValueError("改装机会已经用完了")
    state["mods"].append({"id": mid, "car": car, "slot": slot, "item": item, "date": date.today().isoformat()})
    return {}


def do_decor(state, body):
    """用一次改装机会给停车场、飞机场或水面装一件装饰。每件只装一次。"""
    mid, item = body.get("id"), body.get("item")
    if not isinstance(mid, str) or not 4 <= len(mid) <= 64 or not isinstance(item, str) or not re.fullmatch(r"[a-z]{1,12}", item):
        raise ValueError("bad request")
    if any(m["id"] == mid for m in state["mods"]):
        return {}
    if any(m["slot"] == "decor" and m["item"] == item for m in state["mods"]):
        raise ValueError("这件装饰已经装好了")
    if free_mods(state) < 1:
        raise ValueError("改装机会已经用完了")
    state["mods"].append({"id": mid, "car": -1, "slot": "decor", "item": item, "date": date.today().isoformat()})
    return {}


def do_settings(state, body):
    s = state["settings"]
    for k, (_, lo, hi) in NUMS.items():
        v = body.get(k)
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            s[k] = int(max(lo, min(hi, v)))
    if isinstance(body.get("name"), str) and body["name"].strip():
        s["name"] = body["name"].strip()[:12]
    return {}


def do_task(state, body):
    """新增（没有 id）或修改一个项目。"""
    def text(k, n):
        v = body.get(k)
        return v.strip()[:n] if isinstance(v, str) else ""
    name, scene, sec = text("name", 10), body.get("scene"), body.get("sec")
    if not name or scene not in SCENES or isinstance(sec, bool) or not isinstance(sec, (int, float)):
        raise ValueError("请填写名字、画面和时长")
    task = find(state, body.get("id"))
    if body.get("id") and not task:
        raise ValueError("这个项目已经被删掉了")
    if not task:
        if len(state["tasks"]) >= 20:
            raise ValueError("最多 20 个项目")
        task = {"id": "t" + uuid.uuid4().hex[:10], "alt": None}
        state["tasks"].append(task)
    task.update(name=name, title=text("title", 6) or name[:6], scene=scene, icon=text("icon", 8),
                sec=int(max(10, min(1800, sec))), am=body.get("am") is True, pm=body.get("pm") is True,
                gift=body.get("gift") is True)
    other = find(state, body.get("alt"))
    root = None
    if other and other is not task:
        root = root_of(other)
        if root == task["id"]:  # 对方本来就跟着我，关系不变
            return {}
    kids = [t for t in state["tasks"] if t["alt"] == task["id"]]
    ungroup(kids)
    task["alt"] = root
    return {}


def ungroup(kids):
    """领头的项目离开后，剩下的几个仍然保持互为二选一。"""
    for k in kids:
        k["alt"] = None if k is kids[0] else kids[0]["id"]


def do_task_delete(state, body):
    task = find(state, body.get("id"))
    if task:
        state["tasks"].remove(task)
        ungroup([t for t in state["tasks"] if t["alt"] == task["id"]])
    return {}


def do_task_move(state, body):
    ts, task = state["tasks"], find(state, body.get("id"))
    if task:
        i = ts.index(task)
        j = i + (-1 if body.get("up") is True else 1)
        if 0 <= j < len(ts):
            ts[i], ts[j] = ts[j], ts[i]
    return {}


def do_gift(state, body):
    gid, car = body.get("id"), body.get("car")
    if not isinstance(gid, str) or not 4 <= len(gid) <= 64 or type(car) is not int:
        raise ValueError("bad request")
    for x in state["garage"]:
        if x["by"] == gid:  # 重发
            return {}
    if tickets(state) < 1:
        raise ValueError("领车机会已经用完了")
    c = counts(state)
    if not 0 <= car < len(c) or c[car] != min(c):
        raise ValueError("这台车已经有了")
    state["garage"].append({"car": car, "by": gid, "how": "gift", "date": date.today().isoformat()})
    return {}


ROUTES = {"/api/done": do_done, "/api/undo": do_undo, "/api/mod": do_mod, "/api/decor": do_decor, "/api/gift": do_gift, "/api/settings": do_settings, "/api/task": do_task,
          "/api/task-delete": do_task_delete, "/api/task-move": do_task_move}
class Handler(BaseHTTPRequestHandler):
    def send(self, code, body, ctype):
        self.send_response(code)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)

    def json(self, obj, code=200):
        self.send(code, json.dumps(obj, ensure_ascii=False).encode(), "application/json")

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/state":
            with lock:
                return self.json(view(load()))
        name = {"/": "index.html", "/admin": "admin.html"}.get(path, path[1:])
        full = os.path.join(PUBLIC, name)
        ext = os.path.splitext(name)[1]
        if not re.fullmatch(r"[a-z0-9-]+\.[a-z]+", name) or ext not in TYPES or not os.path.isfile(full):
            return self.send(404, b"not found", "text/plain")
        with open(full, "rb") as f:
            self.send(200, f.read(), TYPES[ext])

    def do_POST(self):
        fn = ROUTES.get(self.path)
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not fn or not 0 < size < 10000 or "application/json" not in self.headers.get("Content-Type", ""):
                raise ValueError("bad request")
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict):
                raise ValueError("bad request")
            with lock:
                state = load()
                extra = fn(state, body)
                save(state)
                return self.json({**view(state), **extra})
        except ValueError as e:
            self.json({"error": str(e)}, 400)

    def log_message(self, *a):
        pass


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.168.255.255", 9))  # 不会真的发数据，只用来查本机地址
        return s.getsockname()[0]
    except OSError:
        return None
    finally:
        s.close()


def urls():
    """每次现查：开机时可能还没连上网。"""
    ip = lan_ip()
    return ["http://%s:%d" % (ip, PORT)] if ip else []


if __name__ == "__main__":
    try:
        srv = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    except OSError:
        sys.exit("端口 %d 已被占用：游戏可能已经在运行了。" % PORT)
    save(load())  # 旧数据在这里升级一次
    print("\n  小小工程队 开工啦！平板/手机连同一个 Wi-Fi，用浏览器打开：\n")
    for u in urls():
        print("    游戏 %s    管理 %s/admin" % (u, u))
    print("\n  游戏停止前，请保持它在运行。\n", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
