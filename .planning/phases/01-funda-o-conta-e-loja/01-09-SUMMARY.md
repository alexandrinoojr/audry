---
phase: 01-funda-o-conta-e-loja
plan: 09
subsystem: web
tags: [react, vite, tailwind, tanstack-query, react-router, login, csrf, bff, cdp, smoke]
status: complete

# Dependency graph
requires:
  - phase: 01-06
    provides: rotas /api/v1/auth/email-code, /email-code/verify, /refresh, /logout e GET /me; contratos auth/me/api-error
  - phase: 01-08
    provides: GET /auth/google/start, POST /auth/magic-link/confirm, LOGIN_URL_ERRORS, rate limit por IP (cf-connecting-ip)
  - phase: 01-04
    provides: "@audry/brand-tokens (tokens.css e mascote)"
  - phase: 01-07
    provides: scripts/lib/find-browser.mjs
provides:
  - "createApiClient / ApiClient (request, setCsrfToken, clearCsrfToken), ApiError, readApiError"
  - "AppProviders + useApiClient (injeção do cliente HTTP), createAppQueryClient, APP_ROUTES/createAppRouter"
  - "messages (login, loginErrors, account, global), loginErrorMessage, isLoginUrlError, helpArticleUrl, toSafeNextPath, parseWebEnv/webEnv, useDocumentTitle"
  - "Componentes Button, Field, Input, Alert, Card, Logo, Icon, Spinner, HelpLink"
  - "fetchMe/ME_QUERY_KEY, useMe, RequireSession; requestEmailCode, verifyEmailCode, confirmMagicLink"
  - "useEmailCode, useResendCountdown, useStandaloneMode, useLogout; EmailForm, CodePanel, GoogleButton, LoginPage, ConfirmMagicLinkPage"
  - "Fakes FakeApiFetch e FakeMatchMedia, renderApp; ui-guard.test.ts"
  - "scripts/lib/cdp-browser.mjs (launchBrowser → openPage, navigate, typeInto, click, waitForSelector, waitFor, evaluate, getCookies, setExtraHttpHeaders, screenshot, close)"
  - "Fluxo do smoke web-login e signInWithEmailCode(page, email, context) para o skeleton (01-11)"
affects: [01-11 (cadastro usa useLogout, RequireSession, signInWithEmailCode), 01-14 (casca do app troca o SignedInPlaceholder), 01-15 (deploy precisa de VITE_SITE_URL), 01-16 (prints do manual com cdp-browser)]

tech-stack:
  added: []
  patterns:
    - "Toda chamada à API por useApiClient() → ApiClient.request(path, { method, body, schema }); nunca fetch solto"
    - "Componente visual puro em features/<f>/components; hooks com useMutation/useQuery; container junta os dois"
    - "Textos só de messages.ts; ?erro= traduzido por lista fechada"
    - "Testes de tela com renderApp(path, fake) sobre APP_ROUTES e createMemoryRouter"
    - "ui-guard.test.ts trava valor arbitrário, style, HTML cru, storage, document.cookie, @supabase, hex e espaçamento fora da escala em apps/web/src"

key-files:
  created:
    - apps/web/src/lib/api-client.ts
    - apps/web/src/lib/api-error.ts
    - apps/web/src/lib/messages.ts
    - apps/web/src/lib/safe-next-path.ts
    - apps/web/src/lib/web-env.ts
    - apps/web/src/lib/help-articles.ts
    - apps/web/src/lib/use-document-title.ts
    - apps/web/src/app/app-services.tsx
    - apps/web/src/app/query-client.ts
    - apps/web/src/app/router.tsx
    - apps/web/src/components/ui/{Button,Field,Input,Alert,Card,Logo,Icon,Spinner,HelpLink}.tsx
    - apps/web/src/features/session/{api/me-api.ts,hooks/use-me.ts,containers/RequireSession.tsx}
    - apps/web/src/features/auth/api/auth-api.ts
    - apps/web/src/features/auth/hooks/{use-email-code,use-resend-countdown,use-standalone-mode,use-logout}.ts
    - apps/web/src/features/auth/components/{EmailForm,CodePanel,GoogleButton}.tsx
    - apps/web/src/features/auth/containers/{LoginPage,ConfirmMagicLinkPage}.tsx
    - apps/web/src/styles/{tokens.css,app.css}
    - apps/web/src/assets/google-g.svg
    - apps/web/src/vite-env.d.ts
    - apps/web/test/ (12 arquivos de teste + fakes/fake-api-fetch.ts, fakes/fake-match-media.ts, render-app.tsx, setup.ts)
    - scripts/lib/cdp-browser.mjs
    - scripts/smoke/flows/web-login.mjs
    - tests/scripts/cdp-browser.test.ts
    - THIRD-PARTY-LICENSES.md
  modified:
    - apps/web/src/main.tsx
    - apps/web/vite.config.ts
    - apps/web/vitest.config.ts

