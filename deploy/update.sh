#!/usr/bin/env bash
# به‌روزرسانی سرور از GitHub:  sudo bash /opt/nezarat/deploy/update.sh
# کد را pull می‌کند، سپس deploy.sh (پشتیبان‌گیری، build، migration + همگام‌سازی نقش‌ها، ری‌استارت، health check) را اجرا می‌کند.
set -euo pipefail
APP_DIR="${APP_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
BRANCH="${BRANCH:-main}"
RUN_AS="${RUN_AS:-nezarat}"
cd "$APP_DIR"
echo "==> git pull ($BRANCH)"
sudo -u "$RUN_AS" git fetch --prune origin
sudo -u "$RUN_AS" git checkout "$BRANCH"
sudo -u "$RUN_AS" git reset --hard "origin/$BRANCH"
exec bash "$APP_DIR/deploy/deploy.sh"
