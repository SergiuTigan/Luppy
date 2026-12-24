#!/usr/bin/env bash
set -euo pipefail

# ──────────────────────────────────────────────────────────────
# API deployment script (TEST / staging). Mirrors deploy.sh but
# targets the isolated test stack. Generic template — set per project.
#
# Usage:
#   ./deploy-test.sh           deploy
#   ./deploy-test.sh --seed    deploy + idempotent bootstrap seed
# ──────────────────────────────────────────────────────────────

RUN_SEED=false
[ "${1:-}" = "--seed" ] && RUN_SEED=true

SERVER="${DEPLOY_SERVER:-CHANGE_ME}"
SERVER_USER="${DEPLOY_USER:-root}"
REMOTE_DIR="${DEPLOY_REMOTE_DIR_TEST:-/opt/dobby-pet-test}"
COMPOSE_FILE="docker/docker-compose.test.yml"
ENV_FILE="docker/.env.test"
JWT_VOLUME="dobby-pet-test-jwt-keys"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "═══ API deploy (TEST) → ${SERVER} (${REMOTE_DIR}) ═══"

echo "[1/4] Syncing project..."
rsync -avz \
  --exclude='node_modules' --exclude='.git' --exclude='.github' \
  --exclude='.husky' --exclude='dist' --exclude='.turbo' \
  --exclude='.next' --exclude='coverage' --exclude='.DS_Store' \
  --exclude='apps/api/keys' --exclude='apps/api/.env' \
  --exclude='apps/ios' --exclude='apps/android' \
  -e ssh "${PROJECT_DIR}/" "${SERVER_USER}@${SERVER}:${REMOTE_DIR}/"

echo "[2/4] Ensuring JWT keys..."
ssh "${SERVER_USER}@${SERVER}" JWT_VOLUME="$JWT_VOLUME" bash -s <<'REMOTE_JWT'
set -euo pipefail
if docker volume inspect "$JWT_VOLUME" >/dev/null 2>&1; then
  EXISTS=$(docker run --rm -v "$JWT_VOLUME":/keys alpine sh -c 'test -f /keys/jwt-private.pem && echo yes || echo no')
  [ "$EXISTS" = "yes" ] && { echo "   keys present, skipping."; exit 0; }
fi
TMP="/tmp/dobby-pet-test-jwt-keys"; mkdir -p "$TMP"
openssl genrsa -out "$TMP/jwt-private.pem" 2048
openssl rsa -in "$TMP/jwt-private.pem" -pubout -out "$TMP/jwt-public.pem"
docker volume create "$JWT_VOLUME" >/dev/null 2>&1 || true
docker run --rm -v "$JWT_VOLUME":/keys -v "$TMP":/src alpine \
  sh -c 'cp /src/jwt-private.pem /src/jwt-public.pem /keys/ && chown 1000:1000 /keys/*.pem'
rm -rf "$TMP"; echo "   keys generated."
REMOTE_JWT

echo "[3/4] Building + starting containers..."
ssh "${SERVER_USER}@${SERVER}" "cd ${REMOTE_DIR} && docker compose -f ${COMPOSE_FILE} --env-file ${ENV_FILE} up -d --build"

echo "[4/4] Applying schema..."
ssh "${SERVER_USER}@${SERVER}" "cd ${REMOTE_DIR} && docker compose -f ${COMPOSE_FILE} --env-file ${ENV_FILE} exec -T api pnpm exec prisma db push --schema=apps/api/src/prisma/schema.prisma --skip-generate"
if [ "$RUN_SEED" = true ]; then
  echo "   Running bootstrap seed..."
  ssh "${SERVER_USER}@${SERVER}" "cd ${REMOTE_DIR} && docker compose -f ${COMPOSE_FILE} --env-file ${ENV_FILE} exec -T api pnpm --filter @dobby-pet/api prisma:seed"
fi

echo "✓ Test deploy complete."
