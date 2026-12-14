---
phase: 01-funda-o-conta-e-loja
verified: 2026-12-14T00:55:00Z
status: passed
score: 5/6 critérios de sucesso verificados (1 parcial); requisitos 16/18 satisfeitos (CONTA-03 e CONTA-04 parciais; 2 marcas a corrigir)
covered_files: [".github/workflows/ci.yml",".planning/phases/01-funda-o-conta-e-loja/01-01-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-01-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-02-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-02-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-03-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-03-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-04-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-04-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-05-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-05-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-06-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-06-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-07-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-07-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-08-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-08-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-09-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-09-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-10-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-10-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-11-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-11-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-12-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-12-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-13-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-13-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-14-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-14-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-15-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-15-SUMMARY.md",".planning/phases/01-funda-o-conta-e-loja/01-16-PLAN.md",".planning/phases/01-funda-o-conta-e-loja/01-16-SUMMARY.md","apps/api/src/app.ts","apps/api/src/modules/auth/application/refresh-session.ts","apps/api/src/modules/auth/domain/session-cookies.ts","apps/api/src/modules/auth/http/auth-rate-limits.ts","apps/api/src/shared/config.ts","apps/api/src/shared/http/protected-mutation.ts","apps/api/src/shared/http/require-origin.ts","apps/api/src/shared/http/security-headers.ts","apps/api/test/idor-route-registry.test.ts","apps/site/lighthouserc.json","apps/site/src/content/site.ts","apps/web/src/app/router.tsx","apps/web/src/features/auth/hooks/use-logout.ts","docs/manual/01-primeiros-passos.md","docs/operacao/teste-em-aparelhos.md","packages/db/test/isolation.integration.test.ts","scripts/hooks/pre-commit","supabase/config.toml","supabase/migrations/20261211130200_store_access_policies.sql","supabase/migrations/20261213120000_session_requires_live_refresh_token.sql"]
covered_digest: "v4:sha256:b4c0703c0c3120d2f813f2f180be68c8f662eedd713de9922cf07194b4d4c4e4"
behavior_unverified: 1
overrides_applied: 3
overrides:
  - must_have: "CONTA-04: refresh com rotação e reuse detection; sessão derrubada quando o reuso é detectado"
    reason: "Rotação, cookies HttpOnly, CSRF e Origin provados; a migration f6f9e12 derruba o access quando o GoTrue revoga a família e foi aplicada pelo dono no audry-dev (db push). Fica como risco residual aceito o replay do token imediatamente anterior, que o GoTrue não detecta; reavaliar antes de produção ou se o Supabase mudar o esquema de refresh."
    accepted_by: "owner (alexandrinoojr)"
    accepted_at: "2026-12-14T00:59:21Z"
  - must_have: "Critério 3: o dono entra por link mágico e chega ao passo 1 em até 2 toques no Android e no iPhone, inclusive com o PWA instalado"
    reason: "Supabase hospedado não permite editar os modelos de e-mail sem SMTP próprio; o caminho por e-mail está provado no stack local e o login com Google está provado nos 3 aparelhos. SMTP próprio adiado para antes do lançamento, rastreado em ROADMAP.md Phase 8 critério 6."
    accepted_by: "owner (alexandrinoojr)"
    accepted_at: "2026-12-14T00:56:06Z"
  - must_have: "CONTA-03: o mesmo e-mail verificado, entrando pelo Google e pelo link mágico, cai na mesma conta e na mesma loja"
    reason: "Uma conta por identidade Google provada (0 e-mails duplicados no audry-dev); o caminho Google + e-mail depende do SMTP próprio, adiado para antes do lançamento e rastreado em ROADMAP.md Phase 8 critério 6. Requisito fica Partial em REQUIREMENTS.md até lá."
    accepted_by: "owner (alexandrinoojr)"
    accepted_at: "2026-12-14T00:56:06Z"
