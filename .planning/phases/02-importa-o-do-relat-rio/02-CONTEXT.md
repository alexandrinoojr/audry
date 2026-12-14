# Phase 2: Importação do relatório - Context

**Gathered:** 2026-12-14
**Status:** Ready for planning

<domain>
## Phase Boundary

The owner brings the iFood conciliation report (CSV or XLSX, up to 20 MB) into Audry by upload, without duplicating anything and without depending on iFood API homologation; each import has visible state, a result ("Importei 1.482 pedidos de novembro"), an audit record and raw files deleted after 90 days. In the same phase, an owner who does not know the iFood plan uploads a print of the Portal "Meu plano" screen through the same secure upload path, for the team to read.

Requirements: IMPT-01, IMPT-02, IMPT-03, IMPT-04, IMPT-05, IMPT-07, IMPT-08, CONTA-09.
Out of this phase: forwarded e-mail import (IMPT-06, Phase 7), iFood API/OAuth sync, Web Share Target (Phase 6), findings (Phase 3), 99Food/Keeta.

</domain>

<decisions>
## Implementation Decisions

### Report format source
- **D-01:** Build the parser and normalization from the **official iFood developer documentation** (Financial module: reconciliation / sales / financial events) now. Column mapping lives in ONE isolated module (e.g. `packages/ifood-import` column map) so a different real header only changes the mapping, not the pipeline. — **Reversibility:** reversible — mapping is isolated by design.
- **D-02:** `developer.ifood.com.br` is behind a Cloudflare anti-bot check that agents cannot pass. The researcher must ask the owner to open the docs in the app's built-in browser and pass the check, then read the Financial pages there; never bypass the check. If still unreadable, fall back to the sources already listed in `docs/produto/audry-produto.md` §4 and flag every unconfirmed column as an assumption.
- **D-03:** Before the phase closes, the owner exports one **real closed month** from the Portal into a private folder (gitignored and covered by gitleaks BEFORE the owner saves it, e.g. `dados-privados/`). An anonymized copy (store name replaced, order IDs shuffled, any customer data removed, amounts kept) becomes the test fixture; the original never leaves the owner's machine. The owner supplies the Portal totals for that month (sales, fees, transfer) and an automated test asserts Audry reaches exactly those totals (IMPT-02). The phase does not close on documentation alone.

### Processing and infrastructure
- **D-04:** Hosted dev stays on **Workers Free** (owner decision). Production will use Workers Paid. Consequence accepted by the owner: on hosted dev a full real month (especially XLSX) may exceed the 10 ms CPU limit; the "1 real month in < 60 s with matching totals" criterion is proven on the **local stack** (no CPU limit). Add a mandatory pre-production item: "Workers Paid active and real import proven on the hosted environment". — **Reversibility:** reversible — plan change in the Cloudflare dashboard, no code change if D-05 holds.
- **D-05:** *(storage/upload path superseded by D-12 — the queue/chunking part still holds)* Architecture must not depend on the plan tier: browser uploads directly to private Supabase Storage via a short-lived signed upload URL issued by the API (file never streams through the API; front-end still never uses supabase-js), API enqueues, a queue consumer parses and writes. Split work into small chunks per queue message so small CSVs can work even on Free; retries on transient errors; the owner can close the app mid-import.

### Re-import of the same month with a different file
- **D-06:** Identical file (same hash) → no-op with "Esse relatório já foi importado". Different file of the same period → **merge, newest file wins**: new key → insert; same key + same values → skip; same key + different values → update to the newest file's value and record the change in the import's audit record ("3 lançamentos atualizados"). Nothing is deleted because it is missing from the new file. Key: see D-15 (the original "order id + entry type + date" collides). Result text shows new / updated / already-present counts. — **Reversibility:** costly — changing to replace-month semantics later rewrites import logic and changes historical totals feeding Phase 3 findings.

### Screens
- **D-07:** A dedicated screen **"Enviar relatório"**: tap-to-choose on mobile and drag-and-drop on desktop; "Como exportar no Portal" short steps with images; upload progress bar; "Lendo seu relatório…" state; result screen; below it the list **"Relatórios enviados"** (month, order count, upload date, status: pronto / lendo / recusado with the reason).
- **D-08:** The **Início** screen also gets a button that leads to "Enviar relatório" (prominent card while no report exists; owner explicitly asked for the button on Início in addition to the screen).
- **D-09:** Error copy from the spec: unknown format → "Esse não parece o relatório de conciliação. Veja como exportar."; plus file over 20 MB and file that is neither CSV nor XLSX.

