# 定期更新タスク（2026-12-10 登録）

| タスク | 実行場所 | 頻度（日本時間） | 内容 | 1回の上限 |
|---|---|---|---|---|
| 道の駅の追加 | このMac（launchd `net.vigorlab.portal.michi`） | 毎日 12:30 | 詳細のない駅を北海道から順に調査し、原文照合できた駅を個別ページ化 | 20駅（2026-12-21: 12→20） |
| 日帰り温泉の追加 | このMac（launchd `net.vigorlab.portal.onsen`） | 毎日 21:30 | 掲載の少ない都道府県を順に回り、営業時間と料金を照合できた施設を追加 | 10施設（6→10） |
| 車中泊（RVパーク）の追加 | このMac（launchd `net.vigorlab.portal.shachuhaku`） | 毎日 9:30・14:30・17:30 | RVパーク公式（web.rv-park.jp）とくるま旅クラブの掲載施設を住所で名寄せして候補にし（約865施設）、東京・神奈川・埼玉・千葉など関東・近県から、両サイト掲載の施設を先に処理。両サイトは存在確認と個別ページURLの取得だけに使い、料金・受付時間などは施設の公式ページで原文照合できた分だけ掲載。公式ページで確認できない候補は保留して再調査しない（`state-shachuhaku.json`） | 1回12候補（8→12） |
| 市町村ページの再生成 | GitHub Actions `portals-build.yml` | 毎日 05:37 | build.js と sitemap.js を実行し、差分があれば公開 | — |

- 調査役の claude はWeb検索と閲覧だけ。書き込みは `worker.py` が原文照合のあとに行う
- 作業場所: `~/Library/Application Support/vigor-portal-worker/`（専用clone、ログ `michi.log` `onsen.log` `shachuhaku.log`、保留一覧 `state-*.json`）
- 停止: `launchctl bootout gui/$(id -u)/net.vigorlab.portal.michi`（onsenも同様）
- 保留した道の駅は再調査しない。やり直すときは `state-michi.json` から該当IDを消す

- 2026-12-15 修正: 温泉は、調査役が読み(kana)を返さず全件「読みを確認できない」で保留になっていた。読みはURL用なので一般的な読みを許可した
- 施設ページへのリンクは、住所（市区町村＋末尾の番地）が各サイトで1件だけ一致した場合のみ。検索結果やトップへのリンクは付けない

## 未登録（設計のみ）

営業時間の後追い（関東の188駅）、温泉の料金再確認、車中泊の休止確認、国交省一覧の差分、週次チェック

- 2026-12-21 修正: 12/15以降、ワーカーの `git add` が station・assets・祭りページを含まず、`git pull --rebase` が未コミット差分で失敗していた（追加が公開されず、毎回同じ施設を調べ直していた）。`git add -A` に変更。Actions側も station / assets/pins / assets/finder.js を追加。目標は温泉1回5件以上・車中泊3件以上・道の駅10件以上（上限はその余裕を見て引き上げ）
