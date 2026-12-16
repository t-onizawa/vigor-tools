#!/usr/bin/env python3
# 駅の読み（ひらがな）を OpenStreetMap（© OpenStreetMap contributors, ODbL）から求める。
# 採用条件: 駅名が完全一致し、国土数値情報の駅の位置から1.5km以内で最も近い駅ポイントに、読み（name:ja-Hira または name:ja_kana）があるもの。
# 入力: /Volumes/Storage/geo-work/station-osm.json（osm_station_readings.py の出力）  出力: _portal-kit/station-readings.json
import json, math, pathlib, re, unicodedata
ROOT = pathlib.Path(__file__).resolve().parent.parent
osm = json.load(open("/Volumes/Storage/geo-work/station-osm.json"))
st = json.load(open(ROOT / "_portal-kit/stations-data.json"))["stations"]
nk = lambda s: re.sub(r"\s+", "", unicodedata.normalize("NFKC", s or ""))
kata2hira = lambda s: "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)
def hav(a, b):
    r = math.pi / 180; dl = (b[0] - a[0]) * r; dn = (b[1] - a[1]) * r
    x = math.sin(dl / 2) ** 2 + math.cos(a[0] * r) * math.cos(b[0] * r) * math.sin(dn / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))
by = {}
for o in osm:
    by.setdefault(re.sub(r"駅$", "", nk(o["name"])), []).append(o)
out, miss = {}, 0
for s in st:
    c = [(hav((s["lat"], s["lng"]), (o["lat"], o["lon"])), o) for o in by.get(nk(s["name"]), [])]
    c = [x for x in c if x[0] <= 1.5]
    c.sort(key=lambda x: x[0])
    got = None
    for d, o in c:
        r = o["hira"] or o["kana"]
        if r:
            got = kata2hira(nk(r)).replace("えき", "", 1) if nk(r).endswith(("えき", "エキ")) else kata2hira(nk(r)); break
    if got and re.fullmatch(r"[ぁ-んー・]+", got): out[s["id"]] = got
    else: miss += 1
(ROOT / "_portal-kit/station-readings.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
print("読みあり", len(out), "/", len(st), "なし", miss)
