---
phase: 01-funda-o-conta-e-loja
plan: 01
subsystem: infra
tags: [pnpm, monorepo, workspace, supply-chain, dependencies]
status: complete

# Dependency graph
requires: []
provides:
  - Root package.json with packageManager pnpm@12.29.0, engines node >=26.13.0 and all root scripts
  - pnpm-workspace.yaml with packages glob, catalog, allowBuilds (esbuild, workerd, sharp) and trustPolicy no-downgrade
  - Manifests for the 7 workspace packages (@audry/api, web, site, auditoria, db, contracts, brand-tokens)
  - scripts/check-pinned-deps.mjs (CLI that rejects floating versions)
  - Owner approval of the exact dependency list (gate T-01-SC)
affects: [01-02, 01-03, all later phase 01 plans]

# Tech tracking
tech-stack:
  added: []  # declared only; nothing installed in this plan (install is plan 01-02)
  patterns:
    - "Exact versions only (no ^ / ~ / * / latest); shared versions via pnpm catalog:"
    - "Library packages expose TypeScript source through exports './*': './src/*.ts' (no shared barrel)"
    - "Dependency legitimacy gate (blocking-human) before the first install"

key-files:
  created:
    - package.json
    - pnpm-workspace.yaml
    - .nvmrc
    - .gitattributes
    - apps/api/package.json
    - apps/web/package.json
    - apps/site/package.json
    - packages/auditoria/package.json
    - packages/db/package.json
    - packages/contracts/package.json
    - packages/brand-tokens/package.json
    - scripts/check-pinned-deps.mjs
  modified: []

key-decisions:
  - "wrangler pinned to 4.172.1 (not 4.173.1) and jsdom to 31.1.0 (not 31.2.0) because the planned versions were under the 24 h minimumReleaseAge; owner approved"
  - "Owner approved the full dependency list (T-01-SC gate) on 2026-12-11; install is deferred to plan 01-02 as the plan specifies"

patterns-established:
  - "check:deps script (node scripts/check-pinned-deps.mjs) is the guard against floating versions"

requirements-completed: [FUND-01]

# Metrics
duration: ~110min (wall clock incl. owner review)
completed: 2026-12-11
commits: 1
plan_head_before: d64a43777ba66551a81efb5b7824b13788bb3b61
plan_head_after: db41880a634d5e2dcc1d9fdaf013303edb0d1bca

actuals:
  tokens: 2700
  tasks: 2
  commits: 1
---

# Phase 01 Plan 01: Workspace manifests and dependency legitimacy gate Summary

**pnpm 12 monorepo manifests (7 packages + root) with exact versions, catalog, restricted allowBuilds and trustPolicy no-downgrade, plus a check-pinned-deps CLI, approved by the owner before any install.**

## Performance

