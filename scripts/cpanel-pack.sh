#!/usr/bin/env bash
# Builds lidrah-cpanel.tar.gz for a manual upload. Run on Linux (or WSL), the same kind of
# system as the server:
#
#   npm ci
#   NEXT_PUBLIC_SITE_URL=https://yourdomain.com NEXT_PUBLIC_WHATSAPP=92300... ./scripts/cpanel-pack.sh
set -euo pipefail
cd "$(dirname "$0")/.."

case "$(uname -s)" in
  Linux*) ;;
  *) echo "WARNING: building on $(uname -s). Packages installed here may not work on the Linux server." ;;
esac

[ -d node_modules ] || { echo "Run npm ci first."; exit 1; }
export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-${CPANEL_SITE_URL:-}}"
[ -n "$NEXT_PUBLIC_SITE_URL" ] || { echo "Set NEXT_PUBLIC_SITE_URL (public address of the site)."; exit 1; }

rm -rf .next
npx prisma generate
# --webpack: the default bundler links packages by absolute path, which breaks once copied to the server
NODE_ENV=production npx next build --webpack

OUT=lidrah-cpanel.tar.gz
tar -czf "$OUT.partial" \
  --exclude=.git --exclude=.github --exclude=.claude \
  --exclude=.env --exclude='.env.local' --exclude='.env.*.local' \
  --exclude=./public/uploads --exclude=./.next/cache --exclude=./.next/dev --exclude=./deploy \
  --exclude='*.tar.gz' --exclude='*.partial' --exclude='*.pem' --exclude='id_rsa*' --exclude='id_ed25519*' \
  .
mv "$OUT.partial" "$OUT"
echo "Created $OUT ($(du -h "$OUT" | cut -f1)). Upload it, extract into /home/USER/APP and create .env there."