gaps:
  - truth: "CONTA-04: refresh com rotação e reuse detection; sessão derrubada quando o reuso é detectado (requisito da fase, não satisfeito)"
    status: partial
    reason: "Rotação, cookies, CSRF e Origin estão provados. O reuso só é detectado com o token de duas gerações atrás (o GoTrue aceita o pai imediato do token ativo), e a migration que derruba o access no reuso (f6f9e12) não está no banco do audry-dev nem no origin (4 commits locais não enviados, CI não rodou sobre ela)."
    artifacts:
      - path: "supabase/migrations/20261213120000_session_requires_live_refresh_token.sql"
        issue: "Commitada localmente, não enviada ao GitHub (CI não rodou) nem aplicada no audry-dev (db push pendente do dono)"
      - path: "apps/api/src/modules/auth/application/refresh-session.ts"
        issue: "Depende do GoTrue para detectar reuso; replay do pai imediato não é detectado (limitação do GoTrue v2.199, deferred-items 01-06)"
    missing:
      - "Dono: git push da branch development e confirmar os 6 jobs da CI verdes sobre f6f9e12"
      - "Dono: pnpm exec supabase db push --remote --yes no audry-dev e rodar de novo a contagem esquema_novo = 0"
      - "Decisão do dono: aceitar como risco residual (override abaixo) o replay de uma geração atrás que o GoTrue não detecta, ou planejar mitigação própria (ex.: família de refresh controlada pela API)"
  - truth: "CONTA-03: o mesmo e-mail verificado, entrando pelo Google e pelo link mágico, cai na mesma conta e na mesma loja"
    status: partial
    reason: "REQUIREMENTS.md marca CONTA-03 como [x] Complete, mas o caminho Google + e-mail com o mesmo endereço nunca foi provado de ponta a ponta: o local não tem Google configurado e o dev hospedado não envia e-mail (sem SMTP próprio). Só está provado 'uma conta por identidade Google' (3 aparelhos, 0 e-mails duplicados). A marcação está desonesta."
    artifacts:
      - path: ".planning/REQUIREMENTS.md"
        issue: "CONTA-03 marcado [x] e 'Complete' na tabela de rastreio sem prova"
    missing:
      - "Desmarcar CONTA-03 ([ ] e 'Pending' na tabela) até a seção CONTA-03 do roteiro rodar nas duas ordens"
      - "SMTP próprio no audry-dev (Resend/SES) + modelos pt-BR de supabase/templates/, depois rodar a seção CONTA-03 e link-por-email de docs/operacao/teste-em-aparelhos.md"
  - truth: "Critério 3: o dono entra por link mágico e chega ao passo 1 em até 2 toques no Android e no iPhone, inclusive com o PWA instalado"
    status: partial
    reason: "O link mágico e o código de 6 dígitos estão provados só no stack local (smoke auth/web-login com Mailpit). No dev hospedado o e-mail não chega no formato do app (decisão do dono: sem SMTP próprio). O caminho por e-mail nunca rodou num celular, nem o código dentro do app instalado do iPhone."
    artifacts:
      - path: "supabase/templates/"
        issue: "Modelos pt-BR não aplicáveis no projeto hospedado sem SMTP próprio"
    missing:
      - "SMTP próprio no audry-dev e rodar as seções CONTA-01-* (parte de e-mail) e link-por-email do roteiro"
behavior_unverified_items:
  - truth: "O mesmo e-mail pelos caminhos Google e link mágico cai na mesma conta (vínculo automático de identidades do Supabase Auth)"
    test: "Seção CONTA-03 de docs/operacao/teste-em-aparelhos.md nas duas ordens (Google primeiro, depois e-mail; e o contrário com outro endereço)"
    expected: "auth.users com 1 linha por e-mail e auth.identities com 2 provedores no mesmo usuário; o app abre a mesma loja"
    why_human: "Depende do comportamento do GoTrue hospedado com Google + SMTP; nenhum ambiente atual tem os dois caminhos ligados"
