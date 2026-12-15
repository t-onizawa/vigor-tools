#!/usr/bin/env python3
# commons_photos.py の結果（採用分のみ）を、施設データ（photo）と祭りデータ（constantInfo.commonsPhoto）に反映する。
# 使い方: commons_apply.py [--apply]   写真が無くなったもの（記事の削除等）は次回の実行で外す
import json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
res = json.load(open("/Volumes/Storage/geo-work/photos.json"))
photos = res["photos"]; apply = "--apply" in sys.argv
# 道の駅は、Wikipedia記事の代表画像が「その道の駅を写したもの」である確認を追加する（あいまいなものは使わない）:
# Commonsのカテゴリに道の駅/Roadside station があるか、ファイル名に michinoeki / roadside / 道の駅 / 施設のローマ字があること
cats = json.load(open("/Volumes/Storage/geo-work/photo-cats.json")) if pathlib.Path("/Volumes/Storage/geo-work/photo-cats.json").exists() else {}
_michi = {i["id"]: i for i in json.loads((ROOT / "michi-no-eki/data/items.json").read_text(encoding="utf-8"))["items"]}
def _norm(x): return re.sub(r"[^a-z0-9]", "", x.lower())
def michi_ok(key, p):
    it = _michi.get(key.split("|")[1]); f = p["file"]; fn = _norm(f.rsplit(".", 1)[0])
    by_cat = any(re.search(r"michi.?no.?eki|roadside station|道の駅", c, re.I) for c in cats.get(f.replace(" ", "_"), []))
    slug = _norm((it or {}).get("slug") or "")
    by_name = bool(re.search(r"michinoeki|roadside|road-?station", f, re.I)) or "道の駅" in f or (len(slug) >= 4 and slug in fn)
    return by_cat or by_name
dropped = [k for k, p in photos.items() if k.startswith("michi-no-eki|") and not michi_ok(k, p)]
for k in dropped: photos.pop(k)
print("道の駅で対応を確認できず除外:", len(dropped))
keep = ("file", "page", "artist", "license", "licenseUrl", "thumb", "width", "height", "article", "checked")
stat = {}
def rec(p): return {k: p[k] for k in keep if k in p}
for kind in ("michi-no-eki", "onsen", "shachuhaku"):
    f = ROOT / kind / "data/items.json"; d = json.loads(f.read_text(encoding="utf-8")); n = 0
    for it in d["items"]:
        p = photos.get(f"{kind}|{it['id']}")
        if p: it["photo"] = rec(p); n += 1
        else: it.pop("photo", None)
    stat[kind] = (len(d["items"]), n)
    if apply:
        dump = lambda v: json.dumps(v, ensure_ascii=False)
        rows = ",\n".join(dump(i) for i in d["items"])
        f.write_text(f'{{\n"meta": {dump(d["meta"])},\n"items": [\n{rows}\n]\n}}\n', encoding="utf-8")
n = tot = 0
for f in sorted((ROOT / "matsuri/festivals").glob("*/data.js")):
    tot += 1; s = f.read_text(encoding="utf-8"); p = photos.get(f"festival|{f.parent.name}")
    s2 = re.sub(r'\n[ \t]*"?commonsPhoto"?\s*:\s*\{[^\n]*\},?(?=\n)', "", s)
    if p:
        m = re.search(r'("?)constantInfo\1\s*:\s*\{', s2)
        if not m: continue
        q = m.group(1); body = json.dumps(rec(p), ensure_ascii=False)
        s2 = s2[:m.end()] + f'\n    {q}commonsPhoto{q}: {body},' + s2[m.end():]; n += 1
    if apply and s2 != s: f.write_text(s2, encoding="utf-8")
stat["festival"] = (tot, n)
print(json.dumps(stat, ensure_ascii=False))
