---
phase: 01-funda-o-conta-e-loja
plan: 08
subsystem: auth
tags: [rate-limit, durable-objects, sqlite, pkce, google-oauth, magic-link, hono, cookies, smoke]
status: complete

# Dependency graph
requires:
  - phase: 01-06
    provides: AuthGateway (exchangePkceCode, verifyTokenHash), writeSessionCookies, requireOrigin/requireJson/requireWebClient, parseJsonBody, RequestServices, buildTestDeps/TestApi, MagicLinkConfirmSchema, fluxo auth do smoke
provides:
  - "RateLimitStore/RateLimitDecision, decideSlidingWindow, AuthThrottle (Durable Object SQLite), createDurableObjectRateLimitStore, emailKey/ipKey, Clock/systemClock"
  - "limitBy (middleware por IP) e enforceRateLimits (regras com o e-mail já validado); AUTH_RATE_LIMITS e as regras EMAIL_CODE/CODE_ATTEMPT/MAGIC_LINK_CONFIRM/REFRESH"
  - "GET /api/v1/auth/google/start e GET /api/v1/auth/callback (PKCE no Worker), POST /api/v1/auth/magic-link/confirm"
  - "createPkcePair, buildAuthorizeUrl, OAUTH_CALLBACK_PATH, toSafeNextPath, writeFlowCookie/readFlowCookie/clearFlowCookie, startGoogleLogin, completeGoogleLogin, confirmMagicLink"
  - "Contrato LOGIN_URL_ERRORS (oauth_cancelled, oauth_failed, flow_expired, link_invalid)"
  - "Fakes InMemoryRateLimitStore e FakeClock; helper findSetCookie em test-deps; AppDeps.clock"
  - "wrangler.jsonc com AUTH_THROTTLE e migração v1 (new_sqlite_classes)"
affects: [01-09/01-10 (tela /entrar traduz LOGIN_URL_ERRORS; /entrar/confirmar faz o POST do tokenHash; botão do Google abre /api/v1/auth/google/start?next=), 01-15 (deploy: DO hospedado, Google real, limites do GoTrue por IP)]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Limite por IP: routes.post(path, ...guardas, limitBy(RULES), handler)"
    - "Limite por e-mail: no handler, depois do parseJsonBody: await enforceRateLimits(c, RULES, { email })"
    - "Hora injetada: AppDeps.clock (systemClock em produção, FakeClock nos testes)"
    - "HMAC compartilhado em shared/security/hmac.ts (CSRF e chaves do limitador)"
    - "Smoke manda CF-Connecting-IP de teste (198.18.0.0/15) por execução para os contadores persistidos não vazarem entre execuções"

key-files:
  created:
    - apps/api/src/shared/clock.ts
    - apps/api/src/shared/rate-limit/rate-limit-store.ts
    - apps/api/src/shared/rate-limit/sliding-window.ts
    - apps/api/src/shared/rate-limit/auth-throttle.ts
    - apps/api/src/shared/rate-limit/durable-object-rate-limit-store.ts
    - apps/api/src/shared/rate-limit/rate-limit-keys.ts
    - apps/api/src/shared/http/rate-limit.ts
    - apps/api/src/shared/security/hmac.ts
    - apps/api/src/modules/auth/http/auth-rate-limits.ts
    - apps/api/src/modules/auth/http/oauth-routes.ts
    - apps/api/src/modules/auth/domain/pkce.ts
    - apps/api/src/modules/auth/domain/safe-next-path.ts
    - apps/api/src/modules/auth/domain/flow-cookie.ts
    - apps/api/src/modules/auth/application/start-google-login.ts
    - apps/api/src/modules/auth/application/complete-google-login.ts
    - apps/api/src/modules/auth/application/confirm-magic-link.ts
    - apps/api/test/fakes/in-memory-rate-limit-store.ts
    - apps/api/test/fakes/fake-clock.ts
    - apps/api/test/sliding-window.test.ts
    - apps/api/test/rate-limit.test.ts
    - apps/api/test/google-oauth.test.ts
    - apps/api/test/safe-next-path.test.ts
    - apps/api/test/pkce.test.ts
    - apps/api/test/magic-link-confirm.test.ts
  modified:
    - apps/api/wrangler.jsonc
    - apps/api/worker-configuration.d.ts
    - apps/api/src/index.ts
    - apps/api/src/app.ts
    - apps/api/src/production-deps.ts
    - apps/api/src/shared/http/request-services.ts
    - apps/api/src/shared/security/csrf-token.ts
    - apps/api/src/modules/auth/http/auth-routes.ts
    - apps/api/test/fakes/test-deps.ts
    - packages/contracts/src/auth.ts
    - packages/contracts/test/auth.test.ts
    - scripts/smoke/flows/auth.mjs
    - tests/scripts/smoke-auth-flow.test.ts