human_verification:
  - test: "WINDOWS #8 (01-13): em 320 px abrir /cadastro/3, Adicionar promoção, conferir chips e depois cadastrar 4 promoções"
    expected: "Chips quebram linha sem rolagem horizontal, 48x48 px; a lista rola com a página"
    why_human: "Layout visual; registrado como open em .planning/WINDOWS.md"
  - test: "WINDOWS #9 (01-14): app em 320, 768 e 1280 px, navegar entre Início e Minha loja e sair pelo menu de cada largura"
    expected: "TabBar no celular, menu lateral a partir de 768 px, sem rolagem horizontal, nome longo com reticências, sair volta ao login com 'Você saiu da conta.'"
    why_human: "Layout visual; registrado como open em .planning/WINDOWS.md"
  - test: "Google no app instalado (PWA) do Android"
    expected: "O Google volta para o app instalado já com a sessão; Sair funciona"
    why_human: "O roteiro só cobre o Chrome do Android; CONTA-01 diz 'inclusive com o PWA instalado' e o PWA foi provado só no iPhone"
  - test: "Landing em 320/768/1280 px e com 'reduzir movimento' ligado (human-check das plans 01-04 e 01-07)"
    expected: "Sem rolagem horizontal; Entrar no canto superior direito; com movimento reduzido nada se mexe e os estados finais de A1-A3 aparecem"
    why_human: "Visual; os testes estruturais e o Lighthouse da CI passam, mas não há registro de conferência visual na fase"
---

# Fase 1: Fundação + Conta e loja — Relatório de verificação

**Objetivo da fase:** O dono entra sem senha, cadastra a loja em 3 passos e usa um app seguro em que nenhuma loja enxerga os dados de outra, sobre um monorepo com testes e CI que travam regressões.
**Verificado em:** 2026-12-14T00:55:00Z (HEAD local e422c3e; origin/development em ad739c6)
**Status:** gaps_found
**Re-verificação:** Não (verificação inicial)

> **Nota sobre o modo MVP:** a ROADMAP marca a fase como `mode: mvp`, mas o objetivo não está no formato "As a …, I want to …, so that …" (`user-story.validate` → `valid: false`). O orquestrador pediu a verificação mesmo assim. A tabela "Cobertura do fluxo do usuário" abaixo usa o objetivo em pt-BR como história.

## Cobertura do fluxo do usuário

| Passo | Esperado | Evidência | Status |
|---|---|---|---|
| Visitante abre a landing e toca em "Entrar" | Landing completa; Entrar no topo leva a `/entrar` | GET no `audry-site-dev`: 11 seções (dor, como funciona, achados, recuperação, lucro, app, planos, garantia, FAQ), 7 links para `audry-dev…/entrar`, CSP sem inline | VERIFICADO |
| Dono entra sem senha (Google) | Google como botão principal; volta logado no Android, Safari e PWA do iPhone | Bundle hospedado com "Entrar com Google"; teste em aparelho do dono (01-16-SUMMARY) | VERIFICADO (humano) |
| Dono entra sem senha (link/código por e-mail) | Link de 1 h, resposta genérica, 5/h | Código + testes + smoke local com Mailpit; no hospedado não funciona (sem SMTP) | PARCIAL |
| Cadastra a loja em 3 passos | Loja, plano do iFood, promoções; perfil/loja/vínculo numa transação | `POST /onboarding`, `PUT ifood-plan`, `campaigns`, `onboarding/complete`; `test:db` 62/62; cadastro feito no aparelho | VERIFICADO |
| Usa um app seguro, sem ver outra loja | RLS em 100%, 404 em ID alheio, teste na CI | `isolation`, `rls-catalog`, `campaigns`/`ifood-plans` A→B; `idor-route-registry`; job `database` verde | VERIFICADO |
| Sai da conta | Sessão invalidada no servidor, cache limpo | `useLogout` (`queryClient.clear`, CSRF em memória), logout `scope=local` + `is_session_active`; aparelhos OK | VERIFICADO |
| Monorepo com testes e CI que travam regressão | `pnpm test` em todos os pacotes; CI 6 jobs | `pnpm test` 104 arquivos/1080 testes; CI run 49185796095 com 6 jobs verdes (via `gh`) | VERIFICADO |

## Atingimento do objetivo

### Critérios de sucesso (contrato da ROADMAP)