key-decisions:
  - "O api-client tenta a renovação também no 401 UNAUTHENTICATED (o cookie de access vence junto com o JWT, em 15 min, e some do navegador); onSessionLost só dispara quando o /auth/refresh responde SESSION_EXPIRED, e o visitante sem cookie nenhum vai a /entrar sem o aviso de sessão"
  - "ApiClient é uma classe atrás de createApiClient e chega aos hooks por contexto (AppProviders/useApiClient); o fetch do navegador é passado como função própria (evita Illegal invocation)"
  - "Button em isLoading/isDisabled usa aria-disabled (não disabled) e ignora o clique, para não perder o foco nem gerar segundo envio"
  - "VITE_SITE_URL ausente vira http://localhost:4321 (build do smoke e vite dev); presente precisa ser https ou http://localhost"
  - "useLogout trata 401 no logout como sessão já encerrada: limpa e vai a /entrar?aviso=saiu"

requirements-completed: []   # ver "Requisitos": CONTA-01 e CONTA-05 dependem das plans 01-11/01-14/01-16

duration: ~50 min de trabalho ativo (16:17Z a 16:2xZ e 19:30Z a 19:55Z; pausa pelo limite de uso)
completed: 2026-12-11
commits: 17   # MEDIDO: git rev-list --count; 5 desta plan + 12 de outras plans (01-05, 01-08, 01-10) em paralelo no mesmo branch
plan_head_before: 5909977070f3d6ecdeefe74232258e756f9ac483
plan_head_after: 212acbf7c9565d4589d769e9741b778d8c60a8d5

actuals:
  tokens: 34500   # chars/4 dos 58 arquivos tocados pelos 5 commits desta plan
  tasks: 3
  commits: 17     # medido; desta plan: f088d0a, 1e0f7b1, 8ab42d6, 9e6cda5, 212acbf
---

# Phase 1 Plan 09: Tela de login do app (código do e-mail, Google, link mágico, sair da conta) Summary

**O app React ganhou o cliente HTTP único (`/api/v1`, mesma origem, `X-Audry-Client`, CSRF só em memória, renovação single-flight), os componentes base do tema café, a tela `/entrar` com Google como botão principal, e-mail com código de 6 dígitos (aberto no app instalado, reenvio em 60 s), `/entrar/confirmar` que só consome o link no toque, o `useLogout` e uma guarda de convenções da interface. No Edge headless real, o código do e-mail vira sessão só em cookie `HttpOnly`, sem nada em `document.cookie` nem no storage (`pnpm smoke:local --flow web-login`, 10/10).**

## Performance

- **Duration:** ~50 min de trabalho ativo, com uma pausa no meio pelo limite de uso
- **Started:** 2026-12-11T16:17Z
- **Completed:** 2026-12-11T19:55Z
- **Tasks:** 3/3
- **Files:** 58 (54 criados, 4 alterados)

## Accomplishments

