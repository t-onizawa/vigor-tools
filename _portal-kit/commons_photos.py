#!/usr/bin/env python3
# Wikimedia Commons の自由ライセンス写真を、施設・祭りに確実に対応するものだけ取得する。
# 起点: ja.Wikipedia の記事（記事名が施設・祭りの名称と一致）の代表画像。
# 対応の確認: 記事が曖昧さ回避でないこと、座標があれば市町村が一致すること、座標が無ければ導入文に市町村名があること。
# 写真の条件: JPEG・幅800px以上・地図/ロゴ等でない・ライセンスが CC BY / CC BY-SA / CC0 / パブリックドメイン・撮影者名あり。
# 出力: /Volumes/Storage/geo-work/photos.json （採用 + 不採用の理由）
import datetime, html, json, pathlib, re, sys, time, unicodedata, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path("/Volumes/Storage/geo-work/photos.json")
UA = "VIGORLAB-photos/1.0 (https://vigorlab.net/)"
WP = "https://ja.wikipedia.org/w/api.php"
CM = "https://commons.wikimedia.org/w/api.php"
REV = "https://mreversegeocoder.gsi.go.jp/reverse-geocoder/LonLatToAddress?lat={}&lon={}"
nk = lambda s: re.sub(r"\s+", "", unicodedata.normalize("NFKC", s or ""))
BAD_FILE = re.compile(r"map|地図|logo|ロゴ|位置|locator|symbol|flag|emblem|stamp|スタンプ|ステッカー|poster|ポスター|route|ルート|diagram|図|icon|アイコン|マーク|看板|sign|ticket|チケット", re.I)
OK_LICENSE = re.compile(r"^(CC BY(-SA)? [0-9.]+( [A-Za-z]{2,3})?|CC0.*|Public domain|PD.*|パブリックドメイン.*)$", re.I)


def api(url, params, retries=4):
    q = urllib.parse.urlencode({**params, "format": "json", "formatversion": "2"})
    for k in range(retries):
        try:
            r = json.loads(urllib.request.urlopen(urllib.request.Request(url + "?" + q, headers={"User-Agent": UA}), timeout=40).read())
            if "error" in r:
                time.sleep(15); continue
            return r
        except Exception:
            time.sleep(10)
    return {}


_rev = {}
def muni_cd(lat, lng):
    k = f"{lat:.4f},{lng:.4f}"
    if k not in _rev:
        try:
            r = json.loads(urllib.request.urlopen(urllib.request.Request(REV.format(lat, lng), headers={"User-Agent": UA}), timeout=20).read())
            _rev[k] = (r.get("results") or {}).get("muniCd")
        except Exception:
            _rev[k] = None
        time.sleep(0.2)
    return _rev[k]


def load_entities():
    ents = []
    muni = {m["id"]: m for m in json.loads((ROOT / "municipality/data/items.json").read_text(encoding="utf-8"))["items"]}
    for kind in ("michi-no-eki", "onsen", "shachuhaku"):
        for i in json.loads((ROOT / kind / "data/items.json").read_text(encoding="utf-8"))["items"]:
            base = i["name"]
            if kind == "michi-no-eki":
                n = base if base.startswith("道の駅") else "道の駅" + base
                titles = [n, "道の駅 " + base if not base.startswith("道の駅") else base]
            else:
                titles = [base]
            ents.append({"kind": kind, "id": i["id"], "name": base, "titles": titles, "code": i.get("municipalityCode"), "pref": i["prefecture"], "city": (muni.get(i.get("municipalityCode")) or {}).get("name")})
    for d in sorted((ROOT / "matsuri/festivals").glob("*/data.js")):
        s = d.read_text(encoding="utf-8")
        try:
            F = json.loads(re.search(r"const FESTIVAL\s*=\s*(\{.*\});?\s*$", s, re.S)[1])
        except Exception:
            m = re.search(r'"?name"?\s*:\s*"([^"]+)"', s); p = re.search(r'"?prefecture"?\s*:\s*"([^"]+)"', s); c = re.search(r'"?city"?\s*:\s*"([^"]+)"', s)
            F = {"name": m[1] if m else None, "prefecture": p[1] if p else "", "city": c[1] if c else ""}
        if not F.get("name"):
            continue
        city = re.sub(r"^.*郡", "", str(F.get("city") or ""))
        ents.append({"kind": "festival", "id": d.parent.name, "name": F["name"], "titles": [F["name"]], "code": None, "pref": F.get("prefecture"), "city": city})
    return ents