| # | Critério | Status | Evidência |
|---|---|---|---|
| 1 | `pnpm test` roda apps/web, apps/api, packages/auditoria, packages/db; CI em push/PR para development e main (lint, typecheck, testes, gitleaks, migrations + isolamento); gitleaks bloqueia no pre-commit | VERIFICADO | `vitest.config.ts` com `projects` dos 8 pacotes; `pnpm test` agora: 104 arquivos, 1080 passando, 1 pulado; `.github/workflows/ci.yml` com `push`/`pull_request` para `[development, main]` e jobs lint/typecheck/test/secrets/database/site; `gh run view 49185796095`: 6 jobs `success` (commit ad739c6); `.git/hooks/pre-commit` roda `gitleaks git --pre-commit --staged` e falha fechado sem o binário; `tests/hooks/gitleaks-hook.test.ts` passa; prova manual na máquina do dono (01-16). Ressalva: os 4 commits locais (f0262a4..e422c3e, incluindo a migration f6f9e12) ainda não passaram pela CI |
| 2 | API recusa sem env; headers + `no-store` em `/api/*`; app com `_headers` e CSP; sessão só em cookies HttpOnly/Secure/Strict (`__Host-` acesso, `__Secure-` com Path no refresh); navegador nunca vê token; mutação sem CSRF ou Origin fora da allowlist é recusada | VERIFICADO | `requireValidConfig` antes de toda rota (500 `CONFIG_INVALID`, também na /health); `security-headers.test.ts`, `health.test.ts`; GET hospedado em `/api/v1/health`: `Cache-Control: no-store`, HSTS, CSP `default-src 'none'`, XFO DENY, nosniff; `/` hospedado com CSP `script-src 'self'` e headers do `_headers`; `session-cookies.ts` (`prefix: 'host'`/`'secure'`, `REFRESH_COOKIE_PATH`); `protectedMutation` = Origin → JSON → sessão → CSRF em todas as 9 mutações com sessão; `csrf-origin.test.ts` (sem Origin 403, sem CSRF 403, CSRF de outra sessão 403); bundle hospedado sem `localStorage` |
| 3 | Entra com Google ou link mágico (1 h, genérico, 5/h por e-mail e IP) e chega ao passo 1 em até 2 toques no Android e no iPhone, inclusive com PWA; mesmo e-mail pelos dois caminhos = mesma conta; sai em qualquer tela, sessão invalidada, cache limpo; artigo 1 cobre | PARCIAL | Google: VERIFICADO pelo dono no Chrome do Android, Safari do iPhone e PWA do iPhone. Link/código: `otp_expiry = 3600` (local), `AUTH_RATE_LIMITS` 5/h por e-mail e IP, resposta 202 genérica, smoke local; **não funciona no dev hospedado** (sem SMTP). Mesma conta pelos dois caminhos: **nunca provado** (PRESENT_BEHAVIOR_UNVERIFIED). Sair: `SignOutButton` na casca (SideMenu, AccountSheet) e no `OnboardingHeader`; aparelhos OK. Artigo 1: `docs/manual/01-primeiros-passos.md` cobre Google, link, código e sair; publicado em `/ajuda/01-primeiros-passos` (200) |
| 4 | Onboarding: loja, cidade, cardápio, canais; plano (Básico/Entrega) com comissão e promoções; rota cria perfil, loja e vínculo; edita em "Minha loja"; artigos 2 e 3 publicados | VERIFICADO | Rotas `onboarding`, `ifood-plan`, `campaigns`, `settings`, `onboarding/complete`; sem trigger nas 7 migrations; `test:db` (onboarding, ifood-plans, campaigns, store-profile) 62/62; `MyStorePage` com seções de plano e promoções; onboarding feito no aparelho; `/ajuda/02-plano-do-ifood` e `/ajuda/03-promocoes` respondem 200 no site hospedado |
| 5 | Loja A não lê, altera nem apaga dados da loja B (RLS em 100%, 404 em ID alheio), provado por teste que roda na CI | VERIFICADO | 6 tabelas com `ENABLE ROW LEVEL SECURITY` e políticas para `audry_app`; `rls-catalog.integration.test.ts` (toda tabela de public com RLS, nenhum `USING (true)`, `audry_app` sem BYPASSRLS); `isolation`, `ifood-plans` e `campaigns` com casos A→B de leitura, escrita, update, delete e WITH CHECK; `idor-route-registry.test.ts` varre toda rota com `:storeId` e exige 404; job `database` da CI verde; `pnpm test:db` agora: 9 arquivos, 62 passando |
| 6 | Landing estática `apps/site` com animações HTML/CSS (dados fictícios, `prefers-reduced-motion`), planos com "15 dias grátis, sem cartão" e garantia, "Entrar" no canto superior direito; Lighthouse ≥ 90 em desempenho e acessibilidade; textos aprovados pelo dono | VERIFICADO | Landing hospedada: header com "Entrar" à direita, planos Grátis / Essencial R$ 59 / Pro R$ 99 lidos de `apps/site/src/content/site.ts`, "15 dias grátis, sem cartão", seção "Garantia Audry", OG + sitemap; `animations.css` com `prefers-reduced-motion`; `lighthouserc.json` com `minScore 0.9` nos dois, rodado no job `site` (verde); aprovação dos textos registrada em 01-07-SUMMARY (D-17, 2026-12-11) |

