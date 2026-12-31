#!/usr/bin/env bash
# Wdrożenie statycznego buildu na VPS (uruchamiać poza sandboxem sieciowym, z dostępem SSH).
# Użycie: ./scripts/deploy-vps.sh [host] [katalog_docelowy] [base]
# Domyślnie: host=vps (alias SSH), cel=~/old-world/dist (alias w nginx: docs/nginx-vps.md), base=/old-world/
set -euo pipefail
cd "$(dirname "$0")/.."
HOST="${1:-vps}"
DEST="${2:-old-world/dist}"
BASE="${3:-/old-world/}"
ASTRO_BASE="$BASE" npm run build
ssh "$HOST" "mkdir -p '$DEST'"
rsync -az --delete dist/ "$HOST:$DEST/"
echo "Wdrożono na $HOST:$DEST (base: $BASE)"
