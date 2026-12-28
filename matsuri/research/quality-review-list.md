# 要確認リスト（日次品質改善タスク）

人の判断が要る項目の隔離先。運用ルールは`task-weekly-quality-improvement.md`
の「要確認リスト」を参照。

- 日次タスクは`open`で1行追記する。既存行は書き換えない
- `resolved`への変更はPM・Founderが行う

| 追記日 | slug | 項目 | 気づいた内容（1〜2行） | 根拠URL | 状態 |
| --- | --- | --- | --- | --- | --- |
| 2026-11-15 | tochigi-aki-matsuri | 一部行事・交通中止 | 栃木市公式は11月15日の例幣使街道巡行・山車曳き体験とシャトルバスを中止と告知。祭り全体の中止とは限らないため本タスクでは開催情報を変更せず、人の確認に回す | https://www.city.tochigi.lg.jp/site/tourism/26060.html | open |
| 2026-11-10 | kanda-matsuri | dates / off_year_has_dates | `check-data-integrity.js`が`off_year_has_dates`（eventStatus=off_year なのに dates=2026-05-15 が入っている。小規模な例大祭の可能性）をheuristicで検出。次回本祭は2027年で、2027年の候補日として2027-05-08 / 05-09 / 05-15 / 05-16 の4つが挙がっているが、どれが正しいか未確定（Founder提供の情報。リポジトリ内に出典なし・未検証）。2027年の`yearlyInfo`は未追加。日程・年度の変更はFounder承認事項のため、日次タスクでは変更しない | https://www.kandamyoujin.or.jp/event/detail/?id=69 , https://kandamatsuri.com/ | open |
| 2026-12-10 | kaku-no-ichi | 動画の公開年表示 | 公開年2024年の大名行列動画を仮設定すると「過去開催時の様子（2024年）」と表示され、公開年と開催年が異なる場合に開催年を誤認する恐れがある。動画は未公開・採用保留 | https://www.youtube.com/watch?v=jB4OZkpTD04 | open |
| 2026-12-28 | kyotamba-katsuragi-hikiyama / kyotamba-takeno-hikiyama | 同一祭礼の重複疑い | 両ページとも同じ保存委員会の情報を出典とし、京丹波町の六基の曳山が葛城神社へ集結する秋の大祭を扱う。重複の可能性が高く、統合・ページ範囲の判断を要する | https://hikiyamahozonkai.com/ , https://katsuragijinja.or.jp/contents/attached?fn=taisai | open |
