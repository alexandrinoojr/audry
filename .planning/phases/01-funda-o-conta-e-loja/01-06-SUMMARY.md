---
phase: 01-funda-o-conta-e-loja
plan: 06
subsystem: auth
tags: [bff, supabase-auth, gotrue, jwks, es256, jose, hono, cookies, csrf, hyperdrive, pg, mailpit, smoke]
status: complete

# Dependency graph
requires:
  - phase: 01-02
    provides: createApp(deps), ConfigSchema, AppError, Logger/LogFields, security headers, smoke-local with --flow
  - phase: 01-03
    provides: packages/db (createPgDbClient, withUserTx, isSessionActive, findOwnedStoreId, findStoreForMember), private.is_session_active, Auth local em pt-BR com código de 6 dígitos
provides:
  - "Interfaces AuthGateway/AuthSessionTokens/AuthGatewayError, TokenVerifier/VerifiedAccessToken/TokenVerificationError, SessionStatus, MeReader/MeSnapshot"
  - "createGotrueRestGateway (otp, verify por código e por token_hash, pkce, refresh, logout scope=local), createJwksTokenVerifier (ES256 fixo), createDbSessionStatus, createDbMeReader"
  - "openRequestDb (pg Client por requisição, preguiçoso, fechado no waitUntil), createProductionDeps / createProductionRequestServices"
  - "Rotas POST /api/v1/auth/email-code, /email-code/verify, /refresh, /logout e GET /api/v1/me"
  - "Middlewares requireOrigin, requireJson, requireWebClient, requireSession, requireCsrf e a composição protectedMutation"
  - "writeSessionCookies/clearSessionCookies/readAccessCookie/readRefreshCookie, createCsrfToken/verifyCsrfToken, normalizeEmail, parseJsonBody"
  - "Contratos EmailCodeRequestSchema, EmailCodeVerifySchema, MagicLinkConfirmSchema, EmailCodeAcceptedSchema, AUTH_ERROR_CODES, MeResponseSchema"
  - "Fakes FakeAuthGateway, FakeTokenVerifier, FakeSessionStatus, FakeMeReader, FakeFetch, FakeExecutionContext, buildTestDeps, TestApi"
  - "scripts/lib/mailpit.mjs (waitForEmailCode, waitForTokenHash) e o fluxo scripts/smoke/flows/auth.mjs (10 checagens)"
affects: [01-07 (web), 01-08 (rate limit nas rotas /auth), 01-09/01-10 (telas de login e api-client com refresh single-flight), 01-11 (onboarding usa protectedMutation e amplia /me), 01-15 (deploy: Hyperdrive real sem cache, JWKS hospedado)]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Serviços por requisição: AppDeps.createRequestServices({ env, config }) → RequestServices; o app continua um por isolate"
    - "Mutação com sessão: routes.<verbo>(path, ...protectedMutation, handler) (Origin → JSON → sessão → CSRF)"
    - "Antes do login: requireOrigin + requireWebClient (+ requireJson se houver corpo)"
    - "Erros do GoTrue traduzidos para AuthGatewayErrorKind e depois para AppError (400/429/503)"
    - "Smoke de auth usa e-mail novo por login (GoTrue manda 1 e-mail por minuto por endereço)"