**Placar:** 5/6 critérios verificados, 1 parcial (critério 3), 1 verdade com comportamento não verificado (mesma conta pelos dois caminhos). Nos requisitos, 16/18 satisfeitos, com CONTA-03 e CONTA-04 parciais (ver abaixo).

### Artefatos principais

| Artefato | Esperado | Status | Detalhes |
|---|---|---|---|
| `vitest.config.ts` + `*/vitest.config.ts` | `pnpm test` em todos os pacotes | VERIFICADO | 8 projetos; 104 arquivos de teste |
| `.github/workflows/ci.yml` | 6 jobs em push/PR | VERIFICADO | Actions por SHA, gitleaks com SHA-256, `contents: read` |
| `scripts/hooks/pre-commit` + `scripts/install-git-hooks.mjs` | gitleaks no pre-commit | VERIFICADO | instalado em `.git/hooks/pre-commit`, encadeado pelo hook global |
| `apps/api/src/shared/config.ts` | Zod, falha fechada | VERIFICADO | 8 chaves obrigatórias; só nomes no log |
| `apps/api/src/shared/http/security-headers.ts` | headers + no-store | VERIFICADO | conferido no hospedado |
| `apps/api/src/modules/auth/**` | Google PKCE, código, link, refresh, logout | VERIFICADO (com a ressalva do CONTA-04) | 26 arquivos, sem stubs |
| `supabase/migrations/*.sql` | 6 tabelas com RLS, sem trigger | VERIFICADO | 7 migrations; a 7ª não está no hospedado |
| `apps/web/src/**` | login, cadastro 3 passos, Início, Minha loja, sair | VERIFICADO | sem `supabase-js` nem Web Storage |
| `apps/site/**` | landing + /ajuda | VERIFICADO | site hospedado é de build anterior (artigos sem os prints da 01-16, "Atualizado em 12/12/2026") |
| `docs/manual/01..03` | artigos 1-3 com prints fictícios | VERIFICADO | 9 PNGs; `tests/docs/manual-articles.test.ts` |
| `docs/operacao/teste-em-aparelhos.md` | roteiro repetível | VERIFICADO | 7 seções; testado por `device-test-guide.test.ts` |

### Verificação de ligações

| De | Para | Via | Status |
|---|---|---|---|
| Rotas de mutação | CSRF + Origin + sessão | `...protectedMutation` | LIGADO (9/9 rotas com sessão) |
| Rotas pré-login (`/email-code`, `/verify`, `/magic-link/confirm`, `/refresh`) | Origin + `X-Audry-Client` + limite DO | `requireOrigin, requireWebClient, limitBy` | LIGADO (sem CSRF por desenho: ainda não há sessão) |
| `requireSession` | `private.is_session_active` | JWKS + consulta como `audry_app` | LIGADO (versão nova só no local) |
| Rotas de loja | RLS | `packages/db` com `storeId` + `private.is_store_member()` | LIGADO |
| `useLogout` | `POST /auth/logout` → `queryClient.clear()` | TanStack Query | LIGADO |
| Landing "Entrar" | `audry-dev…/entrar` | `href` gerado de `PUBLIC_APP_URL` | LIGADO (hospedado) |
| Worker | Postgres via Hyperdrive | binding `HYPERDRIVE` (sem cache) | LIGADO (loja criada e lida no aparelho) |

### Verificações de comportamento

