# Phase 2: Importação do relatório - Pattern Map

**Mapped:** 2026-12-14
**Files analyzed:** 41 (new/modified)
**Analogs found:** 36 / 41 (all analog paths are git-tracked, verified via `git ls-files`)

Decisions applied: D-12 (R2 behind `RawFileStore`, upload through the Worker), D-13, D-14 (`fflate@0.8.3`), D-15 (`entry_key`), D-16 (purge functions), D-20 (`withUserTx(userId)` in the consumer).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/ifood-import/src/{column-map,money,dates,csv-reader,xlsx-reader,normalize,entry-key,report-reader}.ts` + `package.json`, `tsconfig.json`, `vitest.config.ts` | pure package | transform | `packages/auditoria/src/effective-ifood-plan.ts` (+ its package/tsconfig/vitest) | role-match |
| `packages/ifood-import/test/*.test.ts` + fixtures | test | transform | `packages/auditoria/test/effective-ifood-plan.test.ts` | exact |
| `packages/contracts/src/imports.ts` (ImportInit, ImportView, QueueMessage, PlanPrint) | contract | request-response | `packages/contracts/src/ifood-plan.ts` | exact |
| `packages/contracts/test/imports.test.ts` | test | transform | `packages/contracts/test/ifood-plan.test.ts` | exact |
| `packages/db/src/imports-repository.ts` | repository | CRUD | `packages/db/src/ifood-plans-repository.ts` | exact |
| `packages/db/src/ledger-repository.ts` (batch upsert) | repository | batch | `packages/db/src/ifood-plans-repository.ts` (UPSERT SQL) | role-match |
| `packages/db/src/plan-screenshots-repository.ts` | repository | CRUD | `packages/db/src/ifood-plans-repository.ts` | exact |
| `packages/db/src/raw-file-purge-repository.ts` (calls definer fns) | repository | batch | `packages/db/src/session-status-repository.ts` (function call) | partial |
| `packages/db/test/{imports,ledger,plan-screenshots,purge}.integration.test.ts` | test | CRUD | `packages/db/test/ifood-plans.integration.test.ts` | exact |
| `packages/db/test/rls-catalog.integration.test.ts` (modify: new tables) | test | catalog | same file | exact |
| `supabase/migrations/…_imports_orders_ledger.sql`, `…_plan_screenshots.sql` | migration | CRUD | `supabase/migrations/20261211130400_store_ifood_plans.sql` | exact |
| `supabase/migrations/…_raw_file_purge.sql` (SECURITY DEFINER) | migration | batch | `supabase/migrations/20261211130300_session_status_function.sql` | role-match |
| `apps/api/src/shared/storage/{raw-file-store,r2-raw-file-store}.ts` | service/adapter | file-I/O | `apps/api/src/modules/auth/infra/gotrue-rest-gateway.ts` (interface + adapter) | role-match |
| `apps/api/test/fakes/fake-raw-file-store.ts` | fake | file-I/O | `apps/api/test/fakes/fake-ifood-plan-store.ts` | exact |
| `apps/api/src/shared/http/protected-upload.ts`, `require-octet-stream.ts` | middleware | request-response | `shared/http/protected-mutation.ts` + `require-json.ts` | exact |
| `apps/api/src/modules/imports/http/import-routes.ts` | route | request-response | `modules/stores/http/ifood-plan-routes.ts` | exact |
| `apps/api/src/modules/imports/application/*` (create-import, receive-file, list-imports, get-import) | use case | CRUD | `modules/stores/application/save-ifood-plan.ts` | exact |
| `apps/api/src/modules/imports/application/import-store.ts` (interface) | port | CRUD | `modules/stores/application/ifood-plan-store.ts` | exact |
| `apps/api/src/modules/imports/infra/db-import-store.ts` | adapter | CRUD | `modules/stores/infra/db-ifood-plan-store.ts` | exact |
| `apps/api/src/modules/imports/domain/*` (failure codes, state machine, magic bytes) | domain | transform | `modules/stores/domain/plan-validity.ts` | exact |
| `apps/api/src/modules/plan-prints/**` (CONTA-09) | route/use case | request-response | same imports module | exact |
| `apps/api/src/shared/jobs/{queue-consumer,scheduled,process-chunk}.ts` | job | event-driven/batch | `packages/db/src/with-user-tx.ts` + `save-ifood-plan.ts` (tx use case) | partial |
| `apps/api/src/shared/jobs/*` queue/cron wiring in `src/index.ts`, `wrangler.jsonc` | config | event-driven | `src/index.ts` (AuthThrottle export), `wrangler.jsonc` | exact (modify) |
| `apps/api/src/production-deps.ts`, `shared/http/request-services.ts`, `app.ts` (modify) | composition | - | same files | exact (modify) |
| `apps/api/test/{import-routes,process-chunk,...}.test.ts`, `fakes/test-deps.ts` (modify), `idor-route-registry.test.ts` (modify) | test | request-response | `apps/api/test/ifood-plan-routes.test.ts`, `idor-route-registry.test.ts` | exact |
| `apps/web/src/lib/upload-client.ts` (XHR progress) | utility | streaming | `apps/web/src/lib/api-client.ts` | role-match |
| `apps/web/src/features/imports/api/imports-api.ts` | api | request-response | `features/store/api/ifood-plan-api.ts` | exact |
| `apps/web/src/features/imports/hooks/*` (use-import-upload, use-imports) | hook | request-response | `features/store/hooks/use-save-ifood-plan.ts` | exact |
| `apps/web/src/features/imports/{components,containers}/*` | component/page | request-response | `features/store/components/PlanSection.tsx`, `features/home/components/UploadSoonCard.tsx` | role-match |
| `apps/web/src/components/ui/{ProgressBar,FilePickButton}.tsx` | component | - | `components/ui/Spinner.tsx`, `Button.tsx` | role-match |
| `apps/web/src/features/home/components/UploadReportCard.tsx` (replaces `UploadSoonCard`) | component | - | `features/home/components/UploadSoonCard.tsx` | exact |
| `apps/web/src/features/store/components/PlanPrintBox.tsx`, `PlanSection.tsx` (modify) | component | - | `PlanSection.tsx` | exact |
| `apps/web/src/app/router.tsx`, `components/ui/app-nav-items.ts`, `lib/messages.ts`, `lib/help-articles.ts` (modify) | config | - | same files | exact (modify) |
| `docs/operacao/leitura-de-prints-do-plano.md` | doc | - | `docs/operacao/ambiente-de-dev.md` | role-match |
| `docs/manual/04-exportar-relatorio.md`, `02-plano-do-ifood.md` (modify), `tests/docs/manual-articles.test.ts` (modify slugs) | doc/test | - | `docs/manual/02-plano-do-ifood.md`, `tests/docs/manual-articles.test.ts` | exact |
| `scripts/smoke/flows/import.mjs` | smoke | request-response | `scripts/smoke/flows/plan.mjs` | exact |

## Pattern Assignments

### Migrations: `…_imports_orders_ledger.sql`, `…_plan_screenshots.sql`
**Analog:** `supabase/migrations/20261211130400_store_ifood_plans.sql` (lines 8-49)
```sql
CREATE TABLE public.store_ifood_plans (
  id uuid NOT NULL DEFAULT gen_random_uuid(), store_id uuid NOT NULL, ...
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pk_store_ifood_plans PRIMARY KEY (id),
  CONSTRAINT fk_store_ifood_plans_store FOREIGN KEY (store_id) REFERENCES public.stores (id) ON DELETE CASCADE,
  CONSTRAINT uq_store_ifood_plans_store_id_valid_from_date UNIQUE (store_id, valid_from_date),
  CONSTRAINT ck_store_ifood_plans_plan_type CHECK (plan_type IN ('basic', 'delivery')) );
CREATE INDEX idx_store_ifood_plans_store_id ON public.store_ifood_plans (store_id);
ALTER TABLE public.store_ifood_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY store_ifood_plans_select ON public.store_ifood_plans FOR SELECT TO audry_app
  USING ((SELECT private.is_store_member(store_id)));
-- insert/update with WITH CHECK ((SELECT private.is_store_member(store_id)))
-- Sem política de remoção
REVOKE ALL ON public.store_ifood_plans FROM anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE ON public.store_ifood_plans TO audry_app;
```
Apply: named `pk_/fk_/uq_/ck_/idx_`; index on every FK; no DELETE policy or GRANT on `imports` (audit trail, IMPT-08), `plan_screenshots` app gets only SELECT+INSERT. Partial unique indexes: `uq_imports_one_active_per_store`, `uq_imports_store_id_file_sha256_done`. Money `bigint ..._amount_cents`, `fee_rate numeric(7,4)`. Timestamp name format `AAAAMMDDHHMMSS_` (latest existing: `20261213120000`).

### `…_raw_file_purge.sql` (SECURITY DEFINER functions, D-16)
**Analog:** `supabase/migrations/20261211130300_session_status_function.sql` (read it before writing; it is the repo's only definer function; copy its `SET search_path = ''`, `REVOKE ALL ... FROM PUBLIC`, `GRANT EXECUTE ... TO audry_app` block). Owner review is required (RESEARCH open decision 4).

### `packages/ifood-import/*` (pure package)
**Analog:** `packages/auditoria` (`package.json`, `tsconfig.json`, `vitest.config.ts`, `src/effective-ifood-plan.ts`, `test/effective-ifood-plan.test.ts`). Copy the package scaffolding verbatim (name `@audry/ifood-import`, exports map per file as `@audry/auditoria/effective-ifood-plan` is consumed). No I/O, no Node built-ins. Pin `fflate` exactly `0.8.3` (`scripts/check-pinned-deps.mjs` enforces pinning); install gated by owner `checkpoint:human-verify`. Public functions carry intent + `Exemplo:` docstring (see RESEARCH `parseMoneyToCents` sample); functions 4-20 lines.

### `packages/contracts/src/imports.ts`
**Analog:** `packages/contracts/src/ifood-plan.ts` (lines 1-42)
```ts
import { z } from 'zod';
export const IfoodPlanInputSchema = z.strictObject({ planType: z.enum(IFOOD_PLAN_TYPES), ... validFromDate: z.iso.date().optional() });
export type IfoodPlanInput = z.infer<typeof IfoodPlanInputSchema>;
export const IfoodPlanViewSchema = z.strictObject({ ... });
```
Apply: `z.strictObject` everywhere, enums as `as const` arrays mirroring DB CHECKs, `Exemplo:` docstrings. Queue message schema (`importId`, `storeId`, `userId`, `cursor`) is strict and validated in the consumer. Also add `exports` entry in `packages/contracts/package.json`.

### `packages/db/src/imports-repository.ts`, `plan-screenshots-repository.ts`, `ledger-repository.ts`
**Analog:** `packages/db/src/ifood-plans-repository.ts`
```ts
const LIST_IFOOD_PLANS_SQL = `
  SELECT p.plan_type, p.commission_rate::text AS commission_rate, to_char(p.valid_from_date,'YYYY-MM-DD') AS valid_from_date
  FROM public.store_ifood_plans AS p
  WHERE p.store_id = $1 AND private.is_store_member(p.store_id) ORDER BY p.valid_from_date`;
export async function listIfoodPlans(tx: DbClient, storeId: string): Promise<IfoodPlanRecord[]> {
  assertUuid('storeId', storeId);
  const { rows } = await tx.query<IfoodPlanDbRow>(LIST_IFOOD_PLANS_SQL, [storeId]);
  return rows.map(toIfoodPlanRecord);
}
```
Apply: SQL consts at top, `assertUuid` on every id, `tx: DbClient` param (caller owns the tx), always filter by `store_id` AND `private.is_store_member`, dates via `to_char`, numerics/bigint as `::text` (bigint -> string -> `BigInt`), snake_case row type mapped to camelCase record. Ledger batch upsert: copy `ON CONFLICT ... DO UPDATE` shape (lines 36-42) but with `unnest(...)` and `WHERE values_hash IS DISTINCT FROM EXCLUDED.values_hash RETURNING (xmax = 0) AS inserted` (RESEARCH Pattern 2). Lock job with `SELECT ... FOR UPDATE` filtering `id` and `store_id`.

### `packages/db/src/with-user-tx.ts` (consumer, D-20) — reuse unchanged
```ts
export async function withUserTx<Result>(db: DbClient, userId: string, work: (tx: DbClient) => Promise<Result>)
// BEGIN; set_config('request.jwt.claims', ...) ; work(db) ; COMMIT / ROLLBACK
```
Consumer calls `withUserTx(db, msg.userId, tx => processChunk(...))`; check `imports.created_by = userId` inside; RLS denial fails closed.

### `apps/api/src/modules/imports/{application,infra}` (port + DB adapter + use case)
**Analogs:** `modules/stores/application/ifood-plan-store.ts` (port), `infra/db-ifood-plan-store.ts` (adapter), `application/save-ifood-plan.ts` (use case).
```ts
export function createDbIfoodPlanStore(getDb: () => Promise<DbClient>): IfoodPlanStore {
  return { async inStoreTx(userId, storeId, work) {
      const db = await getDb();
      return withUserTx(db, userId, (tx) => work(bindStoreTx(tx, storeId))); } };
}
// use case:
const storeCreatedDate = await tx.readStoreCreatedDate();
if (storeCreatedDate === null) throw storeNotFound(request.storeId);   // 404 for foreign store
```
Apply: `ImportStore.inStoreTx(userId, storeId, work)` with a narrow `ImportTx` interface bound to `storeId`; use `storeNotFound` from `modules/stores/application/store-not-found.ts`; errors from `shared/errors.ts` (`ValidationError({field: msg}, internalMessage)` includes offending value + expected shape). Use cases take `store` + `clock`/`files` as parameters (DI).

### `apps/api/src/modules/imports/http/import-routes.ts` and plan-print routes
**Analog:** `modules/stores/http/ifood-plan-routes.ts`
```ts
export function createIfoodPlanRoutes(deps: { readonly clock: Clock }): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.put('/stores/:storeId/ifood-plan', ...protectedMutation, (c) => handleSaveIfoodPlan(c, deps.clock));
  return routes;
}
async function handleSaveIfoodPlan(c, clock) {
  const storeId = readStoreIdParam(c);
  const input = await parseJsonBody(c, IfoodPlanInputSchema);
  const plan = await saveIfoodPlan(c.var.services.ifoodPlanStore, { userId: c.var.session.userId, storeId, input, today: ... });
  return c.json(IfoodPlanViewSchema.parse(plan), 200);
}
```
Apply: `POST /stores/:storeId/imports` (JSON, `protectedMutation`), `GET` list/detail (read routes: copy `store-routes.ts` GET style; `requireSession` only), `PUT /stores/:storeId/imports/:importId/file` uses new `protectedUpload`. Use `readStoreIdParam` from `store-id-param.ts`; parse responses with contract schema; register in `app.ts` next to the other `create*Routes`.

### `shared/http/protected-upload.ts` + `require-octet-stream.ts`
**Analogs:** `shared/http/protected-mutation.ts`, `require-json.ts`
```ts
export const protectedMutation = [requireOrigin, requireJson, requireSession, requireCsrf] as const;
export const requireJson: MiddlewareHandler<AppEnv> = async (c, next) => {
  const mediaType = readMediaType(c.req.header('content-type'));
  if (mediaType !== 'application/json') throw new UnsupportedMediaTypeError(`content-type "${mediaType}" refused; expected application/json`);
  await next(); };
```
Apply: `protectedUpload = [requireOrigin, requireOctetStream, requireSession, requireCsrf, bodyLimit(20 MB)] as const`; reuse `readMediaType`; message includes the offending value and expected type. Never read the body before auth/CSRF.

### `shared/storage/raw-file-store.ts`, `r2-raw-file-store.ts`, `fake-raw-file-store.ts`
**Analogs:** interface-plus-adapter: `modules/auth/application/auth-gateway.ts` + `infra/gotrue-rest-gateway.ts`; fake: `apps/api/test/fakes/fake-ifood-plan-store.ts` (named class, in-memory `Map`, docstring with `Exemplo:`). Interface text is given in RESEARCH ("Pergunta aberta 1"): `put/readRange/readStream/head/deleteMany`. R2 adapter takes the `R2Bucket` binding by parameter (no global). Keys `reports/{storeId}/{importId}.{ext}`, `prints/{storeId}/{printId}.{ext}`. `worker-configuration.d.ts` is regenerated by `wrangler types` after adding `r2_buckets` and `queues` bindings (repeat in the `env.dev` block, since bindings do not inherit; see the comment in `wrangler.jsonc`).

### `apps/api/src/shared/jobs/*`, `src/index.ts`, `wrangler.jsonc`
**Analog:** `src/index.ts`
```ts
export { AuthThrottle } from './shared/rate-limit/auth-throttle';
const app = createApp(createProductionDeps());
export default { fetch: app.fetch } satisfies ExportedHandler<Cloudflare.Env>;
```
Apply: extend the default export with `queue(batch, env, ctx)` and `scheduled(event, env, ctx)` handlers, each delegating to a testable function in `shared/jobs/` that receives deps (db factory, `RawFileStore`, clock, logger) by parameter. Open DB via `openRequestDb(() => createPgDbClient(env.HYPERDRIVE.connectionString))` (see `production-deps.ts` lines 47-50) and release it at the end. Add `queues.producers/consumers` and `triggers.crons` to `wrangler.jsonc` top level AND `env.dev`. Logs through `createJsonLogger`. No existing queue/cron analog: follow RESEARCH Pattern 1 (`processChunk`) for the body.

### `apps/api/src/production-deps.ts`, `request-services.ts`, `test/fakes/test-deps.ts`
Modify pattern: add `importStore`, `rawFiles`, `importQueue` (interface with `send`) to `RequestServices`, wire `createDbImportStore(requestDb.get)` next to `ifoodPlanStore: createDbIfoodPlanStore(requestDb.get)`, and add fakes (`FakeImportStore`, `FakeRawFileStore`, `FakeImportQueue`) to `buildTestDeps`.

### API tests
**Analog:** `apps/api/test/ifood-plan-routes.test.ts` (helpers `apiWithStores()`, `putPlan()` with `mutationHeaders(api.signIn())`, constants for two owners/stores). Cross-store 404 test via `idor-route-registry.test.ts`: every new `:storeId` route needs an entry in `VALID_BODIES` (`'PUT /api/v1/stores/:storeId/...': {...}`) and `MIN_STORE_ROUTES` bumped. Upload route: octet-stream body, so the registry needs a body-kind exception.

### Web: `lib/upload-client.ts`
**Analog:** `apps/web/src/lib/api-client.ts` (base `/api/v1`, `X-Audry-Client: web`, CSRF held in memory via `setCsrfToken`, `ApiError` from `api-error.ts`, `readApiError`, `networkError`). XHR sibling with `upload.onprogress`, `credentials: 'same-origin'`, 5 min timeout, `abort()` for "Cancelar envio"; reuse the client's CSRF token and 401 renewal path (extract a shared helper rather than duplicate).

### Web: api + hooks
**Analogs:** `features/store/api/ifood-plan-api.ts`, `features/store/hooks/use-save-ifood-plan.ts`
```ts
return apiClient.request(`/stores/${encodeURIComponent(storeId)}/ifood-plan`, { method: 'PUT', body: input, schema: IfoodPlanViewSchema });
const mutation = useMutation({ mutationFn, onSuccess: refreshAndContinue });
return { submit: (input) => (mutation.isPending ? undefined : mutation.mutate(input)), isSaving, error: toApiError(mutation.error), reset };
```
Apply: `useQuery` with `refetchInterval` while any import is in `awaiting_upload|uploaded|queued|reading`; invalidate `storeQueryKey(storeId)` (and the imports key) on success; hook returns a typed action interface with docstring `Exemplo:`.

### Web: components/containers
**Analogs:** `features/home/components/UploadSoonCard.tsx` (Card + Icon + Badge, `aria-labelledby`, all text from `messages`), `features/store/components/PlanSection.tsx` (container logic split into hooks and helper modules, `LoadFailedAlert`, `Alert`). Rules: no inline `style`, Tailwind theme tokens only, text in `lib/messages.ts` (copy from UI-SPEC "Textos por tela"), `helpArticleUrl('exportar-relatorio')` key added to `lib/help-articles.ts`. `ProgressBar`: native `<progress>` styled by a class in `styles/app.css` using `var(--color-*)`. Routes `/relatorios` registered in `app/router.tsx` and `app-nav-items.ts`. `UploadReportCard` replaces `UploadSoonCard` in `HomePage.tsx`.

### Docs, manual, smoke
- Runbook `docs/operacao/leitura-de-prints-do-plano.md`: structure of `docs/operacao/ambiente-de-dev.md` (rules callout, numbered steps, names only, never values). SQL ID-only/count-only, no PII.
- Manual article 4: copy format of `docs/manual/02-plano-do-ifood.md`; add `'04-exportar-relatorio'` to `PUBLISHED_ARTICLE_SLUGS` in `tests/docs/manual-articles.test.ts` (that test enforces no PII, no external links, images with alt text; screenshots fictional).
- Smoke `scripts/smoke/flows/import.mjs`: copy `plan.mjs` skeleton (`export const needsSupabase = true`, `launchBrowser`, `signInWithEmailCode`, `waitForPath`, `assertSmoke`, `fetchJsonExpression`).

## Shared Patterns

### Store scoping and RLS (anti-IDOR)
**Source:** `packages/db/src/ifood-plans-repository.ts`, `apps/api/src/modules/stores/infra/db-ifood-plan-store.ts`. Apply to every repository/store: `assertUuid`, `store_id = $1 AND private.is_store_member(store_id)`, wrap in `withUserTx`, foreign store -> same 404 (`storeNotFound`).

### Mutation guard order
**Source:** `apps/api/src/shared/http/protected-mutation.ts`. Origin -> media type -> session -> CSRF -> (limits) -> state guard -> work. JSON routes use `protectedMutation`; the file route uses `protectedUpload`.

### Errors
**Source:** `apps/api/src/shared/errors.ts` (`ValidationError`, `UnsupportedMediaTypeError`, `NotFound`) and `shared/http/error-handler.ts`. Internal message includes offending value and expected shape; public text is generic/pt-BR.

### Contracts at the boundary
**Source:** `packages/contracts/src/ifood-plan.ts`. Parse requests with `parseJsonBody(c, Schema)` and responses with `Schema.parse(...)`; queue messages parsed with a strict schema.

### Time
**Source:** `apps/api/src/shared/time/sao-paulo-date.ts` (`todayInSaoPaulo(clock)`); `reference_date` and "current month" banner (D-19) computed in `America/Sao_Paulo`. Web has `apps/web/src/lib/sao-paulo-date.ts`.

### DI and fakes
Named fake classes in `apps/api/test/fakes/*` with `Exemplo:` docstrings, registered in `fakes/test-deps.ts`; real wiring only in `production-deps.ts`.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `apps/api/src/shared/storage/r2-raw-file-store.ts` (R2 calls) | adapter | file-I/O | No object storage in repo; use RESEARCH interface + Cloudflare R2 binding API (`put` with `sha256`/`onlyIf`, `get` with `range`) |
| `apps/api/src/shared/jobs/queue-consumer.ts`, `scheduled.ts` | job | event-driven | No Queue/Cron handlers yet; follow RESEARCH Pattern 1 and the Cloudflare `queue()`/`scheduled()` signatures |
| `packages/ifood-import/src/csv-reader.ts`, `xlsx-reader.ts` | parser | streaming/transform | No parsers in repo; follow RESEARCH "Standard Stack para parsing" limits (zip-bomb, DOCTYPE refusal, BigInt money) |
| `apps/web/src/components/ui/FilePickButton.tsx` and drag-and-drop zone | component | file-I/O | No file input in repo; wrap `Button` (`components/ui/Button.tsx`) per UI-SPEC |
| `docs/operacao/` SQL for plan recording | doc | - | New content; base the INSERT on `UPSERT_IFOOD_PLAN_SQL` in `ifood-plans-repository.ts` |

## Metadata

**Analog search scope:** `apps/api/src`, `apps/api/test`, `packages/*`, `supabase/migrations`, `apps/web/src`, `scripts/smoke`, `tests/docs`, `docs/operacao`, `docs/manual`
**Files scanned:** ~230 tracked files listed; 14 read in full or in part
**Pattern extraction date:** 2026-12-14