key-files:
  created:
    - apps/api/src/production-deps.ts
    - apps/api/src/shared/db/request-db.ts
    - apps/api/src/shared/http/fetch-like.ts
    - apps/api/src/shared/http/request-services.ts
    - apps/api/src/shared/http/parse-json-body.ts
    - apps/api/src/shared/http/require-origin.ts
    - apps/api/src/shared/http/require-json.ts
    - apps/api/src/shared/http/require-web-client.ts
    - apps/api/src/shared/http/require-session.ts
    - apps/api/src/shared/http/require-csrf.ts
    - apps/api/src/shared/http/protected-mutation.ts
    - apps/api/src/shared/security/base64url.ts
    - apps/api/src/shared/security/csrf-token.ts
    - apps/api/src/modules/auth/application/auth-gateway.ts
    - apps/api/src/modules/auth/application/auth-failure.ts
    - apps/api/src/modules/auth/application/token-verifier.ts
    - apps/api/src/modules/auth/application/session-status.ts
    - apps/api/src/modules/auth/application/request-email-code.ts
    - apps/api/src/modules/auth/application/verify-email-code.ts
    - apps/api/src/modules/auth/application/refresh-session.ts
    - apps/api/src/modules/auth/application/logout-session.ts
    - apps/api/src/modules/auth/domain/session-cookies.ts
    - apps/api/src/modules/auth/domain/normalize-email.ts
    - apps/api/src/modules/auth/infra/gotrue-rest-gateway.ts
    - apps/api/src/modules/auth/infra/jwks-token-verifier.ts
    - apps/api/src/modules/auth/infra/db-session-status.ts
    - apps/api/src/modules/auth/http/auth-routes.ts
    - apps/api/src/modules/me/application/me-reader.ts
    - apps/api/src/modules/me/infra/db-me-reader.ts
    - apps/api/src/modules/me/http/me-routes.ts
    - apps/api/test/fakes/fake-auth-gateway.ts
    - apps/api/test/fakes/fake-token-verifier.ts
    - apps/api/test/fakes/fake-session-status.ts
    - apps/api/test/fakes/fake-me-reader.ts
    - apps/api/test/fakes/fake-fetch.ts
    - apps/api/test/fakes/fake-execution-context.ts
    - apps/api/test/fakes/test-deps.ts
    - apps/api/test/auth-email-code.test.ts
    - apps/api/test/auth-refresh-logout.test.ts
    - apps/api/test/require-session.test.ts
    - apps/api/test/csrf-origin.test.ts
    - apps/api/test/csrf-token.test.ts
    - apps/api/test/request-db.test.ts
    - apps/api/test/gotrue-rest-gateway.test.ts
    - apps/api/test/jwks-token-verifier.test.ts
    - apps/api/test/session-cookies.test.ts
    - packages/contracts/src/auth.ts
    - packages/contracts/src/me.ts
    - packages/contracts/test/auth.test.ts
    - scripts/lib/mailpit.mjs
    - scripts/smoke/flows/auth.mjs
    - tests/scripts/mailpit.test.ts
    - tests/scripts/smoke-auth-flow.test.ts
  modified:
    - apps/api/wrangler.jsonc
    - apps/api/worker-configuration.d.ts
    - apps/api/src/app.ts
    - apps/api/src/index.ts
    - apps/api/src/shared/errors.ts
    - apps/api/src/shared/http/app-env.ts
    - apps/api/test/config.test.ts
    - apps/api/test/health.test.ts
    - apps/api/test/security-headers.test.ts

key-decisions:
  - "Spike de JWKS: o Supabase local (CLI 3.6, GoTrue v2.199) já assina com ES256 e publica a chave P-256 no JWKS; o plano B (signing_keys.json) não foi necessário, e supabase/config.toml e scripts/db-start.mjs não mudaram"
  - "AppDeps ganhou createRequestServices (fábrica por requisição) em vez de quatro campos fixos: o banco é um pg Client por requisição e as URLs vêm do env; os testes injetam os fakes pela mesma fábrica"
  - "protectedMutation mora em shared/http/protected-mutation.ts (e não em app.ts) para as rotas importarem sem import circular"
  - "Reuso de refresh no GoTrue: o pai imediato é sempre aceito; o smoke prova a detecção com um token de duas gerações atrás. A revogação da família não apaga auth.sessions: decisão do dono registrada em deferred-items (proposta de migration não aplicada)"
  - "AUTH_UNAVAILABLE (503) entrou em AUTH_ERROR_CODES para Supabase fora do ar"

