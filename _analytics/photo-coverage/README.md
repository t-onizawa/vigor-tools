# 写真カバー率の定期記録

`_portal-kit/photo_report.py` が、道の駅・温泉・車中泊・祭りの「写真あり」の件数と割合を `results.csv` に追記する（毎週月曜、GitHub Actions）。
最新の表は `latest.md`。取得元（wikimedia-commons / open-data:団体名 / user）の内訳も記録する。
写真には必ず撮影者・ライセンス・出典リンクを表記する（取得元ごとの条件は `_portal-kit/commons_photos.py` ほか各取り込みスクリプトに記載）。
