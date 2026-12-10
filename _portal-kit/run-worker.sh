#!/bin/bash
# launchdから呼ぶ。専用のcloneを最新mainにそろえてから実行する（作業中のリポジトリには触らない）
set -euo pipefail
NODE_BIN="$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | sort -V | tail -1)"
export PATH="${NODE_BIN:+$NODE_BIN:}/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
BASE="$HOME/Library/Application Support/vigor-portal-worker"
REPO="$BASE/repo"
notify() { osascript -e "display notification \"$1\" with title \"VIGOR portal\"" >/dev/null 2>&1 || true; }
trap 'notify "$KIND の定期追加が失敗しました（ログを確認）"' ERR
KIND="$1"
# 調査に時間と使用量を使う前に、必要なコマンドがそろっていることを確かめる
command -v node claude git python3 >/dev/null || { notify "$KIND: 必要なコマンドが見つかりません"; exit 1; }
LOCK="$BASE/lock"
mkdir "$LOCK" 2>/dev/null || { echo "別の実行中のためスキップ"; exit 0; }
trap 'rmdir "$LOCK"' EXIT
git -C "$REPO" fetch -q origin main
git -C "$REPO" checkout -q -f -B main origin/main
git -C "$REPO" clean -qfd
python3 "$REPO/_portal-kit/worker.py" "$@"
