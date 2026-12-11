---
phase: 01-funda-o-conta-e-loja
plan: 05
subsystem: infra
tags: [vitest, monorepo, github-actions, ci, gitleaks, supabase-local, lighthouse, auditoria]
status: complete

# Dependency graph
requires:
  - phase: 01-03
    provides: "pnpm db:start (Supabase local com Docker) e pnpm test:db com o teste de isolamento entre lojas"
  - phase: 01-07
    provides: "apps/site com build, csp-lint, test:dist e lhci (lighthouserc.json)"
provides:
  - "packages/auditoria com tsconfig, projeto Vitest @audry/auditoria e a primeira regra pura selectEffectiveIfoodPlan (D-09)"
  - "tests/workspace/projects.test.ts: prova que pnpm test cobre apps/web, apps/api, packages/auditoria e packages/db (FUND-01)"
  - ".github/workflows/ci.yml com os jobs lint, typecheck, test, secrets, database e site (FUND-02, D-10)"
  - "tests/workspace/ci-workflow.test.ts: teste estrutural do workflow (gatilhos, permissions, SHA nas actions, gitleaks verificado, test:db, site)"
affects: [01-12 (API usa selectEffectiveIfoodPlan no plano vigente), 01-15 (deploy de dev depois da CI verde), phase 2+ (regras de achado em packages/auditoria)]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Regra de domínio pura em packages/auditoria: sem I/O, datas AAAA-MM-DD comparadas como texto, taxa como texto decimal igual ao numeric(7,4)"
    - "Action de terceiro fixada pelo SHA do commit com '# vX.Y.Z' ao lado; tag anotada resolvida pelo ^{} do git ls-remote"
    - "Binário baixado na CI conferido com sha256sum -c contra SHA-256 fixado no env do workflow"
    - "YAML do workflow testado como texto, sem parser novo"

key-files:
  created:
    - packages/auditoria/tsconfig.json
    - packages/auditoria/vitest.config.ts
    - packages/auditoria/src/effective-ifood-plan.ts
    - packages/auditoria/test/effective-ifood-plan.test.ts
    - tests/workspace/projects.test.ts
    - .github/workflows/ci.yml
    - tests/workspace/ci-workflow.test.ts
  modified: []

key-decisions:
  - "selectEffectiveIfoodPlan valida também se a data existe no calendário (recusa 2026-02-30), além do formato AAAA-MM-DD"
  - "CI: gitleaks 8.30.1 com versão e SHA-256 uma vez no env do topo; o job test também instala o binário conferido e o põe no PATH, porque tests/hooks/gitleaks-hook.test.ts exige gitleaks quando CI está definido"
  - "CI: passos de setup repetidos por job, sem âncoras YAML nem action composta, para o primeiro push não depender de recurso novo do parser do GitHub nem de arquivo fora da plan"
  - "Actions fixadas: actions/checkout v7.0.1, pnpm/action-setup v6.1.1 (commit 73e4699 da tag anotada), actions/setup-node v7.2.0"

patterns-established:
  - "packages/auditoria: um arquivo por regra pura, com teste em test/ e docstring com exemplo"
  - "Toda mudança em .github/workflows/ci.yml passa pelo teste estrutural ci-workflow.test.ts"

requirements-completed: [FUND-01]

# Metrics
duration: 25min
completed: 2026-12-11
plan_head_before: c205fa3859f54ddd695c1d848938f3e6c365284e
plan_head_after: 243040a9debbe9b1fb6c081a8d4474edc6dc39bc  # outros executores comitaram no intervalo; commits desta plan: rev-list -- packages/auditoria tests/workspace .github
actuals:
  tokens: 4500
  tasks: 2
  commits: 3
---

# Phase 1 Plan 05: Auditoria, cobertura do pnpm test e CI do GitHub Actions Summary

**`selectEffectiveIfoodPlan` (plano do iFood vigente por data) em `packages/auditoria`, prova de que um só `pnpm test` roda os quatro pacotes, e a CI com seis jobs: actions fixadas por SHA, gitleaks 8.30.1 conferido com `sha256sum -c` e o teste de isolamento num Supabase local descartável.**

## Performance

- **Duration:** cerca de 25 min de trabalho (a execução ficou parada entre 13:19 e 16:31 pelo limite de uso)
- **Started:** 2026-12-11T13:15Z (hora local)
- **Completed:** 2026-12-11T16:36Z (hora local)
- **Tasks:** 2
- **Files modified:** 7 criados

## Accomplishments

