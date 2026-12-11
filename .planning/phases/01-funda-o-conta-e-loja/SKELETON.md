# Walking Skeleton — Audry

**Phase:** 1
**Generated:** 2026-12-11

## Capability Proven End-to-End

Um dono de delivery entra na Audry com o código de 6 dígitos do e-mail, informa a loja no passo 1 do cadastro e vê o nome da loja na tela Início, com o app e a API servidos pelo mesmo Cloudflare Worker e os dados gravados no Postgres com RLS, provado por `pnpm smoke:local --flow skeleton` (local) e pelo smoke remoto no ambiente de dev (`*.workers.dev`).

Construção em fatias (cada plan começa por um tracer):

| Fatia | Plan | O que fica provado |
|-------|------|--------------------|
| Worker único (app + `/api/v1/health`, config que falha fechada, headers) | 01-02 | Arquitetura de borda e suposição A3 (`_headers` no fallback do SPA) |
| Loja isolada no banco (migrations, `withUserTx`, RLS `TO audry_app`) | 01-03 | Leitura e escrita reais com isolamento entre lojas |
| Sessão no Worker (código do e-mail → cookies → `/api/v1/me`) | 01-06 | BFF de autenticação contra o Supabase Auth local |
| Passo 1 → Início (formulário → `POST /api/v1/onboarding` → Início com o nome) | 01-11 | Interação real de UI ligada à API e ao banco |
| Deploy de dev | 01-15 | O mesmo caminho na internet |

## Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Monorepo | pnpm 12 workspaces: `apps/api`, `apps/web`, `apps/site`, `packages/auditoria`, `packages/db`, `packages/contracts`, `packages/brand-tokens`; versões exatas e lockfile versionado | ADR-001; `contracts` evita duplicar as regras Zod entre web e API (D-02) e `brand-tokens` é a fonte única do tema café |
| Linguagem e qualidade | TypeScript 6.0.3 `strict` (o 7.x não tem API JS), Biome 2.6.10 (lint e format), Vitest 5 com `test.projects` na raiz | RESEARCH (descobertas 10 e 11); um comando `pnpm test` |
| API | Hono 5 num Cloudflare Worker; `createApp(deps)` com injeção de dependências; módulos `apps/api/src/modules/<modulo>/{http,application,domain,infra}`; testes em Node com `app.request()` e fakes nomeados | Skill `backend` §0; testes rápidos sem runtime do Worker |
| Hospedagem do app | Um único Worker com Workers Static Assets serve o SPA e `/api/*` (`run_worker_first: ["/api/*"]`), na mesma origem, sem CORS | D-12; adendo da ADR-001 (Pages fica fora) |
| Landing | Astro 7 estático em `apps/site`, num segundo Worker só de assets | D-14; Lighthouse ≥ 90 sem JS de terceiros |
| Dados | Supabase Postgres via Hyperdrive (`--caching-disabled`), driver `pg`, papel `audry_app` sem `BYPASSRLS`, políticas `TO audry_app`, `set_config('request.jwt.claims', …, true)` por transação (`withUserTx`), UUID da loja gerado no app | ADR-001 (adendo BFF); RESEARCH Pattern 5 |
| Auth | Worker como BFF sobre a API REST do GoTrue (`AuthGateway` próprio, sem `@supabase/ssr`), Google com PKCE e link mágico com código de 6 dígitos; JWT validado por JWKS (ES256) com `jose`; sessão ativa conferida por `private.is_session_active` | RESEARCH Pattern 1 e 3; decisões 4 e 7 do dono |
| Sessão e CSRF | Cookies `__Host-audry-at` (acesso, 900 s), `__Secure-audry-rt` (refresh, `Path=/api/v1/auth/refresh`), `__Host-audry-flow` (PKCE, `Lax`, 600 s); CSRF por HMAC ligado ao `session_id` em `X-CSRF-Token` + `Origin` na allowlist | Decisão 1 do dono (desvio de CONTA-04 registrado); `hono/csrf` não cobre JSON |
| Limites de envio | Durable Object `AuthThrottle` (SQLite) atrás de `RateLimitStore` | O binding de Rate Limiting só tem janelas de 10 s e 60 s (decisão 10 do dono) |
| Front-end | React 19 + Vite 8 + React Router 8 + TanStack Query 5; Tailwind 4 só com os tokens do tema café; `api-client.ts` central (`/api/v1`, `same-origin`, CSRF em memória, renovação única em andamento) | Skill `frontend` §0; UI-SPEC |
| CI | GitHub Actions: lint, typecheck, test, gitleaks (binário 8.30.1 com SHA-256), banco descartável (`supabase start`) com o teste de isolamento, e site (build, csp-lint, Lighthouse) | D-10, FUND-02 |
| Segredos | gitleaks no pré-commit (hook instalado em `.git/hooks` por script) e na CI; segredos só em `wrangler secret` e no painel do Supabase | Skill `seguranca` §0; `core.hooksPath` global do dono |
| Deployment target | `audry-dev.<subdomínio>.workers.dev` (app + API) e `audry-site-dev.<subdomínio>.workers.dev` (landing), projeto Supabase `audry-dev` em `sa-east-1` | D-11, D-12 |
| Directory layout | `apps/web/src/{components/ui,features/<feature>/{components,containers,hooks,api},lib,styles,app}`; `packages/db/src/*-repository.ts`; `supabase/migrations/AAAAMMDDHHMMSS_*.sql` | Skills `frontend`, `backend`, `database` |

