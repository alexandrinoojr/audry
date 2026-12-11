---
phase: 01-funda-o-conta-e-loja
plan: 02
subsystem: infra
tags: [cloudflare-workers, static-assets, hono, zod, csp, security-headers, gitleaks, vitest, biome]
status: complete

# Dependency graph
requires:
  - phase: 01-01
    provides: workspace manifests with pinned versions, check-pinned-deps.mjs, owner-approved dependency list
provides:
  - pnpm-lock.yaml (first install) and toolchain (tsconfig.base.json, biome.json, root vitest.config.ts with projects)
  - One Cloudflare Worker serving apps/web/dist (Static Assets) and the Hono API at /api/* on the same origin
  - createApp(deps) with AppDeps { configLoader, logger, extraRoutes? }, GET /api/v1/health
  - ConfigSchema / parseConfig / createConfigLoader (fail-closed 500 CONFIG_INVALID, logs key names only)
  - applyApiSecurityHeaders (HSTS, DENY, nosniff, CSP default-src 'none', COOP, CORP, Permissions-Policy, no-store)
  - AppError family, createErrorHandler (envelope + traceId), Logger / createJsonLogger / LogFields allowlist
  - "@audry/contracts: ApiErrorBodySchema (strict) and ApiErrorBody"
  - apps/web/public/_headers with the app CSP (no unsafe-inline), proven on the SPA fallback
  - scripts/smoke-local.mjs + scripts/smoke/smoke-context.mjs (pluggable flows via --flow NAME)
  - gitleaks pre-commit hook (scripts/hooks/pre-commit + install-git-hooks.mjs via prepare) and .gitleaks.toml
  - Test fakes buildValidTestEnv, withoutKey, REQUIRED_CONFIG_KEYS, RecordingLogger
affects: [01-03, 01-04, 01-05, 01-06, 01-09, 01-11, 01-15, all later API and web plans]

# Tech tracking
tech-stack:
  added: [hono 5.0.1, zod 4.6.7, wrangler 4.172.1, vite 8.4.2, react 19.3.1, vitest 5.1.2, "@biomejs/biome 2.6.10", typescript 6.0.3]
  patterns:
    - "createApp(deps) with dependencies injected by parameter; tests call app.request(path, init, env)"
    - "Middleware order on /api/*: security headers -> traceId -> config guard -> routes; notFound and onError share one envelope"
    - "Error body only { code, traceId, fields? }; internal message never leaves the process"
    - "Logger fields are a closed allowlist copied field by field (no spread)"
    - "Smoke flows live one per file in scripts/smoke/flows/NAME.mjs exporting needsSupabase and run(context)"
    - "Git hook installed by copying into git-common-dir/hooks; never touch the hooks path config"

key-files:
  created:
    - pnpm-lock.yaml
    - tsconfig.base.json
    - biome.json
    - vitest.config.ts
    - apps/api/wrangler.jsonc
    - apps/api/worker-configuration.d.ts
    - apps/api/src/index.ts
    - apps/api/src/app.ts
    - apps/api/src/shared/config.ts
    - apps/api/src/shared/errors.ts
    - apps/api/src/shared/logger.ts
    - apps/api/src/shared/http/app-env.ts
    - apps/api/src/shared/http/security-headers.ts
    - apps/api/src/shared/http/error-handler.ts
    - apps/api/src/shared/http/request-context.ts
    - apps/api/src/modules/health/http/health-routes.ts
    - apps/api/.dev.vars.example
    - apps/web/index.html
    - apps/web/src/main.tsx
    - apps/web/public/_headers
    - packages/contracts/src/api-error.ts
    - scripts/smoke-local.mjs
    - scripts/smoke/smoke-context.mjs
    - scripts/hooks/pre-commit
    - scripts/install-git-hooks.mjs
    - .gitleaks.toml
    - tests/vitest.config.ts
    - tests/hooks/gitleaks-hook.test.ts
    - tests/scripts/check-pinned-deps.test.ts
  modified:
    - pnpm-workspace.yaml
    - package.json
    - .gitignore
    - scripts/check-pinned-deps.mjs

key-decisions:
  - "Owner-approved trust exception: trustPolicyExclude ['chromium-bidi@157.0.8090-0'] only (pnpm 12.17.0 supports it); trustPolicy no-downgrade kept"
  - "Assumption A3 confirmed locally: wrangler dev applies the _headers /* rule to the SPA fallback (/cadastro/1); plan B (run_worker_first true) not adopted; re-check on the hosted deploy (01-15)"
  - "AppEnv Bindings typed as Cloudflare.Env from the generated worker-configuration.d.ts; secrets validated at runtime by ConfigSchema, not typed by wrangler"
  - "Biome excludes .ai, .claude, .cursor, .planning, docs and *.md; YAML formatter uses single quotes to match pnpm-workspace.yaml"

patterns-established:
  - "Fail-closed config guard runs before every /api route, including /health"
  - "Headers + no-store applied after next(), so 200/404/422/429/500 all carry them"

requirements-completed: [FUND-01, FUND-03, FUND-04, FUND-05]

# Metrics
duration: ~48min (13:44Z to 14:32Z, including the failed first install attempt)
completed: 2026-12-11
commits: 7
plan_head_before: 24c08c4fe0f772290d3596b1b23cdf14e8321d48
plan_head_after: 1b6af568ef42e16d00214802b5d4d46f8ec075e7

actuals:
  tokens: 21400   # chars/4 over the diff, excluding the generated worker-configuration.d.ts and pnpm-lock.yaml
  tasks: 3
  commits: 7
---

# Phase 1 Plan 02: Single-Worker tracer, fail-closed config and gitleaks hook Summary

**Um só Cloudflare Worker entrega a casca React (Static Assets, CSP estrita do `_headers`, inclusive no fallback do SPA) e a API Hono em `/api/*` com config Zod que falha fechada, envelope de erro com traceId, headers de segurança e `no-store` em todo status; segredos travados no pré-commit pelo gitleaks encadeado ao hook global do dono.**

## Performance

- **Duration:** ~48 min (inclui a tentativa de install que falhou antes do checkpoint)
- **Started:** 2026-12-11T13:44:38Z
- **Completed:** 2026-12-11T14:32:25Z
- **Tasks:** 3/3
- **Files:** 53 changed (51 hand-written + lockfile + generated worker types)

## Accomplishments

- `pnpm install` (pnpm 12.17.0) com o lockfile versionado; `pnpm install --frozen-lockfile` sai com 0 e passa nas políticas de supply chain.
- Tracer provado por `pnpm smoke:local`: (a) `/api/v1/health` 200 com no-store, nosniff e HSTS; (b) `/` 200 HTML com CSP `default-src 'self'` sem inline; (c) `/cadastro/1` (fallback do SPA) com a mesma CSP; (d) `/api/v1/rota-inexistente` 404 JSON com no-store. O processo do wrangler e do workerd é encerrado (`taskkill /T /F`).
- FUND-04: faltar qualquer uma das 8 variáveis responde 500 `CONFIG_INVALID` em toda rota; o log guarda só os nomes das chaves (teste prova que nenhum valor do env aparece no log).
- FUND-05: 200, 404, 422 e 500 de `/api/*` saem com no-store, nosniff, HSTS, DENY, CSP `default-src 'none'`, Referrer-Policy, COOP, CORP e Permissions-Policy, sem nenhum header de CORS.
- FUND-03: `.git/hooks/pre-commit` instalado pelo `prepare`; o commit da Tarefa 3 mostrou o gitleaks rodando pelo `_encadear` global, e um commit de teste com chave AWS falsa (gerada na hora) foi recusado (exit 1, HEAD inalterado, arquivo removido).
- Teste do `scripts/check-pinned-deps.mjs` (hand-off da 01-01) e testes dos helpers do smoke e do instalador do hook.

## Task Commits

1. **Pré-requisito (checkpoint da opção A do dono)** - `7d810a2` (chore) exceção de confiança só para `chromium-bidi@157.0.8090-0`
2. **Tarefa 1 (tracer): Worker único + health** - `45c0e35` (chore: toolchain), `30256fe` (feat)
3. **Tarefa 2: config fechada, envelope e headers** - `ddba024` (test, RED), `545c85e` (feat, GREEN)
4. **Tarefa 3: hook do gitleaks** - `532e97c` (test, RED), `1b6af56` (chore, GREEN)

## TDD Gate Compliance

- **Tarefa 2 RED** (`ddba024`): alvo `test/config.test.ts > config falha fechada (FUND-04) > sem APP_ENV: o log guarda só o nome da chave`; `vitest run --reporter=tap-flat` exit 1; classificador `RED_EVIDENCE_OK (target_test_failed)`. Semântica: o app já falhava fechado (500 passava), mas não registrava as chaves inválidas; o alvo falhou na asserção planejada (expected `error:config_invalid:APP_ENV`, actual vazio), sem erro de carga.
- **Tarefa 3 RED** (`532e97c`): alvo `hooks/gitleaks-hook.test.ts > hook de pré-commit do gitleaks > arquivo sem segredo passa pelo hook com código 0`; exit 1; `RED_EVIDENCE_OK`. Semântica: o hook ainda não existia, o `sh` saiu com 127 e o teste falhou na asserção do código de saída; o repositório temporário e a detecção do gitleaks funcionaram.
- GREEN: `545c85e` e `1b6af56`, com todos os testes verdes. Sem REFACTOR separado.

## Files Created/Modified

Ver `key-files` no frontmatter. Destaques: `apps/api/src/app.ts` (montagem e guarda de config), `apps/api/src/shared/http/security-headers.ts`, `apps/api/src/shared/http/error-handler.ts`, `apps/web/public/_headers`, `scripts/smoke-local.mjs`, `scripts/hooks/pre-commit`, `scripts/install-git-hooks.mjs`, `.gitleaks.toml`.

## Decisions Made

- Exceção de `trustPolicy` aprovada pelo dono (opção A), restrita à versão exata `chromium-bidi@157.0.8090-0`, com comentário do porquê no `pnpm-workspace.yaml`. Suporte do pnpm 12.17.0 confirmado no CHANGELOG instalado e na prática (install verde).
- A3 confirmada localmente; plano B não adotado.
- `traceId` vem do `cf-ray` quando existir, senão `crypto.randomUUID()`.
- Logger copia campo a campo da allowlist (`formatLogLine`), porque o TypeScript aceita objeto com propriedade a mais vindo de variável; teste cobre.

## Deviations from Plan

### Auto-fixed Issues

**1. [Owner-approved, checkpoint] Exceção de trust policy para o chromium-bidi**
- **Found during:** Tarefa 1, passo 1 (tentativa anterior)
- **Issue:** `pnpm install` recusou `chromium-bidi@157.0.8090-0` (cadeia `@lhci/cli` → `lighthouse` → `puppeteer-core`) por `trustPolicy: no-downgrade`.
- **Fix:** `trustPolicyExclude: ['chromium-bidi@157.0.8090-0']`, só essa versão; nenhuma versão aprovada mudou.
- **Files modified:** `pnpm-workspace.yaml`
- **Commit:** `7d810a2`

**2. [Rule 3 - Blocking] Biome formatava Markdown/YAML de fora do código**
- **Found during:** Tarefa 1 (toolchain)
- **Issue:** `biome ci .` reprovava `CLAUDE.md` (Markdown) e as aspas do `pnpm-workspace.yaml`; `recommended: true` está obsoleto no Biome 2.6.
- **Fix:** excluir `*.md`, `.ai`, `.claude`, `.cursor`, `.planning`, `docs`; `yaml.formatter.quoteStyle: single`; `linter.rules.preset: recommended`. Também formatei `scripts/check-pinned-deps.mjs` (só quebra de linha).
- **Commit:** `45c0e35`

**3. [Rule 3 - Ordem] `request-context.ts` e `fake-env.ts` criados na Tarefa 1**
- **Issue:** o 404 e o 500 de config da Tarefa 1 já precisavam de `traceId`, e o teste de health precisava de um env válido.
- **Fix:** os dois arquivos (listados na Tarefa 2) entraram no commit `30256fe`; também `shared/http/app-env.ts` (tipo do contexto Hono, não listado no plano).

**4. [Rule 2 - Testes] Testes extras para toda função nova (CLAUDE.md)**
- `apps/api/test/errors.test.ts`, `apps/api/test/logger.test.ts`, `tests/hooks/gitleaks-config.test.ts`, `tests/scripts/{check-pinned-deps,install-git-hooks,smoke-local,smoke-context}.test.ts`.

**5. [Nota] Valor fictício do `.dev.vars.example` entrou um commit antes da allowlist**
- O scan manual do stage em `545c85e` apontou `generic-api-key` em `apps/api/.dev.vars.example` (valor `troque-por-...`, fictício). A allowlist por caminho da Tarefa 3 (`1b6af56`) cobre o arquivo; `gitleaks git` no histórico da plan sai sem vazamentos.

**6. [Nota] Formato de asserção para a evidência RED**
- O reporter TAP do Vitest 5 gera YAML inválido com diffs de várias linhas; o teste alvo compara um resumo de uma linha (`summarizeLog`). Registrado em `tool-quirks`.

---

**Total deviations:** 1 aprovada pelo dono, 3 auto-fixes, 2 notas. **Impact:** nenhuma política afrouxada além da exceção aprovada; escopo igual ao planejado.

## Deferred Issues

Detalhes em `.planning/phases/01-funda-o-conta-e-loja/deferred-items.md`:
- `pnpm typecheck` da raiz falha em `packages/db`, `auditoria`, `brand-tokens` e `apps/site` (sem `tsconfig.json` até as plans 01-03/01-04/01-05). `@audry/api`, `@audry/web` e `@audry/contracts` passam.
- Na CI (01-05), o teste do hook exige `gitleaks` no `PATH`.

## Issues Encountered

- `pnpm install` com `node_modules` em dia ("Already up to date") não rodou o `prepare`; uma instalação limpa e `pnpm run prepare` instalam o hook. Registrado em `tool-quirks`.

## Security Review (skill seguranca, §9)

- **Escopo:** borda HTTP (headers, CSP), config e segredos, tratamento de erro e logs, scripts locais (smoke, hook), dependências (exceção de trust).
- **Varredura do diff:** sem Web Storage, `innerHTML`/`dangerouslySetInnerHTML`, `eval`, CORS, `rejectUnauthorized`, `Math.random` para token, nem `err.stack` em resposta. `AKIA` só aparece no teste, montado em tempo de execução. `shell: true` só com comandos constantes, sem entrada do usuário.
- **Endpoint novo (`GET /api/v1/health`):** público por desenho, sem dados nem versão; sem ids, sem input; a resposta de erro só tem `code` e `traceId`.
- **Logs:** `LogFields` fechado e copiado campo a campo; config inválida loga só os nomes das chaves; erro inesperado loga `code`/`route`/`traceId`, sem mensagem.
- **Riscos remanescentes:** (baixo) o smoke passa os segredos aleatórios e efêmeros por `--var` na linha de comando do processo local; (médio, fora do repo) a CSP e os headers no deploy hospedado só serão provados na 01-15.
- **Não verificado:** comportamento da borda da Cloudflare em produção.

## Manual do usuário

N/A nesta plan: não há tela nem fluxo de usuário (só a casca "Audry"). Os artigos de login e cadastro chegam com as plans de UI.

## Next Phase Readiness

- 01-03 (banco) pode usar `packages/db` com o lockfile instalado; `.gitleaks.toml` já libera `supabase/seed.sql` e `packages/db/test/helpers/local-database-urls.ts`.
- Plans de auth (01-06) e web (01-09, 01-11) acrescentam fluxos em `scripts/smoke/flows/NOME.mjs`; a chave publicável local é lida de `PUBLISHABLE_KEY` em `supabase status -o env` (nome confirmado nas strings do binário da CLI 3.6.0; validar ao rodar o primeiro fluxo com Supabase).

## Self-Check: PASSED

- Arquivos de `key-files.created`: todos presentes.
- Commits `7d810a2`, `45c0e35`, `30256fe`, `ddba024`, `545c85e`, `532e97c`, `1b6af56`: todos ancestrais de HEAD.
- `pnpm test` (13 arquivos, 116 testes + 1 pulado no Windows), `pnpm lint`, `pnpm smoke:local` e `pnpm install --frozen-lockfile` verdes.

---
*Phase: 01-funda-o-conta-e-loja*
*Completed: 2026-12-11*