- `packages/auditoria` agora é um pacote completo: `tsconfig.json`, projeto Vitest `@audry/auditoria` (node) e `selectEffectiveIfoodPlan(periods, onDate)`, que devolve o período com a maior `validFromDate` menor ou igual à data, ou `null` (plano "a confirmar"). Datas fora do formato ou inexistentes lançam erro com o valor e o formato esperado. 7 casos de teste.
- `tests/workspace/projects.test.ts` (projeto `repo`) falha se `apps/web`, `apps/api`, `packages/auditoria` ou `packages/db` perder o `vitest.config.ts` ou os testes unitários, ou se o `vitest.config.ts` da raiz deixar de declarar os três globs.
- `pnpm test` na raiz: 54 arquivos, 485 testes passando e 1 pulado, com os projetos `@audry/web`, `@audry/api`, `@audry/auditoria`, `@audry/db` (e também `@audry/contracts`, `@audry/brand-tokens`, `@audry/site`, `repo`).
- `.github/workflows/ci.yml`: push e `pull_request` para `development` e `main`; `permissions: contents: read`; `concurrency` por ref com `cancel-in-progress`; `timeout-minutes` em todo job; `persist-credentials: false` em todo checkout; `pnpm install --frozen-lockfile`; jobs `lint`, `typecheck`, `test`, `secrets`, `database` e `site`.
- `pnpm typecheck` da raiz passa (antes falhava por falta do `tsconfig.json` do `packages/auditoria`).

## Task Commits

1. **Task 1 (tracer): pnpm test roda os quatro pacotes, com auditoria testando o plano vigente:** `5909977` (feat)
2. **Task 2: CI do GitHub Actions:** `dd59c97` (test, RED: workflow ausente, 19 falhas) e `ec6145f` (ci, GREEN)

O contador `git rev-list c205fa3..HEAD` dá 7 porque outros executores fizeram commits na mesma branch no mesmo intervalo; restrito aos arquivos desta plan (`git rev-list --count c205fa3..HEAD -- packages/auditoria tests/workspace .github`) são 3 commits, todos desta plan.

## Files Created/Modified

- `packages/auditoria/tsconfig.json`: estende `tsconfig.base.json`.
- `packages/auditoria/vitest.config.ts`: projeto `@audry/auditoria`.
- `packages/auditoria/src/effective-ifood-plan.ts`: tipos `IfoodPlanType`, `IfoodPlanPeriod` e `selectEffectiveIfoodPlan`.
- `packages/auditoria/test/effective-ifood-plan.test.ts`: lista vazia, um período, dois períodos fora de ordem, início no próprio dia, período futuro, `onDate` inválida e `validFromDate` inexistente.
- `tests/workspace/projects.test.ts`: cobertura do `pnpm test` (FUND-01).
- `.github/workflows/ci.yml`: os seis jobs (FUND-02).
- `tests/workspace/ci-workflow.test.ts`: 19 casos sobre a forma do workflow.

## Verificação

- `pnpm test`: 54 arquivos, 485 passando, 1 pulado (o pulado já existia).
- `pnpm test tests/workspace`: 31 passando. `pnpm --filter @audry/auditoria test`: 7 passando. `pnpm --filter @audry/auditoria typecheck`: ok.
- `pnpm typecheck`: os 7 pacotes passam.
- `pnpm exec biome ci packages/auditoria tests/workspace .github`: sem erros. O `pnpm lint` da raiz falha só em `apps/web/src/lib/api-client.ts` e `apps/web/src/lib/messages.ts` (format), arquivos ainda não commitados de outra plan em andamento; fora do escopo desta plan.
- Critérios de aceite por grep: `pull_request_target` = 0; `test:db` = 1; `sha256sum` = 2; `export function selectEffectiveIfoodPlan` = 1.
- O YAML foi lido com o pacote `yaml` já presente no `node_modules` (script no scratchpad, sem dependência nova): sem erros de sintaxe, com os 6 jobs, os gatilhos e as permissions esperados.
- O passo de instalação do gitleaks foi simulado no Git Bash com `RUNNER_TEMP`/`GITHUB_PATH` falsos: download, `sha256sum -c` OK, extração só do binário `gitleaks` e a linha no `GITHUB_PATH`. Com um SHA errado, `sha256sum -c` sai com 1. O SHA-256 fixado foi conferido duas vezes: no `gitleaks_8.30.1_checksums.txt` do release e pelo hash do próprio arquivo baixado.
- `gitleaks git --redact --config .gitleaks.toml` em todo o histórico local (59 commits): nenhum vazamento, então o job `secrets` deve passar no primeiro push.
- `actionlint` não está instalado na máquina; não rodou (opcional na plan).
- **Pendente (human-check):** quando o dono fizer o primeiro push de `development`, a aba Actions precisa mostrar os 6 jobs verdes. O executor não faz push.

## Decisions Made

