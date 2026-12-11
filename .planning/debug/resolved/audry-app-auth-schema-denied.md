---
status: resolved
trigger: "pnpm test:db -> 22 pass, 7 fail with 'permission denied for schema auth' when queries run as audry_app inside withUserTx (isolation + onboarding integration tests). Research assumption A5 (audry_app can call auth.uid()) is false."
created: 2026-12-11T00:00:00Z
updated: 2026-12-11T15:30:00Z
---

## Current Focus

hypothesis: CONFIRMED - findStoreForMember sends ad-hoc SQL naming `auth.uid()`; parsing it as audry_app needs USAGE on schema auth, which audry_app lacks because migration 1's GRANT was a silent no-op (postgres has no grant option on auth). Policies are unaffected (stored OIDs, PUBLIC EXECUTE).
test: replace the inline `auth.uid()` EXISTS with `private.is_store_member(s.id)` (identical body, already granted to audry_app), then db reset + pnpm test:db
expecting: 29/29 + new boundary tests green; revert of the repo change brings back the 42501
next_action: none - fixed in 2509160, verified by pnpm test:db 31/31 (automated suite is the real workflow for this bug)
bug_class: Bohrbug (deterministic privilege failure)

reasoning_checkpoint:
  hypothesis: "findStoreForMember fails because its SQL text names auth.uid(); Postgres resolves that name at parse time as audry_app, which has no USAGE on schema auth (the migration-1 GRANT is a no-op: postgres lacks GRANT OPTION on supabase_admin's auth schema)"
  confirming_evidence:
    - "psql as audry_app: `SELECT auth.uid()` -> 42501 permission denied for schema auth; same tx, SELECT under an auth.uid() policy -> OK"
    - "GRANT USAGE ON SCHEMA auth as postgres -> WARNING no privileges were granted; has_schema_privilege stays false"
    - "all 7 failing tests (and only they) call findStoreForMember"
  falsification_test: "after replacing the inline auth.uid() with private.is_store_member(s.id), any test still failing with 'permission denied for schema auth' would refute it; reverting the change must bring the 42501 back"
  fix_rationale: "removes the only ad-hoc reference to the auth schema from app SQL, so audry_app needs zero privileges on auth; is_store_member has exactly the same predicate (store_id = s.id AND profile_id = auth.uid()) and is already granted to audry_app, so semantics and defense-in-depth (works even if RLS on stores were off) are preserved"
  blind_spots: "hosted Supabase ACLs on auth not inspected (no remote access allowed); assumed identical to the local image 17.12.0.006. Future app SQL could reintroduce auth.* - guarded by the new rls-catalog boundary test + memory entry, not by a static check"
  candidate_causes:
    - "code: inline auth.uid() in packages/db/src/stores-repository.ts FIND_STORE_FOR_MEMBER_SQL"
    - "config/environment: Supabase image gives postgres only USAGE (no grant option) on schema auth, so migration-1 GRANT silently no-ops"
    - "code (eliminated): policies/is_store_member calling auth.uid()"
  and_gate: "yes - failure needs BOTH the inline auth.* reference in app SQL AND audry_app lacking USAGE on auth; the second cannot be changed from migrations (postgres cannot grant it) and should not be (least privilege), so the fix removes the first"

## Symptoms

expected: all `pnpm test:db` integration tests pass; audry_app resolves auth.uid() inside withUserTx so RLS policies and findStoreForMember work
actual: 22 pass, 7 fail (isolation.integration.test.ts x3, onboarding.integration.test.ts x4)
errors: "error: permission denied for schema auth" (SQLSTATE 42501) raised as audry_app
reproduction: pnpm db:start (or supabase db reset) then pnpm test:db
started: first time the integration suite ran against a live local Supabase (plan 01-03 written with Docker stopped)

## Eliminated

- hypothesis: the RLS policies (and private.is_store_member) that call auth.uid() fail for audry_app
  evidence: as audry_app inside a claims transaction, `SELECT count(*) FROM public.profiles` (policy profiles_select = `id = (SELECT auth.uid())`) runs with no error; `private.is_store_member(...)` runs with no error; profiles.integration tests (INSERT ... ON CONFLICT DO UPDATE under profiles_insert/select/update) pass, and the onboarding menu_type test gets 23514 (so the profile insert under RLS succeeded first). Stored policy expressions bind function OIDs at CREATE POLICY time (run as postgres); at execution only EXECUTE is checked, and auth.uid() has PUBLIC EXECUTE (=X/supabase_auth_admin). Schema USAGE is only checked at name lookup.
  timestamp: 2026-12-11T00:10:00Z

