# GSD Debug Knowledge Base

Resolved debug sessions. Used by `gsd-debugger` to surface known-pattern hypotheses at the start of new investigations.

---

## audry-app-auth-schema-denied — audry_app cannot name auth.uid() in ad-hoc SQL (permission denied for schema auth)
- **Date:** 2026-12-11
- **Error patterns:** permission denied for schema auth, 42501, audry_app, auth.uid(), withUserTx, findStoreForMember, GRANT USAGE ON SCHEMA auth, no privileges were granted, WARNING
- **Root cause(s):** packages/db/src/stores-repository.ts sent SQL text naming auth.uid(), which Postgres resolves as audry_app (no USAGE on schema auth); the migration-1 GRANT USAGE ON SCHEMA auth TO audry_app is a silent no-op because schema auth belongs to supabase_admin and postgres holds USAGE without GRANT OPTION. RLS policies were fine (CREATE POLICY binds the OID; runtime only checks EXECUTE, granted to PUBLIC).
- **Fix:** findStoreForMember filters with private.is_store_member(s.id) (same predicate, already granted to audry_app); no new grant, function or migration.
- **Files changed:** packages/db/src/stores-repository.ts, packages/db/test/rls-catalog.integration.test.ts
- **Why not caught:** the integration gate (pnpm test:db) existed but plan 01-03 was executed with Docker stopped, so it never ran; GRANT without effect only warns, and supabase db reset does not fail on warnings.
- **Recurrence guard:** packages/db/test/rls-catalog.integration.test.ts "fronteira de audry_app com o schema auth" (no USAGE on auth, no auth table privilege, ad-hoc auth.users / auth.uid() -> 42501) + memory banco-dados entry "audry_app sem USAGE no schema auth" + CI running pnpm test:db (plan 01-05).
---