key-decisions:
  - "Limite por e-mail aplicado no handler (enforceRateLimits) depois do parseJsonBody, e limitBy só para regras por IP: a chave usa o e-mail já validado sem reler o corpo"
  - "Todas as regras de uma rota contam o pedido; a primeira negada dá 429 RATE_LIMITED com Retry-After. Pedido negado não conta (a espera não cresce com insistência)"
  - "AuthThrottle agenda um alarme no fim da janela que apaga o objeto (a chave traz o HMAC do e-mail; retenção mínima, LGPD)"
  - "Limite de tentativas de código também por IP (otp:ip 30/10 min), além do por e-mail, pela skill seguranca §2.4.4"
  - "Cookie de fluxo leva o vencimento dentro do payload assinado e o servidor confere (não depende só do Max-Age do navegador)"
  - "Falha do contador sobe como 500 (fail closed)"

patterns-established:
  - "Regras de limite num lugar só (AUTH_RATE_LIMITS), com as suposições comentadas"
  - "Rotas GET de navegação (OAuth) respondem 302 para /entrar?erro=CODIGO e logam só um rótulo fixo"

requirements-completed: []   # CONTA-02 já estava marcado (o limite de 5/h agora está provado); CONTA-01 fica pendente (ver "Requisitos")

# Metrics
duration: "~70 min de trabalho ativo (16:06Z a 19:32Z no relógio, com pausa pelo limite de uso)"
completed: 2026-12-11
commits: 10   # MEDIDO por git rev-list; 5 desta plan + 5 de outros executores em paralelo (152cca7, 9738d1d, 5909977, 7ad0ee6, dd59c97)
plan_head_before: 5aad92d651d7ecfe29c8fb6eb36ce15bac6b20cd
plan_head_after: 9fdad1a7f2fd9301a90fae58b35258a212c4d57a

actuals:
  tokens: 16400   # chars/4 das linhas adicionadas nos arquivos desta plan (sem os commits paralelos)
  tasks: 3
  commits: 10     # medido; desta plan: 0ec63c5, c001e37, f5971cd, c205fa3, 9fdad1a (o commit de docs vem depois de plan_head_after)
---

# Phase 1 Plan 08: Limites no Durable Object, Google por PKCE e link mágico por toque Summary

**O Worker limita o envio do código a 5 por hora por e-mail (HMAC com `RATE_LIMIT_PEPPER`) e por IP, e as tentativas a 5 a cada 10 min, num Durable Object SQLite (`AuthThrottle`). Também faz o login com Google por PKCE, com o verifier preso a um cookie `__Host-audry-flow` assinado e `SameSite=Lax`, e só consome o link mágico pelo POST do `token_hash`. Tudo foi provado no `wrangler dev` pelo `pnpm smoke:local --flow auth`, com 18 de 18 checagens.**

## Performance

- **Duration:** ~70 min ativos (pausa no meio pelo limite de uso)
- **Started:** 2026-12-11T16:06:48Z
- **Completed:** 2026-12-11T19:32Z
- **Tasks:** 3/3
- **Files:** 37 (24 criados, 13 alterados)

## Accomplishments

- **Tracer (Tarefa 1):** o 6º pedido de código para o mesmo e-mail devolve 429 com `Retry-After`, contado pelo DO real no `wrangler dev` (smoke auth-11). O Miniflare 5 mantém o `CF-Connecting-IP` enviado pelo cliente. Com um IP de teste por execução, o smoke pode ser repetido dentro da mesma hora, mesmo com os contadores persistidos em `.wrangler`.
- **Google (Tarefa 2):**
  - `google/start` responde 302 ao `/auth/v1/authorize`, com S256 e `redirect_to` montado do `APP_ORIGIN`. Um `Host` forjado não muda nada (teste).
  - O `callback` troca o código só com o verifier do cookie e grava os cookies de sessão. Também apaga o cookie de fluxo e redireciona ao `next` validado.
  - Sem cookie, com cookie adulterado, assinado com outra chave ou vencido: `flow_expired`, sem chamar o gateway.
  - `access_denied` vira `oauth_cancelled`. Falha do gateway ou falta do código vira `oauth_failed`.
  - O corpo da resposta vai vazio, e o log leva só um rótulo fixo.
- **Link mágico (Tarefa 3):**
  - `POST /magic-link/confirm` exige Origin, `X-Audry-Client` e JSON strict, com limite de 10 por 10 min por IP.
  - No stack local, o `token_hash` lido no Mailpit vira sessão (204 com cookies) e o reuso dá 400 `LINK_INVALID` (auth-12 e auth-13).
  - O início do Google confere `Location` e os atributos do cookie Lax (auth-14).
