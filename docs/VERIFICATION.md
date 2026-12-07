# Verification - 2026-12-07

- JavaScript syntax, local HTML/CSS references and web manifest: passed.
- Server and SQL tests: 4 passed.
- Browser regression tests in Chrome: 10 passed.
- Production build: passed.
- SQL schema ran twice; all 17 demo properties imported twice without duplicates in isolated PGlite.
- Local secrets, database files and repository files are not served.
- Browser tests cover mobile navigation, login/signup error handling, Google callback parameters, session guards, missing-session callback, search, favorites, user/admin dashboard controls and property pages.
- Third-party CDNs and Supabase are mocked in browser regression tests. These tests do not validate production authentication or RLS permissions.
- Live website returned HTTP 200 before deployment.
- Live Supabase check failed: configured hostname `acrdeoujrpobophilmny.supabase.co` returns NXDOMAIN. Restore the project or update the public URL/key, then run `npm run check:live` and the manual checks in SETUP.md.
- No live database migrations, account creation, property changes or uploads were performed.

Private research images, old SQLite data/uploads/backups and the old environment file were preserved under ignored `local/`.
