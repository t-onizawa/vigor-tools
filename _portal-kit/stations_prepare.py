#!/usr/bin/env python3
# 国土数値情報「駅別乗降客数」(S12-24, 国土交通省, CC BY 4.0) から、関東1都6県の駅を整形して _portal-kit/stations-data.json に書き出す。
# 乗降客数は最新の2023年度分（S12_057）。事業者ごとの値をそのまま持ち、合算はしない（乗換えの二重計上を避ける）。
# 所在地（市区町村）は国土地理院の逆引きで求める。使い方: stations_prepare.py /path/to/S12-24.zip
import collections, json, pathlib, sys, time, urllib.request, zipfile
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_portal-kit/stations-data.json"
REV = "https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat={}&lon={}"
KANTO = {"08": "茨城県", "09": "栃木県", "10": "群馬県", "11": "埼玉県", "12": "千葉県", "13": "東京都", "14": "神奈川県"}
MIN_PASSENGERS = 5000
z = zipfile.ZipFile(sys.argv[1])
d = json.loads(z.read("UTF-8/S12-24_NumberOfPassengers.geojson").decode("utf-8"))
G = collections.OrderedDict()
for f in d["features"]:
    p = f["properties"]; c = f["geometry"]["coordinates"]
    g = G.setdefault(p["S12_001g"], {"id": p["S12_001g"], "name": p["S12_001"], "ops": [], "pts": []})
    g["pts"].append(((c[0][1] + c[-1][1]) / 2, (c[0][0] + c[-1][0]) / 2))
    v = p.get("S12_057")
    g["ops"].append({"operator": p["S12_002"], "line": p["S12_003"], "passengers": int(v) if isinstance(v, (int, float)) and v > 0 else None})
munis = {m["id"][:5]: m for m in json.loads((ROOT / "municipality/data/items.json").read_text(encoding="utf-8"))["items"]}
cache_path = pathlib.Path("/Volumes/Storage/geo-work/station-rev-cache.json")
cache = json.loads(cache_path.read_text()) if cache_path.exists() else {}
def rev(lat, lng):
    k = f"{lat:.5f},{lng:.5f}"
    if k not in cache:
        try:
            r = json.loads(urllib.request.urlopen(urllib.request.Request(REV.format(lat, lng), headers={"User-Agent": "VIGORLAB-stations/1.0"}), timeout=20).read())
            cache[k] = (r.get("results") or {}).get("muniCd")
        except Exception:
            cache[k] = None
        time.sleep(0.2)
    return cache[k]
out = []; skipped = collections.Counter()
for g in G.values():
    lat = sum(p[0] for p in g["pts"]) / len(g["pts"]); lng = sum(p[1] for p in g["pts"]) / len(g["pts"])
    mx = max([o["passengers"] or 0 for o in g["ops"]] or [0])
    if mx < MIN_PASSENGERS: skipped["乗降客数が少ない/非公表"] += 1; continue
    if not (34.8 <= lat <= 37.2 and 138.3 <= lng <= 141.0): skipped["関東の範囲外"] += 1; continue
    cd = rev(lat, lng)
    if not cd or cd[:2] not in KANTO: skipped["関東1都6県でない/逆引き不可"] += 1; continue
    m = munis.get(cd[:5])
    if not m: skipped["市区町村コードが一致しない"] += 1; continue
    ops = sorted({(o["operator"], o["line"], o["passengers"]) for o in g["ops"]}, key=lambda x: -(x[2] or 0))
    out.append({"id": g["id"], "name": g["name"], "lat": round(lat, 5), "lng": round(lng, 5), "pref": KANTO[cd[:2]], "municipalityCode": m["id"], "city": m["name"], "maxPassengers": mx,
                "lines": [{"operator": a, "line": b, "passengers": c} for a, b, c in ops][:8]})
    if len(out) % 100 == 0: cache_path.write_text(json.dumps(cache))
cache_path.write_text(json.dumps(cache))
out.sort(key=lambda s: -s["maxPassengers"])
OUT.write_text(json.dumps({"meta": {"source": "国土数値情報（駅別乗降客数データ）（国土交通省）を加工して作成", "sourceUrl": "https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-S12-2024.html", "license": "CC BY 4.0", "passengersYear": "2023年度（令和5年度）", "minPassengers": MIN_PASSENGERS}, "stations": out}, ensure_ascii=False), encoding="utf-8")
print("関東の駅", len(out), dict(skipped))