- **Duration:** ~110 min wall clock (most of it waiting on the owner's review)
- **Completed:** 2026-12-11
- **Tasks:** 2/2 (Task 1 auto, Task 2 blocking-human checkpoint approved)
- **Files modified:** 12

## Accomplishments

- Root `package.json`: `packageManager: pnpm@12.29.0`, `engines.node >=26.13.0`, all 15 root scripts (test, test:db, lint, format, typecheck, check:secrets, check:deps, db:*, dev:*, smoke:local, deploy:dev); no `prepare` (comes in 01-02).
- `pnpm-workspace.yaml`: `apps/*` + `packages/*`, catalog (react/react-dom 19.3.1, zod 4.6.7, typescript 6.0.3, vitest 5.1.2, pg 8.23.1, @types/pg 8.23.1, plus-jakarta-sans 5.3.1, jsdom 31.1.0), `allowBuilds` only esbuild/workerd/sharp, `trustPolicy: no-downgrade`, default `minimumReleaseAge`.
- 7 workspace manifests (`@audry/*`, private, ESM, exact or `catalog:`/`workspace:*`).
- `scripts/check-pinned-deps.mjs` exits 0 on the current tree.
- Owner reviewed every package (npmjs page, postinstall, allowBuilds, absence of `@cloudflare/vitest-pool-workers` / `@supabase/supabase-js` / `@supabase/ssr`) and replied "Aprovado".

## Task Commits

1. **Task 1: Workspace manifests with pinned versions** - `db41880` (chore)
2. **Task 2: Dependency legitimacy checkpoint** - no commit (human gate; owner response "Aprovado")

**Plan metadata:** see final docs commit.

## Approved dependency list

- Root: typescript 6.0.3, @biomejs/biome 2.6.10, vitest 5.1.2, supabase 3.6.0, @types/node 26.6.12
- apps/api: hono 5.0.1, zod 4.6.7, jose 6.3.1, pg 8.23.1, wrangler 4.172.1, @types/pg 8.23.1
- apps/web: react / react-dom 19.3.1, react-router 8.5.4, @tanstack/react-query 5.108.7, @fontsource-variable/plus-jakarta-sans 5.3.1, vite 8.4.2, @vitejs/plugin-react 6.3.1, tailwindcss / @tailwindcss/vite 4.3.5, jsdom 31.1.0, @testing-library/react 16.3.3, @testing-library/user-event 14.6.15, @testing-library/dom 10.4.2, @types/react 19.3.3, @types/react-dom 19.3.0
- apps/site: astro 7.5.0, @astrojs/sitemap 3.7.7, @lhci/cli 0.17.0, tailwindcss / @tailwindcss/vite 4.3.5, jsdom 31.1.0

## Deviations from Plan

### Version substitutions (plan step 4, 24 h minimum release age)

**1. wrangler 4.173.1 -> 4.172.1** - 4.173.1 was published less than 24 h before Task 1; replaced with the newest 4.x older than 24 h. Owner approved. Commit `db41880`.

**2. jsdom 31.2.0 -> 31.1.0** - same reason (catalog entry). Owner approved. Commit `db41880`.

### Orchestrator instruction vs. plan

The continuation prompt suggested running the first `pnpm install` here. The plan is explicit that 01-01 produces no `node_modules` and no `pnpm-lock.yaml` and that the install is step 1 of plan 01-02 Task 1, so no install was run. A partial `pnpm-lock.yaml` (only `packageManagerDependencies: pnpm 12.29.0`) was created as a side effect of a read-only `pnpm --version` probe (pnpm 12 self-manages its version); it was untracked and removed, leaving the tree as the plan requires.

## Issues Encountered / Hand-off to plan 01-02

- **BLOCKER for 01-02 install - pinned pnpm cannot execute on this machine.** Global pnpm is 12.17.0. When it switches to the pinned 12.29.0 it downloads `@pnpm/exe.win32-x64@12.29.0` and Windows reports: "Uma política de Controle de Aplicativo bloqueou este arquivo (os error 4551)" (Smart App Control / App Control for Business). Corepack is not available (Node 26.13.0 no longer bundles it). The `pnpm@12.29.0` npm package is only a launcher for the same native `@pnpm/exe.*` binaries (optionalDependencies + `postinstall: node install.js`), so there is no pure-JS route. Options for the owner/orchestrator: (a) owner allows the pnpm 12.29.0 executable in Windows App Control / Smart App Control, (b) owner updates the global pnpm to 12.29.0 through a route the policy accepts, or (c) a re-planned decision to pin the version that runs locally (12.17.0), which changes an approved pin and needs owner approval. Do not change `packageManager` without that approval.
- `scripts/check-pinned-deps.mjs` has no Vitest test yet (Vitest is not installed). Plan 01-02 (or the first plan with Vitest available) must add one (CLAUDE.md: every new function gets a test).

## User Setup Required

None from this plan. See the pnpm blocker above before 01-02.

## Next Phase Readiness

- Manifests approved and pinned; 01-02 can run `pnpm install` once the pnpm execution blocker is resolved.

## Self-Check: PASSED

- All 12 files listed in key-files exist; commit `db41880` is an ancestor of HEAD; `node scripts/check-pinned-deps.mjs` exits 0; no `pnpm-lock.yaml` or `node_modules/` present.