| Comportamento | Comando | Resultado | Status |
|---|---|---|---|
| Suíte inteira | `pnpm test` | 104 arquivos, 1080 passando, 1 pulado, exit 0 | PASSA |
| Banco + isolamento | `pnpm test:db` (Supabase local) | 9 arquivos, 62 passando, exit 0 | PASSA |
| Lint | `pnpm lint` | 476 arquivos, exit 0 | PASSA |
| Tipos | `pnpm typecheck` | 7 pacotes, exit 0 | PASSA |
| Headers da API hospedada | `curl -D - …/api/v1/health` | 200, `no-store`, CSP, HSTS, XFO | PASSA |
| CSP do app hospedado | `curl -D - …/` | CSP `script-src 'self'`, sem inline | PASSA |
| Sem sessão no hospedado | `curl …/api/v1/me`, `…/stores/<uuid>` | 401 `UNAUTHENTICATED` com traceId | PASSA |
| CI no GitHub | `gh run view 49185796095` | 6 jobs `success` | PASSA |
| Reuso de refresh derruba o access | `session-status.integration.test.ts` | passa no local | PASSA (local) / não aplicado no hospedado |

### Execução de probes

Nenhum probe `scripts/*/tests/probe-*.sh` declarado nas plans da fase. Os smokes (`smoke:local`, `smoke:remote`) precisam de servidor e não foram rodados nesta verificação.

### Cobertura dos requisitos

| Requisito | Descrição (resumo) | Status | Evidência | Marca no REQUIREMENTS.md |
|---|---|---|---|---|
| FUND-01 | `pnpm test` em todos os pacotes | SATISFEITO | 1080 testes, 8 projetos | [x] honesta |
| FUND-02 | CI lint/typecheck/testes/gitleaks/banco | SATISFEITO | 6 jobs verdes (ad739c6) | [x] honesta |
| FUND-03 | gitleaks no pre-commit | SATISFEITO | hook + teste + prova do dono | [x] honesta |
| FUND-04 | env validada com Zod, falha fechada | SATISFEITO | `config.ts`, `security-headers.test.ts` (500 com no-store) | [x] honesta |
| FUND-05 | headers + no-store; `_headers` e CSP | SATISFEITO | conferido no hospedado | [x] honesta |
| SITE-01 | landing completa e "Entrar" levando ao login com Google ou link | SATISFEITO | 9 seções exigidas no hospedado; `/entrar` com Google e "Receber link por e-mail" | **[ ] desatualizada**: o motivo registrado na 01-07 ("a tela de login ainda não existe") caiu na 01-09. Marcar Complete (o envio do e-mail no hospedado é escopo do CONTA-02) |
| SITE-02 | animações CSS, `prefers-reduced-motion`, sem inline | SATISFEITO | `animations.css`, `csp-lint` no job `site` | [x] honesta |
| SITE-03 | planos 0/59/99, 15 dias, garantia, arquivo de conteúdo, aprovado | SATISFEITO | `site.ts`; D-17 | [x] honesta |
| SITE-04 | `apps/site` estático, SEO, Lighthouse ≥ 90 | SATISFEITO | OG, sitemap, lhci verde | [x] honesta |
| CONTA-01 | Google até o passo 1 em 2 toques, Android e iPhone, inclusive PWA | SATISFEITO (humano) | aparelhos do dono; PWA provado só no iPhone | [x] aceitável; Android instalado não testado |
| CONTA-02 | link mágico 1 h, genérico, 5/h e-mail e IP | SATISFEITO só no local | testes + smoke com Mailpit; hospedado sem SMTP | [x] aceitável **com nota "só local"**; não vale para o ambiente hospedado |
| CONTA-03 | mesmo e-mail Google + link = mesma conta e loja | PARCIAL | só "uma conta por identidade Google" provado | **[x] desonesta**: desmarcar até a seção CONTA-03 rodar com SMTP |
| CONTA-04 | cookies, 15 min, rotação + reuse detection, CSRF + Origin | PARCIAL | tudo provado menos reuso do pai imediato; fix não aplicado no hospedado | [ ] Pending honesta |
| CONTA-05 | sair em qualquer tela, sessão invalidada, cache limpo | SATISFEITO | código + testes + aparelhos | [x] honesta |
| CONTA-06 | onboarding cria perfil, loja e vínculo sem trigger | SATISFEITO | `test:db` onboarding; sem trigger | [x] honesta |
| CONTA-07 | plano do iFood + comissão, editável em Minha loja | SATISFEITO | rotas + `ifood-plans` test:db + smoke `plan` | [x] honesta |
| CONTA-08 | promoções no cadastro e em Minha loja | SATISFEITO | rotas + `campaigns` test:db | [x] honesta |
| CONTA-12 | RLS em 100%, 404 em ID alheio, teste A→B | SATISFEITO | `isolation`, `rls-catalog`, `idor-route-registry`, job `database` | [x] honesta |

