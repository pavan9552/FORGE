#!/bin/sh
set -e
# Refuse to start without login configured (the app would stay locked anyway).
if [ -z "$FORGE_PASSWORD_HASH" ] || [ -z "$FORGE_SESSION_SECRET" ]; then
  echo "[forge] FORGE_PASSWORD_HASH and FORGE_SESSION_SECRET must be set (run: node scripts/hash-password.mjs)." >&2
  exit 1
fi
mkdir -p "${FORGE_DATA_DIR:-/data}/uploads/photos"
# Apply pending migrations (never destructive; never resets data).
node node_modules/prisma/build/index.js migrate deploy
exec node server.js