- **Tracer (Tarefa 1):** `pnpm smoke:local --flow web-login` sai com 0 nas duas rodadas, antes e depois das Tarefas 2 e 3. O Edge headless, dirigido por CDP sem dependência nova, abre `http://localhost:8787/entrar`, digita o e-mail, toca "Receber link por e-mail", lê o código no Mailpit, toca "Digite o código do e-mail", digita o código e toca "Entrar com o código". As checagens são: (a) a URL sai de `/entrar`; (b) `__Host-audry-at` com `httpOnly` e `secure`; (c) `document.cookie` sem `audry`; (d) `localStorage` e `sessionStorage` vazios; (e) `fetch('/api/v1/me')` pela página dá 200. O IP fictício vai por `Network.setExtraHTTPHeaders`, para não esgotar o limite por IP do Durable Object entre execuções.
- **api-client:** um 401 renova uma vez e repete a chamada. Duas chamadas simultâneas com 401 geram um só `POST /auth/refresh` (teste com resposta segura até a liberação). Um 403 `CSRF_INVALID` busca o `/me`, guarda o token novo e repete. Erro vira `ApiError` com `status`, `code` e `fields`. Rede ou timeout de 15 s viram `NETWORK_ERROR`, e um corpo fora do contrato vira `INVALID_RESPONSE`.
- **Login (Tarefa 2):** os 10 comportamentos do bloco `behavior` têm teste. Erros 400, 429 e 503 aparecem com a frase do UI-SPEC e o que foi digitado continua no campo. `?erro=` vem de uma lista fechada e sai da URL (navegação `REPLACE`, mantendo o `next`). Também cobertos: `?aviso=saiu|sessao`, `next` externo virando `/` no link do Google e o `token_hash` fora do formato, que nem chega à API.
- **Sair da conta (Tarefa 3):** `useLogout` manda o CSRF e, só depois do 204, limpa o cache, o CSRF e vai a `/entrar?aviso=saiu`. Durante a chamada mostra "Saindo…" e ignora o segundo toque. Falha de rede mantém a sessão e o cache e mostra "Não deu para sair agora…".
- **ui-guard:** cobre os 15 casos e varre o `src` inteiro. A mutação pedida no plano foi feita: `p-[13px]` posto no `Card.tsx` fez o teste falhar com `components/ui/Card.tsx:9 classe com valor arbitrário entre colchetes`, e o arquivo foi restaurado.
- **Navegador real, 320/768/1280 px:** a tela `/entrar` não tem rolagem horizontal (`scrollWidth` igual à largura nas três). O `?erro=` saiu da barra, o erro do campo apareceu com a borda de erro, e a tela vira Card a partir de `md`. Prints só no rascunho local, fora do repositório.
- **Verificações:**
  - `pnpm test`: 66 arquivos, 618 passando e 1 pulado (herdado); `@audry/web` tem 12 arquivos e 111 testes.
  - `pnpm lint` e `pnpm typecheck` (7 pacotes) verdes.
  - `pnpm smoke:local --flow web-login` verde.

## Task Commits

1. **Tarefa 1 (tracer): código do e-mail no navegador real.** `f088d0a` (feat: api client, componentes base e guarda de sessão) e `1e0f7b1` (feat: login pelo código, driver CDP e fluxo web-login).
2. **Tarefa 2: Google, link mágico, código no app instalado, reenvio e erros.** `8ab42d6` (feat) e `9e6cda5` (test).
3. **Tarefa 3: sair da conta e guarda de padrões.** `212acbf` (feat + test).

Os outros 12 commits do intervalo medido são das plans 01-05, 01-08 e 01-10, feitas em paralelo.

## TDD Gate Compliance

O plano é `type: execute`, e as Tarefas 2 e 3 são `tdd="true"`. Os testes dessas tarefas foram escritos na mesma tarefa, logo depois do código, e não num commit RED separado; a Tarefa 2 tem o commit `test(web)` depois do `feat(web)`, como o plano pede. Para mostrar que os testes pegam regressão de verdade, houve a mutação do `ui-guard` (falhou e depois voltou ao verde) e o teste do G do Google, que falhou na primeira rodada por uma premissa errada (o Vitest põe o SVG inline) antes de ser corrigido.

## Decisions Made

