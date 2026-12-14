---
phase: 01-funda-o-conta-e-loja
plan: 15
subsystem: deploy, infra
tags: [deploy, cloudflare-workers, workers-dev, hyperdrive, smoke-remote, supabase-hosted]
status: complete
requires:
  - 01-14 (casca do app, manifesto, telas de erro)
  - 01-05 (CI e csp-lint)
  - 01-10 (guia do dono docs/operacao/ambiente-de-dev.md)
provides:
  - env.dev em apps/api/wrangler.jsonc (Worker audry-dev, app + /api/* na mesma origem)
  - apps/site/wrangler.jsonc (Worker audry-site-dev, só assets)
  - scripts/deploy-dev.mjs (--dry-run, --check) e scripts/lib/dev-targets.mjs (readDevTargets)
  - scripts/smoke-remote.mjs (--from-config) e script smoke:remote
  - ambiente de dev publicado em https://audry-dev.appaudry.workers.dev e https://audry-site-dev.appaudry.workers.dev
affects:
  - 01-16 (teste em Android/iPhone do CONTA-01, decisão do reuso de refresh, revisão de segurança)
tech-stack:
  added: []
  patterns:
    - trava de alvo antes da rede (readDevTargets recusa SUBDOMINIO, REF e id zerado)
    - deploy e smoke sem telemetria nem checagem de versão (ASTRO_TELEMETRY_DISABLED, WRANGLER_SEND_METRICS, WRANGLER_HIDE_BANNER)
    - smoke remoto só com GETs sem cookie, reaproveitando as checagens do smoke local
key-files:
  created:
    - apps/site/wrangler.jsonc
    - scripts/deploy-dev.mjs
    - scripts/smoke-remote.mjs
    - scripts/lib/dev-targets.mjs
    - tests/deploy/dev-config.test.ts
    - tests/deploy/dev-targets.test.ts
    - tests/deploy/deploy-dev.test.ts
    - tests/deploy/smoke-remote.test.ts
  modified:
    - apps/api/wrangler.jsonc
    - apps/api/worker-configuration.d.ts
    - scripts/smoke-local.mjs
    - package.json
    - docs/operacao/ambiente-de-dev.md
decisions:
  - "01-15: dev publicado em dois Workers workers.dev (audry-dev com app + API, audry-site-dev só assets); o site de dev é derivado do app (audry-dev.X → audry-site-dev.X)"
  - "01-15: Hyperdrive do audry-dev pelo session pooler do Supabase (porta 5432, usuário audry_app.<ref>), cache desligado; a conexão direta é só IPv6"
  - "01-15 (dono): o Supabase hospedado não deixa editar modelos de e-mail sem SMTP próprio; o dev é testado só com Google e o SMTP próprio entra antes do lançamento público"
metrics:
  duration: 2 sessions (task 1 ~25min; task 3 ~15min após o checkpoint do dono)
  completed: 2026-12-13
actuals:
  tokens: 11000
  tasks: 3
  commits: 4
commits: 4
plan_head_before: 390bf925fe8d66ab452dfac927e3165e61056927
plan_head_after: 97e0072edf78a2c6d434efdd13bcad5b75d6cbcb
---

# Phase 01 Plan 15: Deploy do dev Summary

Ambiente de dev no ar em dois Workers `workers.dev` ligados ao projeto Supabase `audry-dev`, com deploy travado contra alvos de exemplo, Hyperdrive sem cache e um smoke remoto que prova CSP, HSTS, `no-store`, o 302 do Google e o `noindex` do site.

## URLs do dev

- App + API: https://audry-dev.appaudry.workers.dev
- Site: https://audry-site-dev.appaudry.workers.dev

## Tarefas

| # | Tarefa | Commit |
|---|--------|--------|
| 1 (tracer) | Config `env.dev`, `deploy-dev.mjs`, `smoke-remote.mjs`, `dev-targets.mjs` e testes | 3a44ae1 |
| 2 | [BLOCKING] Dono criou contas, segredos, Hyperdrive e aplicou as 6 migrations (`db push`) | (checkpoint do dono) |
| 3 | Alvos reais no `env.dev`, tipos regenerados, deploy e smoke remoto | 4093932 |
| — | Guia do dono atualizado (limite de modelos de e-mail, session pooler, passos de deploy) | 97e0072 |

O `commits: 4` medido inclui `43f28fa` (`docs(01-05): record first green CI run`), feito pelo orquestrador entre a tarefa 1 e a 3. Esta plan tem 3 commits próprios mais o commit de docs final.

## Verificação

- Tracer: `node scripts/deploy-dev.mjs --dry-run` sai com 0. Os dois Workers montam e o wrangler lista os bindings do `audry-dev`.
- Com os valores de exemplo, `node scripts/deploy-dev.mjs` e `--check` saem com 1 antes de qualquer rede e listam SUBDOMINIO, REF e o id zerado. Depois de pôr os valores reais, `--check` sai com 0.
- `pnpm deploy:dev` sai com 0 e publica `audry-dev` (versão ec730623) e `audry-site-dev` (versão 3c8fd4e0).
- `node scripts/smoke-remote.mjs --from-config` passa nas 9 checagens: r1 a r3 (CSP sem inline e HSTS em `/`, `/cadastro/1` e no manifesto), r4 (health com `no-store`, nosniff e HSTS), r5 (404 JSON com `no-store`), r6 (302 para `https://<ref>.supabase.co/auth/v1/authorize` com `redirect_to` no callback do APP_ORIGIN e cookie `__Host-audry-flow` Lax), e s1 a s3 (site com CSP, `X-Robots-Tag: noindex`, `robots.txt` com `Disallow: /` e `/ajuda/01-primeiros-passos`).
- Checagem extra feita só com GETs: o authorize do Supabase redireciona para `accounts.google.com`, então o provedor Google está ligado.
- `wrangler hyperdrive get` mostra `caching.disabled: true`, origem no session pooler de sa-east-1 e usuário `audry_app.<ref>`.
- `pnpm test` passa 1036 testes (1 pulado) e `tests/deploy` passa 40/40. `pnpm lint` e `pnpm typecheck` estão verdes. O gitleaks não achou vazamento em nenhum commit.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Sem duplicação] As checagens do smoke local foram reaproveitadas**
- **Found during:** Task 1
- **Issue:** o smoke remoto repetiria `checkAppShell`, `checkHealth`, `checkApiNotFound` e `checkManifest`.
- **Fix:** essas quatro funções passaram a ser exportadas por `scripts/smoke-local.mjs`, que não está no `files_modified` da plan.
- **Commit:** 3a44ae1

**2. [Rule 2 - Testes] Dois arquivos de teste além dos previstos**
- `tests/deploy/deploy-dev.test.ts` e `tests/deploy/smoke-remote.test.ts` cobrem as funções puras novas, como pede o CLAUDE.md.
- **Commit:** 3a44ae1

**3. [Rule 2 - Segurança] Validação de formato no `readDevTargets`**
- Além dos valores de exemplo, recusa APP_ORIGIN, SUPABASE_URL e id do Hyperdrive mal formados, e ALLOWED_ORIGINS diferente do APP_ORIGIN.
- O deploy e o smoke rodam sem telemetria do Astro e do wrangler e sem a checagem de versão no npm.
- **Commit:** 3a44ae1

**4. [Rule 1 - Bug] Fim de linha CRLF no `wrangler.jsonc`**
- Uma edição de comentário feita por script deixou o arquivo com CRLF e o `biome ci` falhou. O `biome format` corrigiu antes do commit 4093932.

**5. [Decisão do dono] Login por e-mail fora do dev hospedado**
- O Supabase hospedado não deixa editar modelos de e-mail sem SMTP próprio. O dono escolheu testar o dev só com Google.
- O smoke remoto não depende de e-mail, e o SMTP próprio ficou registrado como pendência antes do lançamento (`deferred-items.md`, seção 01-15).
- A verificação humana da tarefa 3 ("pedir o link por e-mail no celular") **não foi feita** e não é possível no dev atual.

## Auth gates

Nenhum durante a execução. O login do wrangler (OAuth) e do Supabase CLI foi feito pelo dono na tarefa 2.

## Requirements

- FUND-05: já marcado. Agora também provado no ambiente hospedado (headers do `/api/*` e `_headers` com a CSP no Worker).
- CONTA-01: **segue pendente**. Só o início do fluxo do Google está provado no dev. O login real no Android e no iPhone, inclusive com o PWA, é da plan 01-16.
- CONTA-02: já marcado, com prova local (Mailpit). No dev hospedado não funciona até haver SMTP próprio (pendência registrada).

## Known Stubs

Nenhum stub de código. Pendências registradas em `deferred-items.md` (seção 01-15):
- SMTP próprio e modelos pt-BR no Supabase hospedado.
- Decisão do reuso de refresh, que depende de contagens em `auth.sessions` depois do primeiro login real.
- Banco pelo Hyperdrive ainda não exercitado por uma sessão real.

## Threat Flags

Nenhuma superfície nova além do modelo de ameaças. As mitigações T-01-51 a T-01-55 foram aplicadas e conferidas:
- T-01-51: só nomes de segredo no repositório; `dev-config.test.ts` procura padrões de chave.
- T-01-52: `redirect_to` conferido pelo smoke.
- T-01-53: cache do Hyperdrive desligado.
- T-01-54: `noindex` e `robots.txt` conferidos.
- T-01-55: trava de alvos antes da rede.

## New UI copy

Nenhuma. As mensagens novas estão só nos scripts de terminal e no guia do dono (`docs/operacao/ambiente-de-dev.md`).

## Memória

Entrada `infra-deploy` criada: "Deploy de dev: dois Workers em workers.dev, segredos por wrangler secret, Hyperdrive sem cache por causa da RLS" (nomes, comandos e regras, sem valores).

## Self-Check: PASSED

Arquivos criados e commits 3a44ae1, 4093932 e 97e0072 conferidos no HEAD.