### "Meu plano" print (CONTA-09)
- **D-10:** Owner side: in Minha loja (and where "Plano a confirmar" appears), "Envie um print da tela Meu plano"; the image goes through the same signed-upload path to private Storage; after upload the owner sees "Recebemos seu print. Vamos ler e atualizar seu plano." The store stays "Plano a confirmar" until the plan is recorded.
- **D-11:** *(dashboard for reading prints amended by D-13)* Team side: **no in-app team screen** (owner chose option b). The team (today, the owner) reads pending prints in the Supabase dashboard and records the plan there. Deliver a runbook in `docs/operacao/` with: how to find pending prints, count-only/ID-only SQL (no PII in queries or outputs), and the exact SQL to record the plan in `store_ifood_plans` and mark the print as read. Prints follow the 90-day raw-file deletion. Record as a known operational risk: manual step, no reader audit trail, uses dashboard admin access — revisit with an in-app admin screen (+ MFA) before scale.

### Owner decisions after research (2026-12-14, all research recommendations accepted)
- **D-12 (supersedes D-05 storage/upload path):** Raw files (reports and "Meu plano" prints) live in **Cloudflare R2 bound to the same API Worker**, behind a project-owned `RawFileStore` interface (fake + R2 adapter). Uploads stream **through the Worker, same origin** (CSP `connect-src 'self'` unchanged; XHR upload progress). Object keys are generated server-side (`reports/{storeId}/{importId}.{ext}`, `prints/{storeId}/{printId}.{ext}`); the client only knows ids. No new secret. Accepted trade-offs: R2 requires the owner to add a card to the Cloudflare account (owner action, outside chat); raw files are stored outside Brazil (no South America region) — note it in the privacy policy later (AJUD-05); ADR-001 gets an addendum (files in R2; Supabase stays for database and auth). — **Reversibility:** costly — swapping back means a second `RawFileStore` adapter plus a data migration of stored objects.
- **D-13 (amends D-11):** The team reads "Meu plano" prints in the **Cloudflare dashboard (R2 → bucket → object)** and records the plan with SQL in the Supabase dashboard; the runbook covers both, with ID-only queries (no PII).
- **D-14:** Package gate: owner approves **`fflate` pinned at `0.8.3`** (0.8.4 is too new). XLSX is read by a narrow project-owned SpreadsheetML reader on top of fflate (zip-bomb limits, DOCTYPE refused); CSV by a project-owned tokenizer. No SheetJS, no ExcelJS. Money parsed from decimal text with BigInt, never floats.
- **D-15 (supersedes the key text in D-06 and IMPT-03):** Ledger idempotency key `entry_key` = normalized `order_ref (or empty) · fact_type · entry_type · description · original billing instant · installment · occurrence` (occurrence = position inside a group of otherwise identical rows after canonical ordering). Mutable fields (amount, calculation base, rate, transaction amount, title, balance id, expected payout date, payout impact) stay OUT of the key and feed a `values_hash` so "newest file wins" can update them. REQUIREMENTS IMPT-03 and `docs/funcionalidades/modelo-de-dados.md` are rewritten accordingly. — **Reversibility:** one-way — the key is persisted in a unique index; changing it later needs a data migration of every ledger row.
- **D-16:** 90-day purge: two narrow `SECURITY DEFINER` functions in `private` (`claim_expired_raw_files(limit)` returning only kind/id/storage_key; `mark_raw_files_deleted(kind, ids[])`), empty search_path, `REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE TO audry_app`. A daily Cron Trigger deletes objects first, then marks rows; R2 lifecycle rule (~91 days on `reports/` and `prints/`) as a safety net, applied by the owner. Terminal `rejected`/`duplicate`/`failed` imports delete the object immediately.
- **D-17:** The first successful import binds the iFood store (`LOJA_ID`) to the Audry store. A later file from another iFood store is refused with "Esse relatório é de outra loja do iFood. Confira se exportou a loja certa."; files mixing stores or months are refused.
- **D-18:** "Importei N pedidos" counts distinct orders with a sale row and no total cancellation; the owner confirms against the Portal number when the real month arrives (adjust if it differs).
- **D-19:** When the file's competence is the current month (São Paulo time), show "Este mês ainda não fechou no iFood: os números podem mudar."
- **D-20:** Background consumer uses `withUserTx(userId)` with the `userId` from the validated queue message, checked against `imports.created_by` (no new RLS policy for jobs, no service_role).

