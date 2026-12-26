# ============================================================
# Multi-stage build for the API (apps/api)
# deps → build (prisma generate + nest build) → production runtime
# ============================================================

# ── Stage 1 — Install dependencies ──────────────────────────
FROM node:20-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

# Workspace root manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Package manifests so pnpm can resolve the workspace graph
COPY apps/api/package.json ./apps/api/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/tsconfig/package.json ./packages/tsconfig/
COPY packages/eslint-config/package.json ./packages/eslint-config/

RUN pnpm install --frozen-lockfile

# ── Stage 2 — Build ─────────────────────────────────────────
FROM node:20-alpine AS build
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app
COPY --from=deps /app ./
COPY . .
RUN cd apps/api && pnpm exec prisma generate --schema=src/prisma/schema.prisma
# The API imports the compiled shared-types
RUN pnpm --filter @dobby-pet/shared-types build && pnpm --filter @dobby-pet/api build

# ── Stage 3 — Production image ──────────────────────────────
FROM node:20-alpine AS production
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/tsconfig/package.json ./packages/tsconfig/
COPY packages/eslint-config/package.json ./packages/eslint-config/

RUN pnpm install --frozen-lockfile

# Prisma schema + migrations + seed; regenerate client
COPY --from=build /app/apps/api/src/prisma ./apps/api/src/prisma
RUN cd apps/api && pnpm exec prisma generate --schema=src/prisma/schema.prisma

# Built output + runtime shared packages
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/packages/shared-types ./packages/shared-types

ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node", "apps/api/dist/main.js"]
