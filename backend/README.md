# Supabase backend

- `supabase/schema.sql`: tables, indexes, profile trigger, RLS and storage policies.
- `supabase/seeds/properties.sql`: optional demo listing import; run after schema and first account.

No Node API server is required. Browser code uses Supabase directly. Database policies are the authorization boundary. This cleanup preserves the existing policy behavior; a dedicated security review and authenticated production acceptance test remain necessary before claiming production readiness.

The schema can be rerun and seed IDs are idempotent. Tests validate schema and seed execution in an isolated PostgreSQL-compatible database with Supabase auth/storage stubs; they do not apply changes to production.
