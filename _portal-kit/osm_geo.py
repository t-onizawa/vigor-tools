#!/usr/bin/env python3
# OpenStreetMap（© OpenStreetMap contributors, ODbL）から座標を取り込む。
# 取り込む条件: 名称が完全一致し、候補が1地点に定まり、国土地理院の逆引きで市町村コードも一致したものだけ。曖昧なものは取り込まない。
# 使い方: osm_geo.py [--apply]
import json, pathlib, re, sys, time, unicodedata, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = "VIGORLAB-portal-geo/1.0 (+https://vigorlab.net/)"
OVERPASS = "https://overpass-api.de/api/interpreter"
REV = "https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat={}&lon={}"
CACHE = pathlib.Path("/tmp/geo/osm-cache.json")
cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
nk = lambda s: re.sub(r"\s+", "", unicodedata.normalize("NFKC", s or ""))


def overpass(names):
    q = "[out:json][timeout:120];(" + "".join(f'nwr["name"~"^({"|".join(re.escape(n) for n in names)})$"];' for _ in [0]) + ");out center tags;"
    k = "ov:" + q
    if k in cache:
        return cache[k]
    for attempt in range(3):
        try:
            req = urllib.request.Request(OVERPASS, data=urllib.parse.urlencode({"data": q}).encode(), headers={"User-Agent": UA})
            res = json.loads(urllib.request.urlopen(req, timeout=180).read())["elements"]
            cache[k] = res
            time.sleep(8)
            return res
        except Exception as e:
            print("  overpass失敗:", type(e).__name__, attempt)
            time.sleep(30)
    return []


def muni_of(lat, lng):
    k = f"rev:{lat:.5f},{lng:.5f}"
    if k not in cache:
        try:
            r = json.loads(urllib.request.urlopen(urllib.request.Request(REV.format(lat, lng), headers={"User-Agent": UA}), timeout=20).read())
            cache[k] = (r.get("results") or {}).get("muniCd")
        except Exception:
            cache[k] = None
        time.sleep(0.25)
    return cache[k]


def point(e):
    return (e["lat"], e["lon"]) if "lat" in e else ((e["center"]["lat"], e["center"]["lon"]) if "center" in e else None)


def dist2(a, b):
    return (a[0] - b[0]) ** 2 + ((a[1] - b[1]) * 0.82) ** 2


def resolve(cands, code5):
    """候補のうち、市町村が一致する地点が（300m以内の重複を除いて）1つに定まるときだけ返す"""
    pts = []
    for e in cands:
        p = point(e)
        if p and (muni_of(*p) or "")[:5] == code5:
            pts.append(p)
    uniq = []
    for p in pts:
        if all(dist2(p, q) > (0.003) ** 2 for q in uniq):
            uniq.append(p)
    return (round(uniq[0][0], 6), round(uniq[0][1], 6)) if len(uniq) == 1 else None


def chunks(xs, n):
    for i in range(0, len(xs), n):
        yield xs[i:i + n]


def by_name(names):
    idx = {}
    for part in chunks(sorted(set(names)), 60):
        for e in overpass(part):
            nm = (e.get("tags") or {}).get("name")
            if nm:
                idx.setdefault(nk(nm), []).append(e)
    return idx


def run(apply):
    stats = {}
    munis = json.loads((ROOT / "municipality/data/items.json").read_text(encoding="utf-8"))["items"]
    code_of = {(m["prefecture"], m["name"]): m["id"] for m in munis}
    # 道の駅・温泉・車中泊
    for portal, variants in (("michi-no-eki", lambda n: [n if n.startswith("道の駅") else "道の駅" + n, "道の駅 " + n]), ("onsen", lambda n: [n]), ("shachuhaku", lambda n: [n])):
        p = ROOT / portal / "data/items.json"
        data = json.loads(p.read_text(encoding="utf-8"))
        todo = [i for i in data["items"] if i.get("lat") is None]
        names = [v for i in todo for v in variants(i["name"])]
        idx = by_name(names)
        hit = 0
        for i in todo:
            cands = [e for v in variants(i["name"]) for e in idx.get(nk(v), [])]
            g = resolve(cands, str(i["municipalityCode"])[:5]) if cands else None
            if g:
                i["lat"], i["lng"], i["geoSource"] = g[0], g[1], "osm"
                hit += 1
        stats[portal] = (len(data["items"]), len(todo), hit)
        if apply and hit:
            dump = lambda v: json.dumps(v, ensure_ascii=False)
            rows = ",\n".join(dump(i) for i in data["items"])
            p.write_text(f'{{\n"meta": {dump(data["meta"])},\n"items": [\n{rows}\n]\n}}\n', encoding="utf-8")
    # 祭り（会場名の完全一致）
    fest = []
    for p in sorted((ROOT / "matsuri/festivals").glob("*/data.js")):
        s = p.read_text(encoding="utf-8")
        m = re.search(r'"?mapReference"?\s*:\s*\{(.*?)\n\s*\}', s, re.S)
        if not m or re.search(r'"?lat"?\s*:\s*-?\d', m.group(1)):
            continue
        lab = re.search(r'"?label"?\s*:\s*"([^"]+)"', m.group(1))
        pref = re.search(r'"?prefecture"?\s*:\s*"([^"]+)"', s)
        city = re.search(r'"?city"?\s*:\s*"([^"]+)"', s)
        if lab and pref and city:
            fest.append((p, lab[1], pref[1], city[1]))
    idx = by_name([f[1] for f in fest])
    hit = 0
    for p, lab, pref, city in fest:
        code = code_of.get((pref, city))
        cands = idx.get(nk(lab), [])
        g = resolve(cands, str(code)[:5]) if code and cands else None
        if not g:
            continue
        hit += 1
        if apply:
            s = p.read_text(encoding="utf-8")
            m = re.search(r'"?mapReference"?\s*:\s*\{(.*?)\n\s*\}', s, re.S)
            qm = re.search(r'(\n(\s*))("?)query\3\s*:\s*"[^"]+",?', s[m.start(1):m.end(1)])
            if not qm:
                hit -= 1
                continue
            start, end = m.start(1) + qm.start(), m.start(1) + qm.end()
            seg = s[start:end]
            seg += "" if seg.rstrip().endswith(",") else ","
            ind, q = qm.group(2), qm.group(3)
            s = s[:start] + seg + f'\n{ind}{q}lat{q}: {g[0]},\n{ind}{q}lng{q}: {g[1]},' + s[end:]
            p.write_text(s, encoding="utf-8")
    stats["festivals"] = (len(fest), hit)
    return stats


if __name__ == "__main__":
    st = run("--apply" in sys.argv)
    print(st)
    CACHE.write_text(json.dumps(cache, ensure_ascii=False))