patterns-established:
  - "TestApi (test/fakes/test-deps.ts): app com fakes, env válido e FakeExecutionContext por requisição; signIn() prepara verificador e sessão ativa"
  - "Todo fetch para fora passa por FetchLike injetado; no Worker, workerFetch"

requirements-completed: []   # CONTA-04 e CONTA-05: parte de API provada, mas não marcados (ver "Requisitos")

# Metrics
duration: ~81min (15:39Z to 17:00Z)
completed: 2026-12-11
commits: 9   # MEDIDO por git rev-list; 6 desta plan + 3 da plan 01-07 (apps/site) feitos em paralelo no mesmo branch
plan_head_before: 2edf83d4df809d89b4cc6a518e9ba5b354582798
plan_head_after: 71648053b232953dbd32b47eccbc11ec548c1283

actuals:
  tokens: 32400   # chars/4 das linhas adicionadas nos arquivos desta plan (sem worker-configuration.d.ts gerado e sem os arquivos da 01-07)
  tasks: 3
  commits: 9      # medido (ver acima); desta plan: ee86162, 48fa927, e49fdb2, a5ad6b8, 6dd19d1, 7164805
---

# Phase 1 Plan 06: Sessão do BFF (código do e-mail, cookies HttpOnly, JWKS, CSRF, refresh e logout) Summary

**O Worker pede o código ao Supabase Auth pelo REST do GoTrue, troca o código de 6 dígitos por uma sessão guardada só em `__Host-audry-at` e `__Secure-audry-rt` (HttpOnly, Secure, Strict), valida o JWT por JWKS com ES256 fixo e a sessão ativa no Postgres a cada requisição, protege toda mutação com Origin exato + JSON + CSRF HMAC ligado ao `session_id`, gira o refresh e faz logout que derruba o access antigo na hora. Tudo provado no stack local pelo `pnpm smoke:local --flow auth` (14/14 checagens).**

## Performance

- **Duration:** ~81 min
- **Started:** 2026-12-11T15:39:46Z
- **Completed:** 2026-12-11T17:00Z
- **Tasks:** 3/3
- **Files:** 62 desta plan (53 criados, 9 alterados)

## Accomplishments

- **Spike de JWKS (passo 1):** `GET /auth/v1/.well-known/jwks.json` local devolve uma chave EC P-256 `alg: ES256`; o access token vem com `alg ES256`, `iss http://127.0.0.1:54321/auth/v1`, `aud authenticated`, `session_id` e 900 s de vida. O verificador de produção (ES256 fixo, sem atalho por `APP_ENV`) roda igual no local. Registrado em `tool-quirks`.
- **Tracer (Tarefa 1):** `pnpm smoke:local --flow auth` sai com 0. Ele pede o código para `smoke+…@example.com`, lê o código no Mailpit, confirma, confere os dois `Set-Cookie` (prefixo, HttpOnly, Secure, SameSite=Strict, Path, sem Domain) e chama `GET /api/v1/me` (200, e-mail certo, `store: null`, `csrfToken`, nenhum token no corpo). Isso prova também o binding local do Hyperdrive, o `pg` no workerd e `private.is_session_active` como `audry_app`.
- **Tarefa 2:** refresh com rotação (204 e dois cookies novos; reuso → cookies apagados, 401 `SESSION_EXPIRED` e evento `refresh_token_reuse` sem token no log); logout (`/logout?scope=local`, cookies apagados mesmo com falha do GoTrue); `protectedMutation` = Origin → JSON → sessão → CSRF, com recusas 403/415/401 testadas. 99 testes novos na API, 15 nos contratos e 12 nos scripts.
- **Tarefa 3 (stack local):** refresh gira duas vezes; o token de duas gerações atrás, depois de 11 s, dá 401 e apaga os cookies; logout sem CSRF dá 403 e com CSRF dá 204; **o access de antes do logout é recusado na hora** (decisão 4: a linha sai de `auth.sessions`); `Origin: https://example.com` no pedido de código dá 403.
- `pnpm test` 43 arquivos, 374 passando (1 pulado no Windows, herdado); `pnpm lint` verde; `pnpm test:db` 31/31; `@audry/api`, `@audry/contracts`, `@audry/db` e `@audry/web` passam no `tsc`.