- **Testes:** `@audry/api` tem 20 arquivos e 194 testes passando (antes desta plan eram 14 arquivos). `pnpm typecheck` da raiz passa.

## Task Commits

1. **Tarefa 1 (tracer): limite no Durable Object:** `0ec63c5` (feat)
2. **Tarefa 2: Google por PKCE:** `c001e37` (test, RED) e `f5971cd` (feat, GREEN)
3. **Tarefa 3: link mágico por toque:** `c205fa3` (test, RED) e `9fdad1a` (feat, GREEN)

Os outros commits do intervalo são de executores em paralelo: `152cca7` e `9738d1d` (01-07), mais `5909977`, `7ad0ee6` e `dd59c97`.

## TDD Gate Compliance

- **Tarefa 2 RED** (`c001e37`):
  - `pkce.test.ts` e `safe-next-path.test.ts` falharam ao carregar (módulos inexistentes).
  - `google-oauth.test.ts` falhou nos 10 casos (rotas ainda em 404).
- **Tarefa 2 GREEN:** `f5971cd`.
- **Tarefa 3 RED** (`c205fa3`): `magic-link-confirm.test.ts` falhou nos 6 casos (rota em 404).
- **Tarefa 3 GREEN:** `9fdad1a`.
- Sem REFACTOR separado. A Tarefa 1 é tracer (não TDD), com os testes no mesmo commit.

## Tracer feedback gate

- Modo interativo, `human_verify_mode: end-of-phase`, `<verify>` só automatizado.
- Antes de seguir para a Tarefa 2, rodei de novo `pnpm --filter @audry/api test` (16 arquivos verdes) e `pnpm smoke:local --flow auth` (15/15 checagens). Os dois passaram, então segui sem checkpoint.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Estrutura] `enforceRateLimits` no handler para a regra por e-mail; `limitBy` só para IP**
- **Issue:** um middleware roda antes do handler, então não tem o e-mail já validado. O plano pede que o limitador não releia o corpo cru.
- **Fix:** `limitBy(rules)` cuida das regras que só dependem da requisição. Nas rotas `email-code` e `email-code/verify`, o handler chama `enforceRateLimits(c, rules, { email })` logo depois do `parseJsonBody`.
- **Efeito:** um corpo inválido não gasta cota (teste).
- **Commit:** `0ec63c5`

**2. [Rule 2 - Segurança] `otp:ip` (30 por 10 min) além do `otp:email`**
- A skill seguranca §2.4.4 pede limite por IP **e** por conta na verificação de código. O número é suposição e fica comentado em `AUTH_RATE_LIMITS`.
- **Commit:** `0ec63c5`

**3. [Rule 2 - LGPD/robustez] Complementos não listados**
- Alarme no `AuthThrottle` que apaga o objeto quando a janela passa.
- `ipKey` usa `invalid` para valor com mais de 45 caracteres.
- O vencimento do cookie de fluxo é conferido no servidor (payload assinado com `e`).
- `toSafeNextPath` também confere que a URL resolvida continua na mesma origem.
- O `next` é revalidado na leitura do cookie.
- O código do OAuth é limitado a 512 caracteres.
- **Commits:** `0ec63c5`, `f5971cd`

**4. [Rule 1 - Duplicação] HMAC extraído para `shared/security/hmac.ts`**
- O CSRF e as chaves do limitador usam a mesma função, e `csrf-token.ts` foi refatorado sem mudar o comportamento (os testes de CSRF seguem verdes).
- **Commit:** `0ec63c5`

**5. [Rule 3] Arquivos fora da lista do plano**
- `auth-rate-limits.ts`: a "constante única" de limites.
- `shared/security/hmac.ts`.
- `findSetCookie` em `test/fakes/test-deps.ts`.
- `AppDeps.clock`, para injetar a hora no cookie de fluxo.
- `tests/scripts/smoke-auth-flow.test.ts`: `webHeaders` agora inclui o IP da execução, e há testes de `clientHeaders` e `smokeIp`.

**6. [Rule 1] Tipo em `rate-limit.test.ts`**
- `response.json()` é `unknown`, e o `tsc` acusou. Passou a usar `ApiErrorBodySchema.parse`. Corrigido em `f5971cd` (o Vitest não faz checagem de tipos, por isso o `0ec63c5` passou nos testes).

**7. [Nota] A memória não é versionada**
- As duas entradas de `tool-quirks` foram gravadas pelo `memory_guard.py`, mas `.ai/` está no `.gitignore`, então não aparecem em commit.

---

**Total deviations:** 6 auto-fixes, 1 nota. **Impact:** nenhum controle afrouxado; nenhum pacote novo (T-01-SC).

## Deferred Issues

