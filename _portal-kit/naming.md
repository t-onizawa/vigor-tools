# ポータルの名称（Founder決定 2026-12-15）

英語名＋日本語の軽い説明で統一する。表示は「VIGOR MICHINOEKI｜道の駅」の形。URLは変えない。
titleタグは検索のため日本語キーワードを残し、末尾のサイト名だけ「VIGOR ◯◯」にする（例：全国の道の駅一覧｜VIGOR MICHINOEKI）。

| 英語名 | 日本語 | URL | 状態 |
|---|---|---|---|
| VIGOR MATSURI | 祭り | /matsuri/ | 公開中 |
| VIGOR ONSEN | 温泉 | /onsen/ | 公開中 |
| VIGOR MICHINOEKI | 道の駅 | /michi-no-eki/ | 公開中 |
| VIGOR STATION | 駅 | /station/ | 準備中（関東パイロット） |
| VIGOR GOURMET | グルメ | （未定） | **未実装。実装時にこの名前を使う** |
| VIGOR RV | 車中泊 | /shachuhaku/ | 公開中 |
| VIGOR TOWN | 市町村 | /municipality/ | 公開中 |

- VIGOR TOOLS（小さな実用ツール）は別枠のため、この一覧には含めない
- 実装の置き場: ポータルは `_portal-kit/build.js` の `BRANDS`、MATSURIは `matsuri/shared/site-nav.js` と各ハブ生成スクリプトのtitle、ルートは `index.html` のカード
- 新しいポータルを足すときは、`BRANDS`・`PORTALS`・ルートのカード・`sitemap.js`・この表の5か所をそろえる
