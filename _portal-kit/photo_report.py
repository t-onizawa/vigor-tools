#!/usr/bin/env python3
# 写真カバー率の定期記録。カテゴリ別に、写真のある件数と割合、写真の取得元別の件数を results.csv に追記し、latest.md を更新する。
# 取得元は photo.source で区別する（未設定は wikimedia-commons。自治体オープンデータは open-data:<団体名>、投稿は user）。
import csv, datetime, json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_analytics/photo-coverage"; OUT.mkdir(parents=True, exist_ok=True)
today = datetime.date.today().isoformat()
rows = []
def add(cat, total, detail_total, photos, detail_photos):
    by = {}
    for p in photos: by[p.get("source", "wikimedia-commons")] = by.get(p.get("source", "wikimedia-commons"), 0) + 1
    rows.append({"date": today, "category": cat, "total": total, "with_photo": len(photos), "rate": round(100 * len(photos) / total, 1) if total else 0,
                 "detail_pages": detail_total, "detail_pages_with_photo": detail_photos, "by_source": ";".join(f"{k}={v}" for k, v in sorted(by.items()))})
for kind, label in (("michi-no-eki", "道の駅"), ("onsen", "温泉"), ("shachuhaku", "車中泊")):
    items = json.loads((ROOT / kind / "data/items.json").read_text(encoding="utf-8"))["items"]
    ph = [i["photo"] for i in items if i.get("photo")]
    det = [i for i in items if kind != "michi-no-eki" or i.get("address")]
    add(label, len(items), len(det), ph, sum(1 for i in det if i.get("photo")))
fest = []; n = 0
for f in sorted((ROOT / "matsuri/festivals").glob("*/data.js")):
    n += 1; s = f.read_text(encoding="utf-8")
    m = re.search(r'"?commonsPhoto"?\s*:\s*(\{[^\n]*\}),?\n', s)
    if m:
        try: fest.append(json.loads(m.group(1)))
        except Exception: fest.append({})
add("祭り", n, n, fest, len(fest))
csv_path = OUT / "results.csv"; new = not csv_path.exists()
with csv_path.open("a", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0])); 
    if new: w.writeheader()
    w.writerows(rows)
tot = sum(r["total"] for r in rows); wp = sum(r["with_photo"] for r in rows)
md = [f"# 写真カバー率（{today}）", "", "| カテゴリ | 件数 | 写真あり | 割合 | 詳細ページ | うち写真あり | 取得元 |", "|---|---|---|---|---|---|---|"]
md += [f"| {r['category']} | {r['total']} | {r['with_photo']} | {r['rate']}% | {r['detail_pages']} | {r['detail_pages_with_photo']} | {r['by_source'] or '-'} |" for r in rows]
md += ["", f"全体: {wp} / {tot}（{round(100 * wp / tot, 1) if tot else 0}%）", "", "履歴は results.csv。取得元は photo.source（wikimedia-commons / open-data:団体名 / user）。"]
(OUT / "latest.md").write_text("\n".join(md) + "\n", encoding="utf-8")
print("\n".join(md))
