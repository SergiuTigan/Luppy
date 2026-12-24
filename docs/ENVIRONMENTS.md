# Environments

Two **fully isolated** stacks on one server (distinct project names, containers,
volumes, networks, host ports). Replace placeholders per project.

| Layer             | Prod                      | Test                              |
| ----------------- | ------------------------- | --------------------------------- |
| API               | api.example.com           | api-test.example.com              |
| Web               | app.example.com           | dobby-pet-test.example.com        |
| Compose project   | `dobby-pet-prod`          | `dobby-pet-test`                  |
| Postgres (host)   | 5434                      | 5435                              |
| Redis (host)      | 6380                      | 6381                              |
| MinIO (host)      | 9002/9003                 | 9004/9005                         |
| API (host)        | 3001 → 3000               | 3002 → 3000                       |
| iOS scheme/bundle | App / dev.tigan.dobbypet  | Testapp / dev.tigan.dobbypet.test |
| Android flavor    | prod / com.tigan.dobbypet | test / com.tigan.dobbypet.test    |

## Branch → environment

- `dev` → auto-deploys to **test** (`deploy-test.sh`).
- `main` → auto-deploys to **prod** (`deploy.sh`).
- `pre-push` hook blocks direct pushes to `main`; open a PR `dev → main`.
- **Until production:** keep `main` and `dev` code-identical (only the DB differs).

## Deploy

```bash
# from the repo root, with DEPLOY_SERVER set
bash docker/deploy.sh           # prod
bash docker/deploy.sh --seed    # prod + idempotent bootstrap seed
bash docker/deploy-test.sh      # test
```

Each deploy: rsync repo → ensure RS256 JWT keys in an external docker volume →
`compose up -d --build` → `prisma db push` → optional seed. TLS via Nginx + Certbot
in front (not included — configure on the server).

## Secrets

- `docker/.env.production` and `docker/.env.test` (git-ignored) — copy from the
  `.example` files. Hold Postgres/MinIO creds, SMTP, observability keys, `SEED_*`.
- GitHub Actions secrets for `deploy.yml`: `DEPLOY_SSH_KEY`, `DEPLOY_SERVER`,
  `ENV_PRODUCTION`, `ENV_TEST` (full env-file contents).

## Client env selection

- **web:** `NEXT_PUBLIC_API_URL` per Vercel/host target.
- **iOS:** `API_TEST` active-compilation condition switches `AppConfig.baseURL`.
- **android:** `env` product flavor sets `BuildConfig` base URL.

## Observability

Sentry + PostHog on every layer, all **optional**. Empty DSN/key = complete no-op;
builds never require network for it.