Requisitos órfãos: nenhum. Os 18 IDs da fase aparecem nas plans.

### Antipadrões encontrados

| Arquivo | Linha | Padrão | Severidade | Impacto |
|---|---|---|---|---|
| (código da fase) | — | `TBD`/`FIXME`/`XXX`/`TODO`/placeholder | nenhum | — |
| `.planning/REQUIREMENTS.md` | 30, 175 | CONTA-03 marcado Complete sem prova | Aviso (vira lacuna) | rastreio enganoso |
| `.planning/REQUIREMENTS.md` | 20, 182 | SITE-01 Pending apesar de satisfeito | Info | rastreio desatualizado |
| `.planning/phases/01-…/01-VALIDATION.md` | 44-64 | todas as linhas ainda "⬜ pending", `nyquist_compliant` não atualizado | Info | documento de validação nunca fechado |
| `.planning/WINDOWS.md` | 3 | `open_count: 2` (itens #8 e #9, human-checks de layout) | Aviso | bloqueia `/gsd-ship` se `windows_enforce` estiver ligado |
| `audry-site-dev` hospedado | — | build anterior à 01-16 (artigos sem prints) | Info | o site no ar não reflete o HEAD |
| branch `development` | — | 4 commits à frente do origin, incluindo migration de segurança | Aviso | CI não validou f6f9e12 |

### Verificação humana necessária

1. **WINDOWS #8 — chips das promoções em 320 px.** Abrir `/cadastro/3`, Adicionar promoção, conferir os dias e cadastrar 4 promoções. Esperado: chips quebram linha, 48x48, sem rolagem horizontal.
2. **WINDOWS #9 — casca do app em 320/768/1280 px.** Navegar Início e Minha loja e sair pelo menu de cada largura. Esperado: TabBar no celular, menu lateral a partir de 768 px, sem rolagem horizontal.
3. **Google no PWA instalado do Android.** O CONTA-01 pede "inclusive com o PWA instalado"; só o iPhone foi testado instalado.
4. **Landing visual em 320 px e com movimento reduzido** (human-checks das plans 01-04 e 01-07).
5. **CONTA-03 nas duas ordens e link-por-email** — dependem do SMTP próprio (também listados como lacunas).

### Resumo das lacunas

A fundação está sólida e conferida no código, nos testes e no ambiente hospedado. Monorepo, CI verde, headers, CSP, cookies, CSRF, Origin, isolamento por RLS, onboarding em 3 passos, landing e manual 1 a 3 estão provados. O que impede `passed` vem de duas causas:

1. **Sem SMTP próprio no dev hospedado** (decisão do dono). O caminho por e-mail (CONTA-02 no hospedado e critério 3) e a prova de conta única Google + e-mail (CONTA-03) ficam sem prova fora do local. O CONTA-03 está marcado `[x]` sem prova, e isso precisa ser corrigido no REQUIREMENTS.md. Nenhuma fase posterior da ROADMAP cobre o SMTP, então não há adiamento formal: ou entra numa plan de lacuna desta fase, ou o dono registra um override.
2. **CONTA-04 (reuso de refresh)** segue parcial. A correção f6f9e12 existe só localmente: não foi enviada (sem CI) nem aplicada no `audry-dev`. O replay de uma geração atrás é uma limitação do GoTrue que precisa de decisão do dono: aceitar o risco ou mitigar.

Se o dono quiser aceitar o replay do pai imediato como risco residual, depois do push e do `db push`, adicionar ao frontmatter:

```yaml
overrides:
  - must_have: "CONTA-04: refresh com rotação e reuse detection"
    reason: "Rotação e detecção de reuso (duas gerações) do GoTrue + is_session_active exigindo refresh não revogado (f6f9e12, aplicada no audry-dev). O replay do pai imediato é limitação do GoTrue v2.199, mitigada pelo access de 15 min e pelos cookies HttpOnly/Strict com Path restrito."
    accepted_by: "<dono>"
    accepted_at: "<ISO>"
```

---

_Verificado em: 2026-12-14T00:55:00Z_
_Verificador: Claude (gsd-verifier)_
