# Setup and operations

## Supabase

1. Run `backend/supabase/schema.sql` in the Supabase SQL Editor.
2. Enable Google under Authentication > Sign In / Providers, and configure its client ID and secret.
3. Set the site URL to `https://find360site.xyz`.
4. Allow `https://find360site.xyz/callback.html`, `http://127.0.0.1:3000/callback.html` and `http://localhost:3000/callback.html` as redirect URLs.
5. Configure SMTP and email confirmation according to your signup requirements.
6. Put the project URL and **publishable** key in `frontend/assets/js/supabase-config.js`. Never use a secret/service-role key in browser code.
7. The first registered account receives the administrator role. Subsequent role changes are made through the app administrator UI or `public.users` in the Supabase dashboard.
8. Optionally run `backend/supabase/seeds/properties.sql` after the first account exists. It inserts demo records, skipping existing IDs. It is never run automatically during deployment.

Google Cloud's authorized redirect URI is `https://<project-ref>.supabase.co/auth/v1/callback`. Add test users in Google's OAuth consent configuration while the app is in testing.

## Deployment

The workflow at `.github/workflows/pages.yml` follows the [GitHub Pages custom workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
Select GitHub Actions as the publishing source. Keep the custom domain configured in repository Pages settings; `frontend/CNAME` also records it. Only `dist/`, copied from `frontend/`, is uploaded.

## Manual acceptance checks

With dedicated test accounts, verify email signup/login, Google redirect and callback, listing creation with photos, search/filter, favorites, owner edits/deletes, administrator approval/rejection, and role/ban changes. Automated mock browser tests cannot prove production authentication, RLS enforcement, SMTP delivery or storage permissions.

Back up production data in Supabase before database changes. The reorganized SQL is not automatically applied to the live database.
