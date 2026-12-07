# Find360

Property marketplace for Amaravati. The frontend is hosted on GitHub Pages; Supabase provides PostgreSQL, authentication and photo storage.

## Project structure

| Folder | Purpose |
| --- | --- |
| `frontend/` | Public HTML pages, web manifest, service worker and domain configuration |
| `frontend/assets/css/` | Shared and page-specific styles |
| `frontend/assets/js/` | Supabase configuration, helpers and page scripts |
| `frontend/assets/vendor/` | Existing vendored Supabase browser client |
| `frontend/assets/images/` | Branding images and icon |
| `frontend/pic/` | Property photos; legacy URLs preserved for database records |
| `backend/supabase/` | Database schema, RLS policies and optional seed SQL |
| `scripts/` | Local server, build, validation and live connectivity checks |
| `tests/` | Server, SQL and browser regression tests |
| `docs/` | Setup and design documentation; historical report in archive |
| `.github/workflows/` | Automated validation and GitHub Pages deployment |
| `local/` | Ignored local research, old SQLite backups/uploads and legacy .env |
| `dist/` | Generated public deployment output (ignored) |

There is no custom application server. The backend folder contains Supabase database setup. The development server serves only `frontend/`, preventing local credentials, backups and source documentation from being exposed.

## Run and verify

Use Node.js 22 or newer:

```sh
npm ci
npm start
```

Open http://127.0.0.1:3000.

```sh
npm run check
npm test
npx playwright install chromium
npm run test:browser
npm run build
npm run check:live
```

Browser tests use controlled Supabase responses; live checks separately verify read-only access to the configured project. Real Google OAuth, email delivery, authenticated uploads and administrator operations require an account and a configured Supabase project.

## Deployment

Push to `main`. The Pages workflow checks JavaScript and assets, runs automated tests, builds `dist/`, and deploys only that folder. GitHub Settings > Pages must use **GitHub Actions**. Existing public HTML paths, OAuth callback paths, `/pic/` image URLs and the custom domain are preserved.

See [setup](docs/SETUP.md), [backend notes](backend/README.md), and [design](docs/DESIGN.md). The [archived project report](docs/archive/PROJECT_REPORT.md) describes an older architecture and is not the current setup guide.

## Local files

The existing research images, SQLite files, uploads and legacy environment file are preserved under ignored `local/`. They are not runtime dependencies and are not deployed or committed. Never add secret keys to frontend configuration; the Supabase publishable key is public by design.