## Task Commits

1. **Tarefa 1 (tracer): código → cookies → /me** - `ee86162` (feat: gateway REST, verificador JWKS, SessionStatus, banco por requisição, binding local do Hyperdrive), `48fa927` (feat: rotas, middlewares, contratos, fakes, Mailpit e fluxo do smoke)
2. **Tarefa 2: refresh, logout, CSRF e Origin** - `e49fdb2` (test, RED), `a5ad6b8` (feat: requireCsrf + protectedMutation), `6dd19d1` (feat: refresh e logout)
3. **Tarefa 3: revogação e recusas no stack local** - `7164805` (test)

Os outros 3 commits do intervalo (`2b8ef59`, `ac0bb27`, `e03eaed`) são da plan 01-07 (apps/site), feitos em paralelo.

## TDD Gate Compliance

- **RED** (`e49fdb2`): `auth-refresh-logout.test.ts` falhou nas 12 asserções planejadas (as rotas `/refresh` e `/logout` ainda respondiam 404) e `csrf-origin.test.ts` falhou ao carregar (`protected-mutation` ainda não existia). Os demais arquivos do commit (jwks, gotrue, cookies, require-session, contratos, csrf-token, request-db, mailpit) já passaram no RED, porque o código deles nasceu no tracer da Tarefa 1. É o mesmo padrão registrado na 01-03 para plans `type: execute`.
- **GREEN:** `a5ad6b8` e `6dd19d1`, com todos os testes verdes. Não houve REFACTOR separado.

## Decisions Made

- O plano B do JWKS não foi necessário. Nunca houve verificador HS256 nem desvio por ambiente.
- `createRequestServices` por requisição. Os serviços são preguiçosos: `/health` não abre conexão, e `release()` devolve o fechamento para o `waitUntil` (ou null se nada abriu).
- O `fetch` do Worker passa por `workerFetch`, uma função que chama o `fetch` global, para não depender do `this` no workerd.
- O verificador JWKS é um por isolate (cache preguiçoso pela `SUPABASE_URL`, em `production-deps.ts`).
- Corpo de `/me` validado pelo `MeResponseSchema` strict antes de sair: campo fora da allowlist vira erro, nunca vazamento.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Estrutura] `createRequestServices` em vez de quatro campos fixos em `AppDeps`**
- **Found during:** Tarefa 1, passo 9
- **Issue:** o app é criado uma vez por isolate, mas o banco é por requisição e `SUPABASE_URL`/`HYPERDRIVE` só existem no `env` da requisição. `createProductionDeps(env, ctx)` exigiria recriar o app a cada requisição.
- **Fix:** `AppDeps.createRequestServices({ env, config })` devolve `RequestServices` (as quatro interfaces + `release`). O middleware `provideRequestServices` põe em `c.var.services` e fecha o banco no `waitUntil`. Os testes da 01-02 (`config`, `health`, `security-headers`) passaram a usar `buildTestDeps`.
- **Commits:** `ee86162`, `48fa927`

**2. [Rule 3 - Import circular] `protectedMutation` em `shared/http/protected-mutation.ts`**
- O plano pede a composição em `app.ts`, mas `auth-routes.ts` (importado por `app.ts`) precisa dela. Fica em `shared/http`, com docstring e exemplo.
- **Commit:** `a5ad6b8`