Detalhes em `deferred-items.md`, seção "Da plan 01-08":
- O Google ponta a ponta (provedor real e navegador real em Android e iPhone/PWA) não foi provado: o provedor está desligado no local. Fica para a 01-15 e a tela de login.
- Números suposição: `mlc:ip`, `refresh:ip` e `otp:ip`.
- DO fora do ar dá 500 (fail closed). Pode virar 503 `AUTH_UNAVAILABLE`, se o dono preferir.
- **De outros executores:**
  - `pnpm lint` falha só em `apps/web/src/lib/api-client.ts`, ainda não versionado.
  - `pnpm test` falha 2 casos em `tests/workspace/ci-workflow.test.ts` (`dd59c97`).
  - Nenhum dos dois é desta plan, e não foram tocados.
- Questão em aberto do dono, não implementada (conforme a instrução): a fraqueza de reuso de refresh do GoTrue e a mudança em `is_session_active` esperam a 01-15.

## Security Review (skill seguranca, §9)

- **Escopo:**
  - Autenticação (OAuth PKCE e link mágico).
  - 3 endpoints novos, mais o limite em 3 já existentes.
  - Cookies (o novo cookie de fluxo).
  - Limitador (DO, chaves com HMAC).
  - Logs e config (`wrangler.jsonc`).
- **Varredura do diff:**
  - Sem Web Storage, `innerHTML`, `eval`, CORS, `rejectUnauthorized`, `Math.random` nem `err.stack`.
  - Token: a URL do Google leva só o `code_challenge`, nunca o verifier. Nenhum token sai em corpo de resposta.
  - Os logs novos levam só `event`, `traceId` e um rótulo fixo.
  - O gitleaks passou em todos os commits.
- **Endpoints:**
  - `google/start` (GET, público): só monta a URL a partir da config, e o `next` é validado. Sem efeito além do cookie de fluxo. Não tem limite próprio (risco baixo: sem envio de e-mail; o GoTrue limita o `/authorize`).
  - `callback` (GET, público): defesa contra login CSRF pelo verifier preso ao cookie assinado (o HMAC cobre nome e valor) e com vencimento conferido no servidor. Sem cookie válido, o gateway não é chamado. O redirect final passa por `toSafeNextPath`.
  - `magic-link/confirm` (POST, antes do login): Origin exato, `X-Audry-Client`, JSON, Zod strict e 10 por 10 min por IP. Credencial recusada dá 400 genérico.
  - `email-code`, `email-code/verify` e `refresh`: limites novos; o 429 não revela se a conta existe.
  - Nenhum endpoint recebe id de recurso, então não há superfície de BOLA.
- **Concorrência:** um DO por chave processa uma chamada por vez, então ler, decidir e gravar acontece sem corrida entre isolates.
- **Dados pessoais:** o e-mail nunca entra em claro em chave nem em DO (teste), e o objeto se apaga ao fim da janela.
- **Riscos remanescentes:**
  - (médio) Fluxo do Google não testado com o provedor e o navegador reais.
  - (baixo) Os números de limite são suposição.
  - (baixo) `CF-Connecting-IP` é confiável só atrás da Cloudflare. No `wrangler dev` o cliente escolhe o IP, como esperado em ambiente local.
- **Não verificado:** DO e Google hospedados, e os limites do GoTrue por IP de saída (Pitfall 10), na plan 01-15.

## Requisitos

- **CONTA-02 (já marcado):** o limite de 5 envios por hora por e-mail e por IP está provado (testes e smoke auth-11). As tentativas de código param em 5 a cada 10 min.
- **CONTA-01 (não marcado):** a parte de API está provada por teste (início, retorno, PKCE, erros e `next`). O texto pede entrar com Google e chegar ao passo 1 em até 2 toques no Android e no iPhone/PWA, o que depende da tela de login, do provedor real e de aparelhos.

## Manual do usuário

N/A nesta plan, porque não há tela nova. As mensagens de `?erro=` e o botão "Entrar" de `/entrar/confirmar` entram no artigo de entrada junto com a plan da tela de login.

## Next Phase Readiness

- **Tela `/entrar`:**
  - Traduzir `LOGIN_URL_ERRORS` em mensagens.
  - Mostrar o 429 `RATE_LIMITED` com o `Retry-After`.
  - O botão do Google navega para `/api/v1/auth/google/start?next=<caminho>`.
- **Tela `/entrar/confirmar?token_hash=`:** mostra o botão "Entrar" e só no toque faz `POST /api/v1/auth/magic-link/confirm` com `{ tokenHash }`, `X-Audry-Client: web` e JSON.
- **01-15:**
  - `wrangler deploy` cria o DO pela migração `v1`.
  - Ligar o Google no Supabase hospedado, com `redirect_to` na allowlist exata.
  - Testar o retorno com navegador real.

## Self-Check: PASSED