- Validação de data inclui o calendário (recusa `2026-02-30`): um dia que não existe viria de um bug de conversão e precisa falhar alto.
- Versão e SHA-256 do gitleaks ficam uma vez no `env:` do topo; o teste estrutural confere `GITLEAKS_VERSION: 8.30.1` e um SHA de 64 hex.
- O job `test` instala o mesmo gitleaks conferido e o põe no `PATH` (hand-off da 01-02 resolvido).
- Passos de setup repetidos em cada job (checkout, pnpm, node, install), sem âncoras YAML nem action composta. Repetir o setup é o padrão em workflows, e assim o primeiro push não depende de recurso novo do parser do GitHub nem de arquivo fora da plan.
- O job `secrets` extrai só o binário `gitleaks` na raiz do checkout e roda `./gitleaks git --redact -v --config .gitleaks.toml`, como manda a plan. O `gitleaks git` lê o histórico, não arquivos soltos.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] O job test instala o gitleaks conferido**
- **Found during:** Task 2 (hand-off em deferred-items.md, plan 01-02)
- **Issue:** com `CI` definido, `tests/hooks/gitleaks-hook.test.ts` falha se não achar o `gitleaks` no `PATH`; o `pnpm test` da CI ficaria vermelho.
- **Fix:** passo "Install verified gitleaks" no job `test`: baixa, confere com `sha256sum -c` e adiciona `$RUNNER_TEMP/gitleaks-bin` ao `GITHUB_PATH` antes do `pnpm test`. Coberto por um caso do `ci-workflow.test.ts`.
- **Files modified:** `.github/workflows/ci.yml`, `tests/workspace/ci-workflow.test.ts`
- **Commit:** `ec6145f`

**2. [Rule 1 - Bug] Ajustes do teste do workflow depois do RED**
- **Found during:** Task 2 (GREEN)
- **Issue:** (a) o comentário do cabeçalho do workflow citava `pull_request_target`, o que quebrava o critério `grep -c == 0`; (b) o teste procurava o nome literal `gitleaks_8.30.1_linux_x64.tar.gz`, mas o workflow monta o nome com `GITLEAKS_VERSION`.
- **Fix:** comentário reescrito; o teste agora confere `GITLEAKS_VERSION: 8.30.1` e o SHA-256 no `env:` do topo e, no job, a ordem `GITLEAKS_VERSION` → sufixo `_linux_x64.tar.gz` → `sha256sum -c` → `gitleaks git`.
- **Commit:** `ec6145f`

**3. [Plan detail] Commit RED separado**
- A plan cita só o commit `ci: ...`; como a tarefa é `tdd="true"`, o teste falhando entrou antes em `dd59c97` (`test(ci): ...`).

**Total deviations:** 3 (1 funcionalidade crítica, 1 bug, 1 de processo). Nenhuma dependência nova; nenhuma versão alterada.

## Issues Encountered

- `pnpm/action-setup` v6.1.1 é tag anotada: o SHA de `git ls-remote --refs` (`9bbca1e`) é o do objeto da tag. O SHA fixado é o do commit (`73e46992e05b19abd31f2f3c20e0e7370d762115`, de `refs/tags/v6.1.1^{}`). As tags de `actions/checkout` e `actions/setup-node` são leves (SHA da ref = SHA do commit).
- O README do `pnpm/action-setup` v6 indica `pnpm/setup` como sucessor. A plan pede `pnpm/action-setup`, que continua funcionando e lê o `packageManager` (pnpm 12) sem `version`. Trocar fica como sugestão futura.

## Deferred Issues

- `pnpm lint` da raiz: falhas de format só em `apps/web/src/lib/*.ts`, ainda não commitados por outra plan em andamento.
- Primeira execução real da CI (6 jobs verdes) depende do push do dono. Riscos que só a CI mostra: `supabase start` no Docker do runner (tempo de download das imagens dentro dos 20 min), o Chrome do runner para o `lhci` e o `render-png.test.ts`.

## Threat Flags

Nenhuma superfície nova além do `<threat_model>`: T-01-14 (actions por SHA, gitleaks por SHA-256, teste que falha sem SHA), T-01-15 (`contents: read`, `persist-credentials: false`, sem `pull_request_target`, sem `secrets.`) e T-01-SC (`--frozen-lockfile`, nenhum pacote novo) estão mitigadas e testadas.

## Known Stubs

Nenhum.

## Next Phase Readiness

- A plan 01-12 pode importar `selectEffectiveIfoodPlan` de `@audry/auditoria/effective-ifood-plan`.
- FUND-01 está provado localmente. FUND-02 tem o workflow e o teste estrutural, mas só fica provado com a primeira execução verde no GitHub (human-check). Por isso o requisito não foi marcado como concluído.

## Self-Check: PASSED

- 7/7 arquivos criados existem; commits 5909977, dd59c97 e ec6145f estão no histórico de HEAD.