**3. [Rule 2 - Segurança/robustez] Complementos não listados no plano**
- `parse-json-body.ts`: JSON ilegível → 400 `MALFORMED_JSON`; schema reprovado → 422 sem ecoar o valor.
- `auth-failure.ts`: limite do GoTrue → 429; GoTrue fora do ar → 503 `AUTH_UNAVAILABLE`, que entrou em `AUTH_ERROR_CODES`. Novas classes `BadRequestError`, `UnsupportedMediaTypeError` e `ServiceUnavailableError`. `ForbiddenError` agora aceita código próprio, com `FORBIDDEN` como padrão.
- `AuthGatewayErrorKind` ganhou `rate_limited`, e o corpo de sessão do GoTrue é validado com Zod.
- `MagicLinkConfirmSchema` também exige `[A-Za-z0-9_-]` no `tokenHash`.
- **Commits:** `48fa927`, `ee86162`

**4. [Rule 2 - Testes] Teste para toda função nova (CLAUDE.md)**
- Fora da lista do plano: `csrf-token.test.ts` (com base64url), `request-db.test.ts`, `tests/scripts/mailpit.test.ts`, `tests/scripts/smoke-auth-flow.test.ts`, mais o fake `FakeExecutionContext` e a classe `TestApi`.

**5. [Rule 1 - Prova correta do reuso] O smoke gira o refresh duas vezes**
- **Found during:** Tarefa 3
- **Issue:** reusar o refresh anterior depois de 11 s deu 204. O GoTrue v2.199 sempre aceita o *pai imediato* do token ativo e devolve o mesmo refresh ativo.
- **Fix:** o smoke gira duas vezes e reusa o token de duas gerações atrás, que o GoTrue de fato recusa com `refresh_token_already_used`. A API responde 401, apaga os cookies e registra `refresh_token_reuse`. A investigação também mostrou que a revogação da família **não** apaga `auth.sessions`. Ver "Issues Encountered".
- **Commit:** `7164805`

**6. [Nota] O exemplo do docstring de `MagicLinkConfirmSchema` foi barrado pelo gitleaks**
- O primeiro `git commit` do `48fa927` foi recusado (`generic-api-key` num hex de exemplo). O exemplo virou `tokenHashFromLink`. Nenhum segredo real.

**7. [Nota] `supabase/config.toml` e `scripts/db-start.mjs` não mudaram**
- Os dois só mudariam no plano B do JWKS, que não foi necessário.

---

**Total deviations:** 5 auto-fixes, 2 notas. **Impact:** nenhum controle afrouxado; nenhum pacote novo (T-01-SC).

## Issues Encountered

- **Lacuna do GoTrue no reuso de refresh, para o dono decidir.** (1) O pai imediato do refresh ativo é sempre aceito. (2) No reuso detectado, o GoTrue revoga os refresh tokens mas mantém a linha de `auth.sessions`, então `private.is_session_active` continua `true` e o access já emitido vale até 15 min. (3) Logo após a revogação, o token ativo ainda renova dentro da janela de 10 s.
  - **Proposta (não aplicada):** migration que faz `is_session_active` exigir também um refresh token não revogado.
  - **Por que não apliquei:** é a função `SECURITY DEFINER` aprovada pelo dono, e o GoTrue v2.199 já tem um esquema novo de refresh (`auth.sessions.refresh_token_hmac_key`). Com esse esquema, a checagem derrubaria todo mundo.
  - Detalhes em `deferred-items.md` e `tool-quirks`. O logout não é afetado.

## Deferred Issues

Em `.planning/phases/01-funda-o-conta-e-loja/deferred-items.md` (seção "Da plan 01-06"):
- A decisão do dono sobre o reuso de refresh (acima).
- O limite de 5 envios por hora e de tentativas nas rotas `/auth` fica para a plan 01-08, antes de qualquer deploy.
- `pnpm typecheck` da raiz ainda falha só em `packages/auditoria` (plan 01-05).

## Security Review (skill seguranca, §9)

