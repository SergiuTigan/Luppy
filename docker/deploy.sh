#!/usr/bin/env bash
set -euo pipefail

# ──────────────────────────────────────────────────────────────
# Deploys API + web to the Netcup server, from this Mac.
# Ships the last commit (HEAD), never uncommitted files.
#
# Usage:
#   ./docker/deploy.sh           regular deploy
#   ./docker/deploy.sh --seed    also run the idempotent bootstrap seed
#                                (roles, admin from SEED_ADMIN_*, org row;
#                                never the demo accounts)
# Secrets live only on the server, in $REMOTE_DIR/docker/.env.production.
# ──────────────────────────────────────────────────────────────

HOST="${DEPLOY_USER:-root}@${DEPLOY_SERVER:-159.195.248.20}"
REMOTE_DIR="${DEPLOY_REMOTE_DIR:-/opt/dobby-pet}"
SITE="https://dobbypet.tigan.dev"
JWT_VOLUME="dobby-pet-prod-jwt-keys"
COMPOSE="docker compose -f docker/docker-compose.prod.yml --env-file docker/.env.production"

cd "$(dirname "$0")/.."
COMMIT="$(git rev-parse --short HEAD)"
SNAPSHOT="$(mktemp -d)"
trap 'rm -rf "$SNAPSHOT"' EXIT
git archive HEAD | tar -x -C "$SNAPSHOT"

echo "[1/4] Syncing ${COMMIT} to ${HOST}:${REMOTE_DIR}..."
ssh "$HOST" "test -f ${REMOTE_DIR}/docker/.env.production" || {
  echo "✖ ${REMOTE_DIR}/docker/.env.production is missing on the server (see docs/ENVIRONMENTS.md)." >&2
  exit 1
}
rsync -az --delete \
  --exclude='docker/.env.production' --exclude='apps/ios' --exclude='apps/android' \
  "$SNAPSHOT/" "${HOST}:${REMOTE_DIR}/"

echo "[2/4] Ensuring JWT keys..."
ssh "$HOST" JWT_VOLUME="$JWT_VOLUME" bash -s <<'REMOTE'
set -euo pipefail
docker volume create "$JWT_VOLUME" >/dev/null
docker run --rm -v "$JWT_VOLUME":/keys alpine test -f /keys/jwt-private.pem && exit 0
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
openssl genrsa -out "$TMP/jwt-private.pem" 2048 2>/dev/null
openssl rsa -in "$TMP/jwt-private.pem" -pubout -out "$TMP/jwt-public.pem" 2>/dev/null
docker run --rm -v "$JWT_VOLUME":/keys -v "$TMP":/src:ro alpine \
  sh -c 'cp /src/*.pem /keys/ && chown 1000:1000 /keys/*.pem && chmod 600 /keys/jwt-private.pem'
REMOTE

echo "[3/4] Building, migrating and starting..."
ssh "$HOST" "cd ${REMOTE_DIR} && ${COMPOSE} build --quiet && ${COMPOSE} run --rm -T api apps/api/node_modules/.bin/prisma migrate deploy --schema=apps/api/src/prisma/schema.prisma && ${COMPOSE} up -d --remove-orphans"
if [ "${1:-}" = "--seed" ]; then
  ssh "$HOST" "cd ${REMOTE_DIR} && ${COMPOSE} run --rm -T api node apps/api/dist/prisma/seed.js"
fi

echo "[4/4] Checking..."
for _ in $(seq 30); do
  if ssh "$HOST" "curl -fsS http://127.0.0.1:3050/health/ready && curl -fsS -o /dev/null http://127.0.0.1:3051/login" >/dev/null 2>&1; then
    echo "✓ ${COMMIT} is running: ${SITE}"
    exit 0
  fi
  sleep 2
done
echo "✖ Not healthy after a minute. Logs: ssh ${HOST} 'cd ${REMOTE_DIR} && ${COMPOSE} logs --tail 50'" >&2
exit 1
