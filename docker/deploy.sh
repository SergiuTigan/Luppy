#!/usr/bin/env bash
set -euo pipefail

# ──────────────────────────────────────────────────────────────
# API deployment script (PRODUCTION).
# Generic template — set SERVER / REMOTE_DIR / DOMAIN per project.
#
# Usage:
#   ./deploy.sh           regular deploy (no seed)
#   ./deploy.sh --seed    deploy + idempotent bootstrap seed
#                         (roles, admin from SEED_ADMIN_*, org row)
# ──────────────────────────────────────────────────────────────

RUN_SEED=false
[ "${1:-}" = "--seed" ] && RUN_SEED=true

SERVER="${DEPLOY_SERVER:-CHANGE_ME}"          # e.g. 1.2.3.4
SERVER_USER="${DEPLOY_USER:-root}"
REMOTE_DIR="${DEPLOY_REMOTE_DIR:-/opt/app}"
COMPOSE_FILE="docker/docker-compose.prod.yml"
ENV_FILE="docker/.env.production"
JWT_VOLUME="dobby-pet-prod-jwt-keys"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

echo "═══ API deploy → ${SERVER} (${REMOTE_DIR}) ═══"

# Step 1 — sync repo
echo "[1/4] Syncing project..."
rsync -avz \
  --exclude='node_modules' --exclude='.git' --exclude='.github' \
  --exclude='.husky' --exclude='dist' --exclude='.turbo' \
  --exclude='.next' --exclude='coverage' --exclude='.DS_Store' \
  --exclude='apps/api/keys' --exclude='apps/api/.env' \
  --exclude='apps/ios' --exclude='apps/android' \
  -e ssh "${PROJECT_DIR}/" "${SERVER_USER}@${SERVER}:${REMOTE_DIR}/"

# Step 2 — ensure RS256 JWT keys exist in the external docker volume
echo "[2/4] Ensuring JWT keys..."
ssh "${SERVER_USER}@${SERVER}" JWT_VOLUME="$JWT_VOLUME" bash -s <<'REMOTE_JWT'
set -euo pipefail
if docker volume inspect "$JWT_VOLUME" >/dev/null 2>&1; then
  EXISTS=$(docker run --rm -v "$JWT_VOLUME":/keys alpine sh -c 'test -f /keys/jwt-private.pem && echo yes || echo no')
  [ "$EXISTS" = "yes" ] && { echo "   keys present, skipping."; exit 0; }
fi
TMP="/tmp/app-jwt-keys"; mkdir -p "$TMP"
openssl genrsa -out "$TMP/jwt-private.pem" 2048
openssl rsa -in "$TMP/jwt-private.pem" -pubout -out "$TMP/jwt-public.pem"
docker volume create "$JWT_VOLUME" >/dev/null 2>&1 || true
docker run --rm -v "$JWT_VOLUME":/keys -v "$TMP":/src alpine \
  sh -c 'cp /src/jwt-private.pem /src/jwt-public.pem /keys/ && chown 1000:1000 /keys/*.pem'
rm -rf "$TMP"; echo "   keys generated."
REMOTE_JWT

# Step 3 — build + start
echo "[3/4] Building + starting containers..."
ssh "${SERVER_USER}@${SERVER}" "cd ${REMOTE_DIR} && docker compose -f ${COMPOSE_FILE} --env-file ${ENV_FILE} up -d --build"

# Step 4 — schema push (+ optional seed)
echo "[4/4] Applying schema..."
ssh "${SERVER_USER}@${SERVER}" "cd ${REMOTE_DIR} && docker compose -f ${COMPOSE_FILE} --env-file ${ENV_FILE} exec -T api pnpm exec prisma db push --schema=apps/api/src/prisma/schema.prisma --skip-generate"
if [ "$RUN_SEED" = true ]; then
  echo "   Running bootstrap seed..."
  ssh "${SERVER_USER}@${SERVER}" "cd ${REMOTE_DIR} && docker compose -f ${COMPOSE_FILE} --env-file ${ENV_FILE} exec -T api pnpm --filter @dobby-pet/api prisma:seed"
fi

echo "✓ Deploy complete."