### Claude's Discretion
- CSV/XLSX parsing library choice (behind a project-owned interface; any new package goes through the owner package gate), streaming/chunking strategy, CSV-injection-safe handling.
- Table design for `imports`, orders and ledger entries (cents `bigint`, `store_id` + RLS via `private.is_store_member()`, no business triggers), the 90-day deletion job (Cron Trigger), audit record shape.
- Import state model and polling vs. refetch on the client (TanStack Query).
- Manual article 4 (how to export the conciliation report) and article 2 update (sending the "Meu plano" print); screenshots with fictitious data.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Product and scope
- `.planning/phases/02-importa-o-do-relat-rio/02-RESEARCH.md` — research: storage options, idempotency key evidence, parsing, chunking, purge, STRIDE, pitfalls
- `.planning/ROADMAP.md` — Phase 2 goal and success criteria; Phase 8 criterion 6 (pre-launch SMTP) as the pattern for pre-production items
- `.planning/REQUIREMENTS.md` — IMPT-01..05, IMPT-07, IMPT-08, CONTA-09
- `docs/funcionalidades/02-entrada-de-dados.md` — business rules, data, layers, acceptance criteria for data entry
- `docs/funcionalidades/modelo-de-dados.md` — data model (`imports`, `orders`, `order_ledger_entries`, `settlements`)
- `docs/produto/audry-produto.md` §4 — iFood API verification (fields of `/sales` billing, `/reconciliation` CSV with the same columns as the Portal export, what the API does not give)
- `docs/funcionalidades/01-conta-e-loja.md` — plan "a confirmar" flow that CONTA-09 completes

### Architecture and rules
- `docs/decisoes/` — ADR-001 and its BFF addendum (cookies, no supabase-js on the front, same-origin API, Static Assets Worker)
- `.claude/skills/backend/SKILL.md`, `.claude/skills/database/SKILL.md`, `.claude/skills/frontend/SKILL.md`, `.claude/skills/seguranca/SKILL.md` — mandatory rules (section 0 adapts each to Audry)
- `.planning/phases/01-funda-o-conta-e-loja/01-CONTEXT.md` — prior decisions (plan history D-06..D-09, UI patterns)
- `.planning/phases/01-funda-o-conta-e-loja/01-16-SUMMARY.md` — open risks R1–R10 and pre-production checklist
- `docs/operacao/ambiente-de-dev.md` — hosted dev setup, `db push` step for new migrations

### Manual
- `docs/manual/02-plano-do-ifood.md` — "Não sabe o seu plano?" section to update with the print upload
- `docs/manual/README.md` — manual conventions (one article per file, fictitious screenshots)

### External (owner must pass the anti-bot check)
- `https://developer.ifood.com.br/pt-BR/docs/guides/modules/financial/introduction` — official Financial module docs (D-02)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `apps/api/src/modules/{auth,me,onboarding,stores}` — module layout (domain / application / http) to mirror for an `imports` module.
- `apps/api/src/shared/http/protected-mutation.ts`, `require-origin.ts`, `security-headers.ts` — CSRF + Origin + headers for the new upload/confirm endpoints.
- `apps/api/src/shared/rate-limit/auth-throttle.ts` — Durable Object rate limit, reusable for upload-URL issuance.
- `packages/db` — repositories always scoped by `storeId`; `private.is_store_member()` for RLS.
- `packages/contracts` — Zod `.strict()` contracts shared by web and API.
- `apps/web/src/features/{home,store}` — Início (button D-08) and Minha loja (print upload D-10).
- `scripts/smoke/flows/*` and `manual-prints` flow — local end-to-end smoke and manual screenshots.

### Established Patterns
- Money as `bigint` cents, rates `numeric(7,4)`, `timestamptz` UTC, migrations only in `supabase/migrations/`, RLS on every store table, IDOR route registry test in `apps/api/test/idor-route-registry.test.ts`.
- `store_ifood_plans` (migration `20261211130400`) — one row per plan valid from a date; the print-read runbook (D-11) inserts here.
- Third-party libs behind a project-owned interface; package additions need owner approval (gate T-01-SC).

### Integration Points
- New Storage buckets (private) for raw reports and plan prints; signed upload URL from the API.
- Queue producer/consumer bindings in `apps/api/wrangler.jsonc` (dev + local), Cron Trigger for 90-day deletion.
- New pure package for parsing/normalization (spec suggests `packages/ifood-import`).

</code_context>

<specifics>
## Specific Ideas

- Result copy example from the roadmap: "Importei 1.482 pedidos de novembro"; merge result shows new / updated / already-present counts.
- Owner wants the Início button in addition to the dedicated screen.

</specifics>

<deferred>
## Deferred Ideas

- In-app team/admin screen to read "Meu plano" prints, with reader audit and MFA — before scaling beyond the owner's own reading.
- Workers Paid + real import proven on hosted environment — mandatory before production (D-04).

</deferred>

---

*Phase: 02-importa-o-do-relat-rio*
*Context gathered: 2026-12-14*
