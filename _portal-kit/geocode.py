#!/usr/bin/env python3
# 住所から緯度経度を求める（国土地理院 住所検索API）。番地まで一致した分だけ採用し、推測で置かない。
# 使い方: geocode.py [--apply]   結果の集計だけ見るときは --apply なし
import json, pathlib, re, sys, time, unicodedata, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent
API = "https://msearch.gsi.go.jp/address-search/AddressSearch?q="
UA = "VIGORLAB-portal-geocode/1.0"
CACHE = pathlib.Path("/tmp/geo/cache.json")
cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}


KAN = {"〇": 0, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}


def kanji_num(m):
    t = m.group(0)
    if "十" in t:
        h, _, o = t.partition("十")
        return str((KAN[h] if h else 1) * 10 + (KAN[o] if o else 0))
    return "".join(str(KAN[c]) for c in t)


def key(a):
    a = unicodedata.normalize("NFKC", a or "")
    a = re.sub(r"\s+|〒\d{3}-?\d{4}", "", a)
    a = re.sub(r"[〇一二三四五六七八九]?十?[〇一二三四五六七八九]?(?=丁目|条|線|番地|番|号)|[〇一二三四五六七八九]+(?=丁目|条|線|番地|番|号)", lambda m: kanji_num(m) if m.group(0) else "", a)
    a = re.sub(r"(?<=[県府都道])[^県府都道市区町村]{1,4}郡", "", a)
    a = a.replace("大字", "").replace("字", "")
    a = re.sub(r"(丁目|番地|番|号|線)", "-", a)
    a = re.sub(r"[‐‑‒–—―−ー－]", "-", a)
    return re.sub(r"-+", "-", a).strip("-")


def same_place(ours, gsi):
    """番地まで一致。枝番だけ多い（1056と1056-1）場合は同じ区画として許可する"""
    mo, mg = re.search(r"^(.*?)(\d+(?:-\d+)*)$", ours), re.search(r"^(.*?)(\d+(?:-\d+)*)$", gsi)
    if not (mo and mg) or mo[1] != mg[1]:
        return False
    co, cg = mo[2].split("-"), mg[2].split("-")
    return co[:len(cg)] == cg and len(co) - len(cg) in (0, 1) and len(cg) >= 1 and (len(cg) >= 2 or len(mg[2]) >= 2)


def lookup(address):
    if address in cache:
        return cache[address]
    try:
        res = json.loads(urllib.request.urlopen(urllib.request.Request(API + urllib.parse.quote(address), headers={"User-Agent": UA}), timeout=20).read())
    except Exception:
        res = None
    cache[address] = res
    time.sleep(0.25)
    return res


def geocode(address):
    """番地まで含めて一致した結果だけ返す。(lat, lng) または None"""
    k = key(address)
    if not re.search(r"\d", k):
        return None
    for r in lookup(address) or []:
        if same_place(k, key(r["properties"]["title"])):
            lng, lat = r["geometry"]["coordinates"]
            return round(lat, 6), round(lng, 6)
    return None


def run_portals(apply):
    out = {}
    for portal in ("michi-no-eki", "onsen", "shachuhaku"):
        p = ROOT / portal / "data/items.json"
        data = json.loads(p.read_text(encoding="utf-8"))
        n = hit = 0
        for it in data["items"]:
            if not it.get("address") or it.get("lat") is not None:
                continue
            n += 1
            g = geocode(it["address"])
            if g:
                hit += 1
                it["lat"], it["lng"] = g
        out[portal] = (len(data["items"]), n, hit)
        if apply and hit:
            dump = lambda v: json.dumps(v, ensure_ascii=False)
            rows = ",\n".join(dump(i) for i in data["items"])
            p.write_text(f'{{\n"meta": {dump(data["meta"])},\n"items": [\n{rows}\n]\n}}\n', encoding="utf-8")
    return out


def run_festivals(apply):
    n = hit = 0
    miss = []
    for p in sorted((ROOT / "matsuri/festivals").glob("*/data.js")):
        s = p.read_text(encoding="utf-8")
        m = re.search(r'mapReference\s*:\s*\{(.*?)\n\s*\}', s, re.S) or re.search(r'"mapReference"\s*:\s*\{(.*?)\n\s*\}', s, re.S)
        if not m or re.search(r'"?lat"?\s*:\s*-?\d', m.group(1)):
            continue
        q = re.search(r'"?query"?\s*:\s*"([^"]+)"', m.group(1))
        if not q:
            continue
        n += 1
        addr = re.search(r"(北海道|東京都|京都府|大阪府|.{2,3}県).*$", q[1])
        g = geocode(addr[0]) if addr else None
        if not g:
            miss.append((p.parent.name, q[1]))
            continue
        hit += 1
        if apply:
            qm = re.search(r'(\n(\s*))("?)query\3\s*:\s*"[^"]+",?', s[m.start(1):m.end(1)])
            if not qm:
                hit -= 1
                miss.append((p.parent.name, '書式が想定外'))
                continue
            start = m.start(1) + qm.start()
            line_end = m.start(1) + qm.end()
            ind, quote = qm.group(2), qm.group(3)
            seg = s[start:line_end]
            if not seg.rstrip().endswith(","):
                seg += ","
            ins = f'\n{ind}{quote}lat{quote}: {g[0]},\n{ind}{quote}lng{quote}: {g[1]},'
            s = s[:start] + seg + ins + s[line_end:]
            p.write_text(s, encoding="utf-8")
    return n, hit, miss


if __name__ == "__main__":
    apply = "--apply" in sys.argv
    print("ポータル(全件, 対象, 一致):", run_portals(apply))
    n, hit, miss = run_festivals(apply)
    print(f"祭り: 対象{n} 一致{hit} 不一致{len(miss)}")
    for x in miss[:6]:
        print("  不一致例:", x)
    CACHE.parent.mkdir(exist_ok=True)
    CACHE.write_text(json.dumps(cache, ensure_ascii=False))
