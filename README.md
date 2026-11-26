# Find360

Property marketplace for Amaravati. Static frontend hosted on GitHub Pages, with
[Supabase](https://supabase.com) providing the database, authentication and photo storage.

There is no application server. The browser talks to Supabase directly and every table is
protected by Postgres Row Level Security.

## Run locally

Node.js 20 or newer, then in this folder:

```powershell
npm start
```

Open http://localhost:3000. `serve.mjs` only serves static files — data, login and uploads
all come from Supabase, so the same build works locally and in production.

## Supabase setup

1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor**, paste the contents of `schema.sql`, run it.
3. **Authentication → Sign In / Providers → Google** — enable it and paste the Google
   OAuth client ID and secret.
4. **Authentication → URL Configuration**
   - Site URL: `https://find360site.xyz`
   - Redirect URLs: `https://find360site.xyz/callback.html` and
     `http://localhost:3000/callback.html`
5. **Authentication → Emails** — turn **off** "Confirm email". Without an SMTP provider
   configured, confirmation links are never delivered and every signup appears to hang.
6. **Project Settings → API Keys** — copy the Project URL and the **publishable** key into
   `supabase-config.js`. Never put a `sb_secret_…` key in a browser file: it bypasses RLS.

### Google OAuth

In Google Cloud Console → APIs & Services → Credentials, edit your Web application OAuth
client and set the authorized redirect URI to:

```
https://<your-project-ref>.supabase.co/auth/v1/callback
```

Supabase brokers every Google login, so that single URI covers both localhost and
production. Add your own Gmail under **Audience → Test users** while the app is in testing
mode, otherwise Google refuses the sign-in.

## Going live

Push to `main` and GitHub Pages rebuilds the site at https://find360site.xyz.

```powershell
git add -A
git commit -m "Update site"
git push
```

`.nojekyll` is committed so GitHub Pages serves `pic/` filenames containing spaces and
parentheses unchanged.

## Working flows

- Email/password signup and login, Google OAuth, server-side sessions, account bans.
- Create Rent/Buy listings with contact details and up to 12 JPEG/PNG/WebP images (5 MB each),
  uploaded to the `property-photos` storage bucket.
- Search title/location, filter by type and maximum price, inspect details, save favorites.
- My listings is the management dashboard. Owners edit/delete their own listings; edits return
  to pending review.
- Administrators approve/reject listings, set verified badges, and manage user roles and bans.
- The first account created becomes the administrator; afterwards use
  `Authentication → Users` in the dashboard to change roles.

## Data and backups

Everything lives in Supabase: rows in Postgres, photos in Storage. Export from
**Database → Backups**. `data/` in this repository is a leftover local SQLite copy kept only
as a source for the one-shot `migrate-properties.sql`; it is not used by the running site.

Supabase's free tier can pause a project that has been idle for a while — sign into the
dashboard occasionally to keep it awake.

## Security notes

- RLS is enabled on `users`, `properties` and `likes`. Read `schema.sql` before changing
  policies.
- Approved listings expose the owner's contact details to visitors, matching the
  zero-brokerage "call the owner directly" pitch.
- The publishable key is public by design. The secret key must never appear in this
  repository, in chat, or in any shipped file.
