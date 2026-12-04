# apparaatti

Kielikeskuksen apparaatti recommendation system :rocket:

## terminologia

courseUnitRealisation = cur
course unit = cu

## Development environment

Needs Docker Compose v2 and Node 24 (the server runs with `--experimental-strip-types`).

```
npm install
npm start
```

`npm start` is `docker compose up`: app (Vite 3910, API 3911), Postgres (3912, `postgres`/`postgres`), Redis, and a unit test run that exits. Source is bind-mounted, so nodemon and Vite reload on edit. Migrations run on every server start.

No `.env` is needed — `compose.yaml` and `src/server/util/config.ts` cover development. In dev there is no OIDC login either: every request gets a mock admin user from `src/server/middleware/mock_user.ts`.

A fresh database is empty. To load real data put a `.sql.gz` in `backups/` and run `sh scripts/populate_from_backup.sh`, or fetch one from S3 with `sh scripts/get_prod_db.sh` (needs `s3cmd` and `~/.s3cfg`). Both recreate the db volume. Dumps hold real user data — keep them out of the repo.

Dev-only: `curl http://localhost:3911/api/debug/reset/settings` clears your `educationLanguage` so the welcome flow shows again.

## Tests

```
npm run test:run   # vitest, src/tests, no db or network
npm run tsc
npm run lint:all
```

There is no separate API test suite — the HTTP API is tested by the Playwright specs in `e2e/`, which run against the real stack (`compose.e2e.yaml`, ports 3920/3921/3922, seeds itself, clock pinned to 2026-02-20). `e2e/permissions.spec.ts` and `e2e/stats.spec.ts` are the API-only style; use the `adminRequest` / `userRequest` / `requestAs` / `pageAs` fixtures from `e2e/fixtures.ts` rather than setting headers yourself.

Install or update the browser binaries once:

```
npx playwright install chromium
```

Then:

```
npm run e2e        # spins up the stack, runs the tests, tears it down
npm run e2e:ui     # same, with Playwright's UI for iterating on one spec
```

`npm run e2e` reuses a stack that is already up, so the fast loop is `npm run e2e:up` once, then `npx playwright test <spec>`, then `npm run e2e:down`.

Accessibility scan: `npm run axe:scan` (or `npm run axe:scan:dev` against the dev stack); see `e2e/axe/README.md`.

CI on push to master runs `lint:all`, `tsc`, `test:run`, `e2e` and `axe:scan`.

## Documentation

- [docs/terminology.md](docs/terminology.md) — project shorthand; read this first
- [docs/recommending.md](docs/recommending.md) — how a recommendation is produced
- [docs/data.md](docs/data.md) — course codes, custom code URNs, realization type URNs
- [docs/endpoints.md](docs/endpoints.md) — every `/api` route and the role it needs
- [docs/backend-locales.md](docs/backend-locales.md) — texts stored in the db, edited from `/admin/backend-locales`
- [docs/stats.md](docs/stats.md) — what usage data is recorded and what `/admin/stats` shows
- [docs/legacy.md](docs/legacy.md) — codes and URNs no longer used but still in db rows
- [tietosuojaseloste.md](tietosuojaseloste.md) — privacy notice; what personal data is stored

Migrations in `src/server/db/migrations/` must be self-standing: no imports from app code, inline the data they need.