Ver `key-decisions` no cabeçalho.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A renovação também acontece no 401 `UNAUTHENTICATED`**
- **Found during:** Tarefa 1, passo 2
- **Issue:** o cookie `__Host-audry-at` tem Max-Age de 900 s, o mesmo prazo do JWT. Quando ele vence, o navegador não manda mais o cookie, e a API responde `UNAUTHENTICATED`, não `SESSION_EXPIRED`. Renovar só no `SESSION_EXPIRED`, como o plano descreve, deslogaria todo dono a cada 15 minutos.
- **Fix:** qualquer 401 fora de `/auth/*` tenta uma renovação. Se o refresh responde `SESSION_EXPIRED` (refresh recusado), o app chama `onSessionLost('expired')` e mostra o aviso "Sua sessão acabou". Se responde `UNAUTHENTICATED` (sem cookie de refresh, caso do visitante novo), só repassa o 401, e o `RequireSession` leva a `/entrar?next=` sem aviso. Teste para os três casos.
- **Commit:** `f088d0a`

**2. [Rule 3 - Estrutura] Arquivos fora do `files_modified`**
- `apps/web/src/app/app-services.tsx`: `AppProviders` e `useApiClient`. Sem isso não há como injetar o cliente HTTP nos hooks (CLAUDE.md: dependência injetada).
- `apps/web/src/lib/use-document-title.ts`: título único por rota (UI-SPEC, Acessibilidade).
- `apps/web/test/render-app.tsx`: monta o app de verdade sobre o `FakeApiFetch`.
- Testes extras pela regra "toda função nova tem teste": `login-helpers.test.ts`, `require-session.test.tsx`, `query-client.test.ts` e `tests/scripts/cdp-browser.test.ts`, este para as partes puras do driver.

**3. [Rule 3 - Ordem] `Icon`, `Spinner` e `THIRD-PARTY-LICENSES.md` entraram já na Tarefa 1**
- O `Alert` exige ícone + texto, e o `RequireSession` usa o `Spinner`. O arquivo de licenças cita o Lucide (ISC, com o aviso MIT do Feather) e registra o "G" do Google como marca usada conforme as diretrizes de login.

**4. [Rule 2 - UX/A11y] Complementos de interface**
- O `Button` em `isLoading` usa `aria-disabled` e ignora o clique, em vez de `disabled`: assim o foco não se perde e o Enter não reenvia.
- O `Card` ganhou `isFlatOnMobile`: o login fica sem moldura no celular e vira cartão a partir de `md`, como pede o UI-SPEC B.
- O `useLogout` trata 401 como sessão já encerrada.
- `VITE_SITE_URL` ausente cai no site local. **A plan 01-15 precisa definir o valor** no build de dev.

**5. [Nota] Textos novos fora do UI-SPEC, para o dono revisar**
- "Digite os 6 números do código.": código vazio ou incompleto.
- "Entrando…": carregando do código e da confirmação.
- "Voltar para o login": link da tela de link vencido.
- "como entrar na Audry": assunto do `HelpLink`.
- Os títulos de aba "Entrar — Audry" e "Quase lá — Audry".

**6. [Nota] O gitleaks barrou um `token_hash` literal no teste**
- O valor virou `'fake_token_hash_'.padEnd(32, 'x')`. Nenhum segredo real.

---

**Total deviations:** 4 auto-fixes, 2 notas. **Impact:** nenhum controle afrouxado; nenhum pacote novo (T-01-SC). React, Router, Query e Testing Library já estavam aprovados.

## Known Stubs

| Arquivo | Linha | Motivo |
|---------|-------|--------|
| `apps/web/src/app/router.tsx` | 7 | `SignedInPlaceholder` (só o `h1` "Audry") na rota `/` autenticada. O cadastro chega na 01-11 e a casca do app na 01-14, que trocam esse marcador. |

## Issues Encountered

- O Vitest põe SVG inline (`data:`), enquanto o build (com `assetsInlineLimit: 0`) emite `assets/google-g-*.svg`. O teste confere a origem local, sem CDN, nos dois casos.
- Em ambiente `node` (o `ui-guard`), o `setup.ts` não tem `window`, então ele só prepara o DOM quando o DOM existe.

## Deferred Issues

