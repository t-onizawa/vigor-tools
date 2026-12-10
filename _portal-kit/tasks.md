# 定期更新タスク（2026-12-10 登録）

| タスク | 実行場所 | 頻度（日本時間） | 内容 | 1回の上限 |
|---|---|---|---|---|
| 道の駅の追加 | このMac（launchd `net.vigorlab.portal.michi`） | 毎日 12:30 | 詳細のない駅を北海道から順に調査し、原文照合できた駅を個別ページ化 | 12駅 |
| 日帰り温泉の追加 | このMac（launchd `net.vigorlab.portal.onsen`） | 毎日 21:30 | 掲載の少ない都道府県を順に回り、営業時間と料金を照合できた施設を追加 | 6施設 |
| 市町村ページの再生成 | GitHub Actions `portals-build.yml` | 毎日 05:37 | build.js と sitemap.js を実行し、差分があれば公開 | — |

- 調査役の claude はWeb検索と閲覧だけ。書き込みは `worker.py` が原文照合のあとに行う
- 作業場所: `~/Library/Application Support/vigor-portal-worker/`（専用clone、ログ `michi.log` `onsen.log`、保留一覧 `state-*.json`）
- 停止: `launchctl bootout gui/$(id -u)/net.vigorlab.portal.michi`（onsenも同様）
- 保留した道の駅は再調査しない。やり直すときは `state-michi.json` から該当IDを消す

## 未登録（設計のみ）

営業時間の後追い（関東の188駅）、温泉の料金再確認、車中泊の追加と休止確認、国交省一覧の差分、週次チェック
