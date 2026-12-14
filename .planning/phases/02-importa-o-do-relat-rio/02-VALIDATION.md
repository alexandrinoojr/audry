---
phase: "2"
slug: "importa-o-do-relat-rio"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-14"
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Source: `02-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (root `projects`) |
| **Config file** | `vitest.config.ts` per package; `packages/db/vitest.integration.config.ts` for the database |
| **Quick run command** | `pnpm --filter @audry/ifood-import test` / `pnpm --filter @audry/api test` / `pnpm --filter @audry/web test` |
| **Full suite command** | `pnpm test` and `pnpm test:db` (local Postgres in Docker) |
| **Smoke** | `pnpm smoke:local --flow import` (to be created; needs `pnpm db:start`) |
| **Estimated runtime** | ~60–120 seconds (full unit + db) |

---

## Sampling Rate

- **After every task commit:** the touched package's `test` (< 30 s)
- **After every plan wave:** `pnpm test` + `pnpm test:db` + `pnpm lint` + `pnpm typecheck` + `pnpm check:secrets`
- **Before `/gsd-verify-work`:** full suite green + `pnpm smoke:local --flow import` + real anonymized fixture matching Portal totals (D-03)
- **Max feedback latency:** 30 seconds per task

---

## Per-Task Verification Map

Filled by the planner per task. Requirement → test map from research:

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| IMPT-01 | size > 20 MB, extension, magic bytes, missing Content-Length | unit/API | `pnpm --filter @audry/api test -- imports-upload` | ❌ W0 | ⬜ pending |
| IMPT-01 | choose/drag, progress bar, "Relatórios enviados" list | component | `pnpm --filter @audry/web test -- imports` | ❌ W0 | ⬜ pending |
| IMPT-01 | IDOR on every new `:storeId` route | unit | `pnpm --filter @audry/api test -- idor-route-registry` | ✅ extend | ⬜ pending |
| IMPT-02 | totals == fixture `expected-totals.json` | unit (pure) | `pnpm --filter @audry/ifood-import test -- totals` | ❌ W0 (synthetic; real at close) | ⬜ pending |
| IMPT-02 | full pipeline < 60 s on the local stack | integration + smoke | `pnpm test:db -- import-pipeline` / `pnpm smoke:local --flow import` | ❌ W0 | ⬜ pending |
| IMPT-03 | same file → duplicate; different file same month → insert/update/keep; identical-row groups | unit + db | `pnpm test:db -- ledger-merge` | ❌ W0 | ⬜ pending |
| IMPT-04 | other report, headerless XLSX, binary, zip bomb, DOCTYPE → rejected | unit | `pnpm --filter @audry/ifood-import test -- unknown-format` | ❌ W0 | ⬜ pending |
| IMPT-05 | state machine, cursor CAS, redelivery, stuck sweep | unit + db | `pnpm --filter @audry/api test -- import-state` | ❌ W0 | ⬜ pending |
| IMPT-05 | polling and "Lendo seu relatório…" / result copy | component | `pnpm --filter @audry/web test -- import-status` | ❌ W0 | ⬜ pending |
| IMPT-07 | 90-day boundary with injected clock, idempotent purge | unit + db | `pnpm test:db -- raw-file-purge` | ❌ W0 | ⬜ pending |
| IMPT-07 | `RawFileStore` contract (fake + real adapter) | contract | `pnpm --filter @audry/api test -- raw-file-store` | ❌ W0 | ⬜ pending |
| IMPT-08 | every terminal state writes origin/status/counts; no DELETE on `imports` | db | `pnpm test:db -- imports-audit` | ❌ W0 | ⬜ pending |
| CONTA-09 | print upload png/jpeg/webp, refuse SVG/HEIC/> 8 MB, owner copy, other store 404 | unit/API + component | `pnpm --filter @audry/api test -- plan-screenshots` | ❌ W0 | ⬜ pending |
| CONTA-09 | runbook SQL runs on the local database | db | `pnpm test:db -- plan-screenshot-runbook` | ❌ W0 | ⬜ pending |
| RLS | store A cannot read/alter store B rows in every new table | db | `pnpm test:db` | ✅ extend catalog test | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `packages/ifood-import` (package, `vitest.config.ts`, deterministic synthetic fixture, `expected-totals.json`)
- [ ] named fakes: `InMemoryRawFileStore`, `FakeImportQueue`, `FixedClock`
- [ ] CDP driver: `DOM.setFileInputFiles` for the `import` smoke
- [ ] `idor-route-registry.test.ts` extension for binary bodies
- [ ] spikes S1 (consumer CPU on Workers Free) and S2 (only if storage path B)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Real month totals match the Portal | IMPT-02 | needs the owner's real export and Portal figures | owner saves the export in `dados-privados/` and sends the Portal totals (D-03) |
| Upload on Android and iPhone; team reads the print in the dashboard | IMPT-01, CONTA-09 | real devices and dashboard | new section in `docs/operacao/teste-em-aparelhos.md` |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
