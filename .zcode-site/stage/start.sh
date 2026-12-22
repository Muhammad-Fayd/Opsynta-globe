#!/usr/bin/env bash
# ZCode Sites start.sh for the OPSYNTA Global Globe (static SPA + /api/fetch-url proxy).
# Runs in the foreground on 0.0.0.0:3000 (the runtime ignores the shebang and runs `bash start.sh`).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

# Build output holding index.html, relative to this file.
SITE_DIR=dist
# Single-page app: unknown paths fall back to index.html.
export SPA_FALLBACK=1

export PORT="${PORT:-3000}"
exec node static-server.mjs "$SITE_DIR"