- **Teste em aparelho (human-check da Tarefa 2):** Android e iPhone, com e sem o PWA instalado, para conferir o código aberto, os rótulos em 320 px e a contagem. Fica para a verificação da fase (`human_verify_mode: end-of-phase`). O login real com Google é da 01-16.
- **Link mágico no navegador real:** a rota `POST /auth/magic-link/confirm` foi entregue pela 01-08 no meio desta execução (`9fdad1a`). A tela foi provada contra o `FakeApiFetch`; o fluxo ponta a ponta no navegador pode entrar no smoke da 01-11 ou da 01-16.
- **Contagem regressiva para leitor de tela:** hoje ela não é anunciada a cada segundo, como pede o UI-SPEC. Também não há anúncio quando o botão libera; ele só muda o rótulo. Melhoria pequena, para a revisão de UI.
- **Preload do woff2 crítico (UI-SPEC, Font):** não entrou. A fonte usa `font-display: swap`.

## Security Review (skill seguranca, §9)

- **Escopo:** sessão no navegador, requisições HTTP (`api-client`), formulários de login, renderização de parâmetros da URL (`?erro=`, `?next=`, `token_hash`) e um script local que abre o navegador (`spawn` sem shell, com argumentos em lista).
- **Varredura do diff:**
  - Nada de Web Storage, `innerHTML`, `dangerouslySetInnerHTML`, `eval`, `console.log`, `Math.random`, `location.href =`, CORS ou `err.stack`.
  - As únicas menções a `localStorage` e `sessionStorage` estão no smoke, que confere que estão vazios, e no próprio `ui-guard`.
  - O gitleaks passou em todos os commits.
- **Lógica:**
  - O front não decide autorização: o `RequireSession` é só UX.
  - O `next` passa pela mesma regra do Worker (recusa `//x`, `/\x`, `https://x`, controles e mais de 200 caracteres).
  - O `?erro=` vem de lista fechada e é mostrado só como frase de `messages.ts`, nunca o valor recebido.
  - O `token_hash` só vai à API depois do toque e só se tiver o formato do contrato (T-01-34). O CSRF fica numa propriedade privada do cliente, nunca em storage.
  - A sessão vive só em cookie `HttpOnly`, comprovado no navegador real (T-01-31).
  - O logout só limpa o estado local depois da confirmação do servidor.
- **Riscos remanescentes:** (baixo) o bundle tem 455 kB (140 kB gzip), por causa do Zod e do React. Divisão por rota fica para a fase do PWA.

## Requisitos

- **CONTA-01 (não marcado):** o lado web está pronto, com Google como botão principal e link para `/api/v1/auth/google/start`. O texto do requisito pede "chega ao passo 1 do cadastro em até 2 toques, no Android e no iPhone, inclusive com o PWA instalado": o cadastro é da 01-11, e o teste em aparelho e com o Google real é da 01-16 (Pitfall 11).
- **CONTA-02:** já estava marcado. Esta plan entrega a tela: envio com resposta genérica, código e confirmação do link por toque.
- **CONTA-05 (não marcado):** o servidor já invalida a sessão (01-06), e o `useLogout` limpa o cache e o CSRF (provado por teste). Falta o botão "Sair da conta" em toda tela, que é do cabeçalho do cadastro (01-11) e da casca do app (01-14).

## Manual do usuário

Não houve artigo novo nesta plan. O artigo "Primeiros passos" (`7ad0ee6`, plan 01-10) já descreve a entrada pelo Google e pelo código, e os prints com o `cdp-browser` são da 01-16.

## Next Phase Readiness

- **01-11:**
  - `signInWithEmailCode(page, email, context)` já vem exportado de `scripts/smoke/flows/web-login.mjs`.
  - `useLogout` para o cabeçalho do cadastro.
  - Para o redirecionamento ao `/cadastro/{passo}`, ampliar o `RequireSession` (ou criar uma guarda própria) quando o `/me` ganhar `nextStep`.
  - Toda tela nova passa automaticamente pelo `ui-guard`.
- **01-14:** trocar o `SignedInPlaceholder` pela casca do app.
- **01-15:** definir `VITE_SITE_URL` (https) no build de dev.

## Self-Check: PASSED
