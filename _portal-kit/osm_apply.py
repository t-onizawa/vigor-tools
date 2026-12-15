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
T = {t["id"]: t for t in targets if t["kind"] == "festival"}
review = []
for slug, t in T.items():
    f = ROOT / "matsuri/festivals" / slug / "data.js"; s = f.read_text(encoding="utf-8")
    blk = re.search(r'("?mapReference"?\s*:\s*\{)(.*?)(\n\s*\})', s, re.S)
    if not blk: continue
    body = blk.group(2); m = matches.get(f"festival|{slug}"); org = t.get("origin"); new = body
    q = '"' if '"lat"' in body or '"query"' in body or '"label"' in body else ""
    ind = re.search(r'\n(\s*)\S', body).group(1)
    def setcoords(b, lat, lng, src):
        b = re.sub(r'\n\s*"?(?:lat|lng|geoSource)"?\s*:[^\n]*', "", b)
        anchor = re.search(r'\n\s*"?query"?\s*:\s*"[^"]*",?', b) or re.search(r'\n\s*"?label"?\s*:\s*"[^"]*",?', b)
        seg = anchor.group(0); seg2 = seg if seg.rstrip().endswith(",") else seg + ","
        return b[:anchor.start()] + seg2 + f'\n{ind}{q}lat{q}: {lat},\n{ind}{q}lng{q}: {lng},\n{ind}{q}geoSource{q}: "osm",' + b[anchor.end():]
    def dropcoords(b):
        return re.sub(r'\n\s*"?(?:lat|lng|geoSource)"?\s*:[^\n]*', "", b)
    if org is None:
        if m: new = setcoords(body, m["lat"], m["lng"], "osm"); bump("祭り:osm追加")
    elif org in ("google_place_url", "google_official_link"):
        if m: new = setcoords(body, m["lat"], m["lng"], "osm"); bump("祭り:Google由来→OSMに置換")
        else: new = dropcoords(body); bump("祭り:Google由来→座標を外す")
    elif org == "unrecorded":
        if m:
            d = hav((t["lat"], t["lng"]), (m["lat"], m["lng"]))
            if d <= 0.5: new = setcoords(body, m["lat"], m["lng"], "osm"); bump("祭り:出所不明→OSMで確認(500m以内)し置換")
            else: bump("祭り:出所不明→OSMと500m超ずれ(据え置き)"); review.append((slug, t["name"], round(d, 2)))
        else: bump("祭り:出所不明→OSM該当なし(据え置き)")
    elif org == "gsi":
        new = re.sub(r'(\n\s*"?lng"?\s*:[^\n]*)', lambda x: x.group(1) + (x.group(1).rstrip().endswith(",") and "" or ""), body, 1)
        if "geoSource" not in body:
            lg = re.search(r'\n(\s*)("?)lng\2\s*:[^\n]*?,?(?=\n)', body)
            if lg: new = body[:lg.end()] + ("" if lg.group(0).rstrip().endswith(",") else ",") + f'\n{lg.group(1)}{lg.group(2)}geoSource{lg.group(2)}: "gsi",' + body[lg.end():]
        bump("祭り:gsi既存")
    if apply and new != body:
        f.write_text(s[:blk.start(2)] + new + s[blk.end(2):], encoding="utf-8")
print(json.dumps(stat, ensure_ascii=False, indent=1))
print("要確認（出所不明で500m超ずれ）", review[:15])
