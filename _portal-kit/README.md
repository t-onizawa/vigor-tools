# 地域ポータル（日帰り温泉・道の駅・車中泊・市町村）

- 唯一の正: `{portal}/data/items.json`。HTML・llms.txt・data/v1 は生成物
- 生成: `node _portal-kit/build.js`
- 初回取り込み: `import_seed.py`（再実行すると items.json を上書きする。公開後の追記には使わない）
- 値が未確認なら null。推測で埋めない。営業時間・料金は公式ページの原文で確認する
- 状態: 2026-12-10 時点で未公開（ブランチ portals-foundation）