- **Escopo:** autenticação e sessão (BFF), 5 endpoints novos, cookies, CSRF/Origin, chamadas ao GoTrue, acesso a dados (`/me`, `is_session_active`), logs e config local (`wrangler.jsonc`).
- **Varredura do diff:** sem Web Storage, `innerHTML`, `eval`, CORS, `rejectUnauthorized`, `Math.random`, `err.stack`, nem token em URL. Os logs novos levam só `event`, `traceId` e `code` (motivo e `error_code` do GoTrue); os testes provam que e-mail e refresh token não aparecem no log. A senha do Postgres no `wrangler.jsonc` é a fictícia do seed, e o gitleaks não achou nada.
- **Endpoints:**
  - `email-code`: público por desenho. Origin exato, `X-Audry-Client`, JSON e Zod strict. Sempre 202 com a mesma mensagem; o envio roda no `waitUntil`.
  - `email-code/verify`: mesmos guardas. Erro genérico `CODE_INVALID`. Os tokens vão só para os cookies.
  - `refresh`: Origin e `X-Audry-Client`. O token vem só do cookie de Path restrito.
  - `logout`: `protectedMutation`.
  - `GET /me`: `requireSession`. O `userId` vem do JWT verificado, e a loja sai de `withUserTx` + RLS. Nenhum id vem do cliente, então não há superfície de BOLA.
- **Sessão:**
  - JWT: ES256 fixo, `iss`/`aud`/`exp` conferidos, `sub` e `session_id` em formato UUID.
  - Sessão ativa conferida no banco a cada requisição; JWKS ou banco fora do ar → recusa (fail closed).
  - Cookies com as flags certas (teste e smoke).
  - CSRF por HMAC do `session_id`, verificado com `crypto.subtle.verify`.
  - Logout apaga os cookies repetindo o Path e derruba o access na hora (smoke).
- **Riscos remanescentes:**
  - (médio) Reuso de refresh no GoTrue, descrito acima; depende de decisão do dono.
  - (médio, planejado) Sem limite próprio nas rotas `/auth` até a 01-08; só o do GoTrue.
  - (baixo) Sem limite de tamanho de corpo próprio nas rotas `/auth` (vale o limite da plataforma).
- **Não verificado:** JWKS e Hyperdrive hospedados (01-15) e o comportamento do navegador real com `SameSite=Strict` (plans de UI).

## Requisitos

- **CONTA-04 (não marcado):** a parte de API está provada por teste e pelo smoke: só cookies HttpOnly (refresh com `__Secure-` pela decisão 1), access de 15 min, rotação, nenhum token em corpo de resposta, CSRF e Origin em toda mutação com sessão. Ficou de fora porque o texto pede "reuse detection", e o GoTrue não detecta o reuso do pai imediato nem derruba o access no reuso detectado. Depende da decisão do dono (deferred-items). A parte do navegador vem com as telas.
- **CONTA-05 (não marcado):** a invalidação no servidor está provada (o access antigo dá 401 logo após o logout). Faltam "sair em qualquer tela" e "o app limpa o cache local", que são do front.
- **CONTA-02:** já estava marcado. Esta plan entrega a parte de API da resposta genérica (202 com a mesma mensagem e envio no `waitUntil`). O limite de 5 por hora entra na 01-08.

## Manual do usuário

N/A nesta plan: não há tela nova. O artigo de entrada (código e link) chega com a plan da tela de login.

## Next Phase Readiness

- 01-08: o rate limit entra como middleware nas rotas `email-code`, `email-code/verify` e `refresh`, antes dos handlers. `RequestServices` recebe a dependência nova.
- Telas de login (01-09/01-10):
  - O `api-client` trata 401 `SESSION_EXPIRED` com um refresh single-flight e repete a requisição uma vez.
  - Guarda o `csrfToken` do `/me` só em memória.
  - Manda `X-Audry-Client: web` nas rotas antes do login e `X-CSRF-Token` + JSON nas mutações.
  - Logout manda `{}` com `content-type: application/json`.
- 01-11: as rotas de onboarding usam `...protectedMutation`; o `/me` ganha `nextStep` em `MeSnapshot` e no `MeResponseSchema`.

## Self-Check: PASSED