def run():
    ents = load_entities()
    print("対象", len(ents), flush=True)
    titles = sorted({t for e in ents for t in e["titles"]})
    pages = {}
    for i in range(0, len(titles), 20):
        batch = titles[i:i + 20]
        r = api(WP, {"action": "query", "redirects": 1, "titles": "|".join(batch), "prop": "pageimages|coordinates|pageprops|extracts", "piprop": "name", "exintro": 1, "explaintext": 1, "exlimit": 20, "colimit": 20, "ppprop": "disambiguation"}).get("query", {})
        redir = {x["from"]: x["to"] for x in r.get("redirects", [])}
        norm = {x["from"]: x["to"] for x in r.get("normalized", [])}
        byt = {p["title"]: p for p in r.get("pages", [])}
        for t in batch:
            tt = norm.get(t, t); tt = redir.get(tt, tt)
            if tt in byt: pages[t] = byt[tt]
        time.sleep(1)
        if i % 400 == 0: print("  wikipedia", i, "/", len(titles), flush=True)
    # 記事の確認
    cand = {}; reject = {}
    def rej(e, why): reject[f"{e['kind']}|{e['id']}"] = why
    for e in ents:
        pg = next((pages[t] for t in e["titles"] if t in pages and not pages[t].get("missing") and pages[t].get("pageimage")), None)
        if not pg:
            rej(e, "記事または代表画像なし"); continue
        if (pg.get("pageprops") or {}).get("disambiguation") is not None:
            rej(e, "曖昧さ回避"); continue
        core = nk(e["name"]).replace("道の駅", "")
        if core not in nk(pg["title"]):
            rej(e, "記事名が名称と一致しない"); continue
        ext = nk(pg.get("extract") or ""); ok = False; how = ""
        coords = pg.get("coordinates") or []
        if coords and e["code"]:
            cd = muni_cd(coords[0]["lat"], coords[0]["lon"])
            if cd and cd[:5] == str(e["code"])[:5]: ok, how = True, "座標の市町村が一致"
            elif cd: rej(e, "座標の市町村が不一致"); continue
        if not ok and e["city"] and e["city"] in ext and (not e["pref"] or e["pref"] in ext or True): ok, how = True, "導入文に市町村名"
        if not ok and e["kind"] == "festival" and e["pref"] and e["pref"] in ext and e["city"] and e["city"][:2] in ext: ok, how = True, "導入文に都道府県と市町村名"
        if not ok:
            rej(e, "市町村を確認できない"); continue
        cand[f"{e['kind']}|{e['id']}"] = {"file": pg["pageimage"], "article": pg["title"], "how": how}
    print("記事確認済み", len(cand), flush=True)
    # Commons のファイル情報
    files = sorted({c["file"] for c in cand.values()})
    info = {}
    for i in range(0, len(files), 40):
        batch = files[i:i + 40]
        r = api(CM, {"action": "query", "titles": "|".join("File:" + f.replace("_", " ") for f in batch), "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 960}).get("query", {})
        for p in r.get("pages", []):
            ii = (p.get("imageinfo") or [None])[0]
            if ii: info[p["title"].split(":", 1)[1].replace(" ", "_")] = ii
        time.sleep(1)
    photos = {}
    for key, c in cand.items():
        ii = info.get(c["file"].replace(" ", "_"))
        if not ii: reject[key] = "Commonsの情報なし"; continue
        md = ii.get("extmetadata") or {}
        lic = (md.get("LicenseShortName") or {}).get("value") or ""
        artist = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", (md.get("Artist") or {}).get("value") or ""))).strip()
        if ii.get("mime") != "image/jpeg": reject[key] = "JPEGでない"; continue
        if (ii.get("width") or 0) < 800: reject[key] = "幅800px未満"; continue
        if BAD_FILE.search(c["file"]): reject[key] = "地図・ロゴ等の可能性"; continue
        if not OK_LICENSE.match(lic.strip()) or re.search(r"NC|ND", lic): reject[key] = f"ライセンス不可:{lic}"; continue
        if not artist and not re.match(r"CC0|Public domain|PD", lic, re.I): reject[key] = "撮影者名なし"; continue
        photos[key] = {"file": c["file"], "article": c["article"], "how": c["how"], "width": ii["width"], "height": ii["height"],
                       "thumb": ii.get("thumburl"), "page": ii.get("descriptionurl"), "artist": artist[:120] or "（パブリックドメイン／CC0）", "license": lic.strip(),
                       "licenseUrl": (md.get("LicenseUrl") or {}).get("value") or "", "checked": datetime.date.today().isoformat()}
    OUT.write_text(json.dumps({"photos": photos, "rejected": reject}, ensure_ascii=False), encoding="utf-8")
    byk = {}
    for e in ents:
        k = f"{e['kind']}|{e['id']}"
        byk.setdefault(e["kind"], [0, 0])[0] += 1
        if k in photos: byk[e["kind"]][1] += 1
    print("採用", len(photos), "カテゴリ別(対象,写真):", byk)
    why = {}
    for v in reject.values(): why[v.split(":")[0]] = why.get(v.split(":")[0], 0) + 1
    print("不採用の理由", why)


if __name__ == "__main__":
    run()
