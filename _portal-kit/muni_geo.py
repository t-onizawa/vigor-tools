#!/usr/bin/env python3
# 市区町村の代表点（国土地理院の住所検索の先頭一致）。近隣リンクの並び順にだけ使う概略位置
import json, pathlib, time, urllib.parse, urllib.request, unicodedata
ROOT = pathlib.Path(__file__).resolve().parent.parent
API = "https://msearch.gsi.go.jp/address-search/AddressSearch?q="
UA = "VIGORLAB-portal-geocode/1.0"
out_path = ROOT / "_portal-kit/muni-geo.json"
out = json.loads(out_path.read_text()) if out_path.exists() else {}
munis = json.loads((ROOT / "municipality/data/items.json").read_text(encoding="utf-8"))["items"]
nk = lambda s: unicodedata.normalize("NFKC", s or "")
n = 0
for m in munis:
    if m["id"] in out:
        continue
    q = m["prefecture"] + m["name"]
    try:
        res = json.loads(urllib.request.urlopen(urllib.request.Request(API + urllib.parse.quote(q), headers={"User-Agent": UA}), timeout=20).read())
    except Exception:
        res = []
    hit = next((r for r in res if nk(r["properties"]["title"]).replace("郡", "") .startswith(nk(q).replace("郡", "")) or nk(r["properties"]["title"]) == nk(q)), None)
    if hit:
        lng, lat = hit["geometry"]["coordinates"]
        out[m["id"]] = [round(lat, 4), round(lng, 4)]
    n += 1
    if n % 100 == 0:
        out_path.write_text(json.dumps(out))
    time.sleep(0.25)
out_path.write_text(json.dumps(out))
print(len(out), "/", len(munis))
