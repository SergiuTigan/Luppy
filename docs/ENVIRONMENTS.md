# Environments

One live stack on the Netcup server. The API and web share one address, so there is
one DNS record and one certificate.

| Layer           | Production                                                                        |
| --------------- | --------------------------------------------------------------------------------- |
| Web             | https://dobbypet.tigan.dev → `127.0.0.1:3051`                                     |
| API             | https://dobbypet.tigan.dev/api/v1 (`/socket.io` too) → `127.0.0.1:3050`           |
| Server folder   | `/opt/dobby-pet`, compose project `dobby-pet-prod`                                |
| Postgres, Redis | not published, compose network only                                               |
| nginx           | `/etc/nginx/sites-available/dobbypet.tigan.dev`, started from `docker/nginx.conf` |
| DNS             | Cloudflare, `dobbypet` A and AAAA, DNS only                                       |
| iOS             | scheme `App`, `dev.tigan.dobbypet`                                                |
| Android         | flavor `prod`, `com.tigan.dobbypet`                                               |

`docker-compose.test.yml` and `deploy-test.sh` are unused template files. Before
starting a test stack, take over the loopback ports and `migrate deploy` from the
production files: they publish ports to the internet and use `db push`.

## Deploy

```bash
./docker/deploy.sh          # from the repo root, on the Mac
./docker/deploy.sh --seed   # also syncs roles and permissions (run it when seed.ts changes)
```

It ships the last commit (never uncommitted files), creates the JWT keys if missing,
builds, runs `prisma migrate deploy`, restarts and checks both apps. There are no
GitHub Actions; the `pre-push` hook runs lint, tests and build.

## Secrets

Only on the server, in `/opt/dobby-pet/docker/.env.production` (see
`.env.production.example`). The deploy never overwrites it. Changing `FRONTEND_URL`
needs a new deploy, because it is baked into the web build.

Password reset emails need `SMTP_HOST` and `SMTP_FROM`. While they are blank, nobody
can recover a password.

The production seed never creates the demo accounts: their password is in this repo.

## Backups

`docker/backup.sh` dumps the database every night at 03:50 (server time) to
`/srv/backups/dobby-pet` on the same server and keeps 14 days. Log:
`/var/log/dobby-pet-backup.log`. The schedule is in `/etc/cron.d/dobby-pet-backup`:

```
50 3 * * * root /opt/dobby-pet/docker/backup.sh >> /var/log/dobby-pet-backup.log 2>&1
```

Check that the newest copy restores (uses a throwaway container, not the live database):
`ssh root@159.195.248.20 /opt/dobby-pet/docker/backup.sh --test-restore`

Not covered: losing the whole server, uploaded files (MinIO), the JWT keys and
`.env.production`.

## Client env selection

- **web:** `NEXT_PUBLIC_API_URL`, set from `FRONTEND_URL` at build time.
- **iOS:** `API_TEST` active-compilation condition switches `AppConfig.baseURL`.
- **android:** `env` product flavor sets `BuildConfig` base URL.

## Observability

Sentry + PostHog on every layer, all **optional**. Empty DSN/key = complete no-op;
builds never require network for it.
