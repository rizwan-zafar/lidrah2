#!/usr/bin/env bash
# Runs on the cPanel server after files are in place. It does NOT install or build:
# node_modules and .next arrive ready-made from CI.
#
#   cpanel-build.sh /home/USER/APP /home/USER/nodevenv/APP/24/bin/activate
set -euo pipefail

APP_PATH="${1:?Usage: cpanel-build.sh <app path> <nodevenv activate or bin dir>}"
NODEVENV="${2:-}"

case "$APP_PATH" in
  /home/*/*) ;;
  *) echo "App path must look like /home/USER/APP (got $APP_PATH)"; exit 1 ;;
esac
cd "$APP_PATH"

# Use the real Node binary; CloudLinux's wrapper in the activate script can misbehave over SSH
NODE_BIN=""
if [ -n "$NODEVENV" ]; then
  BIN_DIR="$NODEVENV"
  [ -f "$NODEVENV" ] && BIN_DIR="$(dirname "$NODEVENV")"
  VERSION="$(basename "$(dirname "$BIN_DIR")")"
  for candidate in "/opt/alt/alt-nodejs${VERSION}/root/usr/bin/node" "$BIN_DIR/node"; do
    if [ -x "$candidate" ]; then NODE_BIN="$candidate"; break; fi
  done
fi
NODE_BIN="${NODE_BIN:-$(command -v node || true)}"
[ -n "$NODE_BIN" ] || { echo "Node.js not found. Check the nodevenv path."; exit 1; }
echo "Node: $("$NODE_BIN" --version) ($NODE_BIN)"

for required in server.js .next/BUILD_ID node_modules/next node_modules/.prisma/client .env; do
  [ -e "$required" ] || { echo "Missing $APP_PATH/$required"; exit 1; }
done

chmod 600 .env
mkdir -p public/uploads tmp

# Quick check that the app can reach the database with the settings in .env
"$NODE_BIN" -e '
require("@next/env").loadEnvConfig(process.cwd(), false);
const { PrismaClient } = require("@prisma/client");
const { createAdapter } = require("./lib/db-adapter.cjs");
const prisma = new PrismaClient({ adapter: createAdapter() });
prisma.product.count()
  .then((n) => console.log("Database OK, products: " + n))
  .catch((e) => { console.log("WARNING: database check failed: " + e.message.split("\n").pop()); })
  .finally(() => prisma.$disconnect().then(() => process.exit(0)));
'

touch tmp/restart.txt
if command -v cloudlinux-selector >/dev/null 2>&1; then
  RELATIVE="${APP_PATH#"$HOME"/}"
  cloudlinux-selector restart --json --interpreter nodejs --app-root "$RELATIVE" || echo "Restart it from cPanel > Setup Node.js App."
fi
echo "Done."
