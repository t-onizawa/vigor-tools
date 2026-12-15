#!/usr/bin/env python3
# osm_match.py の結果（OpenStreetMap contributors, ODbL）をデータに反映する。取得元は geoSource に残す。
# 使い方: osm_apply.py /path/to/matches.json /path/to/targets.json [--apply]
import json, math, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
matches = json.load(open(sys.argv[1])); targets = json.load(open(sys.argv[2])); apply = "--apply" in sys.argv
def hav(a, b):
    r = math.pi / 180; dl = (b[0] - a[0]) * r; dn = (b[1] - a[1]) * r
    x = math.sin(dl / 2) ** 2 + math.cos(a[0] * r) * math.cos(b[0] * r) * math.sin(dn / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))
stat = {}
def bump(k): stat[k] = stat.get(k, 0) + 1
# --- 施設ポータル ---
for kind in ("michi-no-eki", "onsen", "shachuhaku"):
    p = ROOT / kind / "data/items.json"; data = json.loads(p.read_text(encoding="utf-8"))
    for it in data["items"]:
        m = matches.get(f"{kind}|{it['id']}")
        if it.get("lat") is not None:
            it.setdefault("geoSource", "gsi"); bump(f"{kind}:gsi既存")
        elif m:
            it["lat"], it["lng"], it["geoSource"], it["geoRef"] = m["lat"], m["lng"], "osm", "osm:" + m["osm"]; bump(f"{kind}:osm追加")
    if apply:
        dump = lambda v: json.dumps(v, ensure_ascii=False)
        rows = ",\n".join(dump(i) for i in data["items"])
        p.write_text(f'{{\n"meta": {dump(data["meta"])},\n"items": [\n{rows}\n]\n}}\n', encoding="utf-8")
# --- 祭り ---
# data.js の書式は、複数行と1行（圧縮）の両方がある。mapReference の中身を「キーと値」に分けて直す
def split_top(body):
    parts, depth, cur, q, esc = [], 0, "", None, False
    for ch in body:
        if q:
            cur += ch
            if esc: esc = False
            elif ch == "\\": esc = True
            elif ch == q: q = None
            continue
        if ch in "\"'`": q = ch; cur += ch; continue
        if ch in "{[(": depth += 1
        if ch in "}])": depth -= 1
        if ch == "," and depth == 0: parts.append(cur); cur = ""; continue
        cur += ch
    if cur.strip(): parts.append(cur)
    return parts
def find_block(s):
    m = re.search(r'"?mapReference"?\s*:\s*\{', s)
    if not m: return None
    i = m.end(); depth = 1; q = None; esc = False
    while i < len(s) and depth:
        ch = s[i]
        if q:
            if esc: esc = False
            elif ch == "\\": esc = True
            elif ch == q: q = None
        elif ch in "\"'`": q = ch
        elif ch == "{": depth += 1
        elif ch == "}": depth -= 1
        i += 1
    return m.end(), i - 1
def key_of(part): return re.match(r'\s*"?([A-Za-z_]+)"?\s*:', part).group(1) if re.match(r'\s*"?([A-Za-z_]+)"?\s*:', part) else None
def rebuild(parts, multiline, ind, tail):
    items = [x.strip() for x in parts if x.strip()]
    return ("\n" + ind + (",\n" + ind).join(items) + tail) if multiline else ",".join(items)
T = {t["id"]: t for t in targets if t["kind"] == "festival"}
review = []
for slug, t in T.items():
    f = ROOT / "matsuri/festivals" / slug / "data.js"; s = f.read_text(encoding="utf-8")
    bl = find_block(s)
    if not bl: continue
    body = s[bl[0]:bl[1]]; m = matches.get(f"festival|{slug}"); org = t.get("origin")
    multiline = "\n" in body
    ind = (re.search(r"\n([ \t]*)\S", body) or [None, "    "])[1] if multiline else ""
    tail = re.search(r"\n[ \t]*$", body).group(0) if multiline and re.search(r"\n[ \t]*$", body) else ""
    quoted = bool(re.search(r'"(?:label|query|mapUrl)"\s*:', body))
    parts = split_top(body)
    def drop(ps): return [x for x in ps if key_of(x) not in ("lat", "lng", "geoSource")]
    def put(ps, lat, lng, src):
        ps = drop(ps); k = (lambda n: f'"{n}"') if quoted else (lambda n: n)
        at = next((i + 1 for i, x in enumerate(ps) if key_of(x) in ("query", "label")), 0)
        ps[at:at] = [f"{k('lat')}:{' ' if multiline else ''}{lat}", f"{k('lng')}:{' ' if multiline else ''}{lng}", f'{k("geoSource")}:{" " if multiline else ""}"{src}"']
        return ps
    new = None
    if org is None:
        if m: new = put(parts, m["lat"], m["lng"], "osm"); bump("祭り:osm追加")
    elif org in ("google_place_url", "google_official_link"):
        if m: new = put(parts, m["lat"], m["lng"], "osm"); bump("祭り:Google由来→OSMに置換")
        else: new = drop(parts); bump("祭り:Google由来→座標を外す")
    elif org == "unrecorded":
        if m:
            d = hav((t["lat"], t["lng"]), (m["lat"], m["lng"]))
            if d <= 0.5: new = put(parts, m["lat"], m["lng"], "osm"); bump("祭り:出所不明→OSMで確認(500m以内)し置換")
            else: bump("祭り:出所不明→OSMと500m超ずれ(据え置き)"); review.append((slug, t["name"], round(d, 2)))
        else: bump("祭り:出所不明→OSM該当なし(据え置き)")
    elif org == "gsi":
        if not any(key_of(x) == "geoSource" for x in parts):
            k = (lambda n: f'"{n}"') if quoted else (lambda n: n)
            at = next(i + 1 for i, x in enumerate(parts) if key_of(x) == "lng")
            new = parts[:at] + [f'{k("geoSource")}:{" " if multiline else ""}"gsi"'] + parts[at:]
        bump("祭り:gsi既存")
    if apply and new is not None:
        f.write_text(s[:bl[0]] + rebuild(new, multiline, ind, tail) + s[bl[1]:], encoding="utf-8")
print(json.dumps(stat, ensure_ascii=False, indent=1))
print("要確認（出所不明で500m超ずれ）", review[:15])