## Stack Touched in Phase 1

- [ ] Project scaffold (framework, build, lint, test runner) — plans 01-01 e 01-02
- [ ] Routing — `/api/v1/health` e as rotas `/entrar`, `/cadastro/1..3`, `/`, `/minha-loja`
- [ ] Database — leitura e escrita reais (`POST /api/v1/onboarding` grava perfil, loja e vínculo; `GET /api/v1/me` lê)
- [ ] UI — formulário do passo 1 ligado à API e a tela Início lendo da API
- [ ] Deployment — Worker e site no ambiente de dev, com smoke remoto (plan 01-15)

## Out of Scope (Deferred to Later Slices)

- Envio e importação do relatório (fase 2); print do "Meu plano" (CONTA-09, fase 2).
- Plano estimado "Está certo?" (CONTA-10, fase 3) e as regras de achado em `packages/auditoria` (fases 3 e 5).
- PWA completo: service worker, instalação, offline e atalhos (fase 6). Nesta fase só existe o manifesto e os ícones.
- Assinatura e `requirePlan` (fase 8); exclusão de conta (CONTA-11, fase 9); central de ajuda completa com busca (fase 9).
- Domínio próprio e SMTP próprio de produção (antes do lançamento); papel `audry_migrator` (antes da produção, decisão 6 do dono).
- Fluxo de "entrega" do OAuth para o PWA do iPhone: só se o teste em aparelho falhar (vira plan de gap closure).

## Subsequent Slice Plan

Cada fase seguinte acrescenta uma fatia vertical sem mudar as decisões acima:

- Phase 2: o dono envia o relatório de conciliação e vê "Importei N pedidos" (upload por URL assinada, fila, importação idempotente).
- Phase 3: o dono vê "A Audry achou R$ X" com os seis achados e as provas.
- Phase 4: o dono pede o dinheiro de volta e vê o achado virar "recuperado".
- Phase 5: o dono vê o lucro por prato e por canal e simula preço.
- Phase 6: a Audry vira app instalável, com modo sem internet e atalhos.
- Phase 7: o relatório chega por e-mail encaminhado.
- Phase 8: teste grátis, planos e cobrança.
- Phase 9: ajuda completa, privacidade e exclusão de conta.
- Phase 10: avisos por push, WhatsApp e e-mail.