## Evidence

- timestamp: 2026-12-11T00:05:00Z
  checked: pg_namespace / pg_proc ACLs on local supabase_db_audry (postgres 17.12.0.006)
  found: schema auth owner = supabase_admin, ACL `postgres=U/supabase_admin` (no grant option `U*`), no `audry_app` entry; auth.uid() owner = supabase_auth_admin, ACL includes `=X` (PUBLIC execute); has_schema_privilege('audry_app','auth','USAGE') = false; postgres is NOT superuser
  implication: migration 20261211130000 cannot grant USAGE on schema auth (postgres lacks grant option)

- timestamp: 2026-12-11T00:06:00Z
  checked: re-ran the two GRANTs from migration 1 as postgres inside BEGIN/ROLLBACK
  found: `WARNING: no privileges were granted for "auth"` and `WARNING: no privileges were granted for "uid"`; GRANT returns success; usage still false
  implication: the A5 grant is a silent no-op (warning, not error), so db reset applied it "successfully"

- timestamp: 2026-12-11T00:08:00Z
  checked: pnpm test:db --reporter=verbose baseline
  found: 7 failing tests all go through findStoreForMember (isolation x3 directly; onboarding x4 via createStoreWithOwner -> readCreatedStore); profiles, session-status, rls-catalog and every isolation test not calling findStoreForMember pass
  implication: the failure is localized to findStoreForMember, not to RLS in general

- timestamp: 2026-12-11T00:09:00Z
  checked: psql as audry_app (VERBOSITY verbose) with claims set
  found: `SELECT auth.uid();` -> `ERROR 42501 permission denied for schema auth` at aclchk.c (name lookup); same transaction, `SELECT ... FROM public.profiles` under the auth.uid() policy -> OK; pg_get_expr(profiles_select) = `(id = ( SELECT auth.uid() AS uid))`
  implication: only ad-hoc SQL text that names `auth.*` fails for audry_app; packages/db/src/stores-repository.ts FIND_STORE_FOR_MEMBER_SQL is the only such text (grep over packages/apps/supabase)

## Resolution

root_cause: "packages/db/src/stores-repository.ts FIND_STORE_FOR_MEMBER_SQL named auth.uid() in ad-hoc SQL; Postgres resolves that name as audry_app, which has no USAGE on schema auth; AND the migration-1 GRANT USAGE ON SCHEMA auth TO audry_app is a silent no-op (WARNING only) because the schema belongs to supabase_admin and postgres has USAGE without GRANT OPTION. RLS policies and private.is_store_member were never broken (stored OIDs + PUBLIC EXECUTE on auth.uid(); definer runs as postgres)."
fix: "findStoreForMember now filters with private.is_store_member(s.id) (same predicate, already granted to audry_app) instead of an inline EXISTS on auth.uid(). No new grant, no new function, no migration. rls-catalog gains a 'fronteira de audry_app com o schema auth' block asserting audry_app has no USAGE on auth / no auth table privilege and that ad-hoc auth.users / auth.uid() are 42501."
oracle_type: specified (positive controls: owner reads own store; onboarding returns created store) + derived (catalog privilege boundary)
verification:
  target_test: { result: pass, detail: "pnpm test:db 31/31 after supabase db reset (was 22/29)" }
  mutation_check: { result: pass, reason_if_skipped: "no Stryker; manual mutant", mutant_killed: "NOT private.is_store_member(s.id) -> 6 failures" }
  no_op_deletion: { result: pass, deletion_justified_by_rca: true, detail: "inline EXISTS replaced by equivalent helper call, filter kept" }
  adjacent_tests: { result: pass, detail: "pnpm test 200 pass / 1 skipped (pre-existing), pnpm lint clean, @audry/db typecheck clean" }
  revert_reconfirm: { result: pass, detail: "HEAD version of stores-repository.ts -> 7 failed, 'permission denied for schema auth' x6; fix restored -> green" }
  guardrail_verdict: accepted
files_changed: [packages/db/src/stores-repository.ts, packages/db/test/rls-catalog.integration.test.ts]
