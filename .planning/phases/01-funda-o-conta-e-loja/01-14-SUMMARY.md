---
phase: 01-funda-o-conta-e-loja
plan: 14
subsystem: web-shell, stores-api, pwa
tags: [app-shell, minha-loja, idor, error-pages, manifest, pwa, store-settings]
status: complete
requires:
  - 01-11 (cadastro passo 1, useLogout, OnboardingHeader)
  - 01-12 (PlanForm com showValidFrom, PUT do plano)
  - 01-13 (usePromotionManager, PromotionList, PromotionForm, RemovePromotionDialog)
provides:
  - AppShell (TopBar, TabBar, SideMenu, AccountAvatar, AccountSheet) com "Sair da conta" em toda tela logada
  - /minha-loja com Dados da loja, Plano do iFood (#plano) e Promoções
  - PATCH /api/v1/stores/:storeId/settings (adição aprovada pelo dono)
  - telas de 404, 403 e erro de renderização (RouteErrorBoundary)
  - manifest.webmanifest, favicon e ícones do PWA (casca; service worker é da fase 6)
  - teste de registro de rotas IDOR e smoke idor com dois donos reais
affects:
  - 01-15 / 01-16 (verificação da fase, teste no iPhone do CONTA-01)
tech-stack:
  added: []
  patterns:
    - handle de rota (AppRouteHandle.help) + useMatches para o "?" da página na TopBar e no PageHeader
    - contexto InsideAppShell para o FormActionBar parar acima da TabBar (utilitário bottom-tabbar)
    - erros de acesso à loja (404/403 do GET) viram tela própria via storeAccessErrorKind
    - varredura de app.routes com :storeId para provar 404 uniforme a cada rota nova
key-files:
  created:
    - apps/api/src/modules/stores/application/update-store-profile.ts
    - apps/api/src/modules/stores/http/store-settings-routes.ts
    - apps/api/src/modules/stores/infra/db-store-profile-updater.ts
    - apps/api/test/idor-route-registry.test.ts
    - apps/api/test/store-settings-routes.test.ts
    - packages/db/test/store-profile.integration.test.ts
    - scripts/smoke/flows/idor.mjs
    - apps/web/src/components/ui/AppShell.tsx
    - apps/web/src/components/ui/TopBar.tsx
    - apps/web/src/components/ui/TabBar.tsx
    - apps/web/src/components/ui/SideMenu.tsx
    - apps/web/src/components/ui/AccountAvatar.tsx
    - apps/web/src/features/session/components/AccountSheet.tsx
    - apps/web/src/features/store/containers/MyStorePage.tsx
    - apps/web/src/features/store/components/StoreProfileSection.tsx
    - apps/web/src/features/store/components/PlanSection.tsx
    - apps/web/src/features/store/components/PromotionsSection.tsx
    - apps/web/src/app/errors/NotFoundPage.tsx
    - apps/web/src/app/errors/ForbiddenPage.tsx
    - apps/web/src/app/errors/RouteErrorBoundary.tsx
    - apps/web/src/app/session-lost.ts
    - apps/web/public/manifest.webmanifest
    - apps/web/brand/icon-source.html
    - apps/web/brand/icon-maskable-source.html
  modified:
    - packages/db/src/stores-repository.ts
    - apps/api/src/app.ts
    - apps/web/src/app/router.tsx
    - apps/web/src/main.tsx
    - apps/web/index.html
    - apps/web/src/features/onboarding/containers/OnboardingStoreStep.tsx
    - apps/web/src/features/home/containers/HomePage.tsx
    - apps/web/src/lib/messages.ts
    - packages/brand-tokens/src/tokens.css
    - scripts/smoke-local.mjs
    - docs/manual/01-primeiros-passos.md
decisions:
  - "01-14: PATCH /stores/:storeId/settings (adição aprovada pelo dono em 2026-12-12) reusa o StoreProfileInputSchema do passo 1 (.strict), protectedMutation, withUserTx + is_store_member e o mesmo 404 uniforme; responde 204"
  - "01-14: passo 1 do cadastro com loja criada salva pelo PATCH /settings e segue ao passo 2 (fim do 409 ignorado)"
  - "01-14: rota desconhecida fica dentro da casca (Sair da conta à mão, CONTA-05); sem sessão a guarda leva ao login"
  - "01-14: 404 e 403 do GET da loja na Início e em Minha loja mostram a mesma tela da rota desconhecida (T-01-48)"
  - "01-14: idor-route-registry varre app.routes com :storeId (mínimo 9) e falha se rota nova devolver algo diferente de 404 NOT_FOUND a outro dono"
  - "01-14: ícones do PWA renderizados por render-png a partir de HTML medido em vh (Edge headless não encolhe a janela abaixo de ~500px)"
metrics:
  duration: 34min
  completed: 2026-12-12
  started: 2026-12-12T11:41:28Z
actuals:
  tokens: 45000
  tasks: 3
  commits: 9
commits: 9
plan_head_before: 15435a9157614a7ee22e53854b53a6339c7d72a6
plan_head_after: ec548f16006f678f59ee336eb9146d8c76478a55
---

# Phase 01 Plan 14: Casca do app, Minha loja, telas de erro e manifesto Summary

Casca do app (TopBar 64px, TabBar fixa, SideMenu espresso de 16rem) com "Sair da conta" em toda tela logada, `/minha-loja` editando dados da loja, plano e promoções, `PATCH /stores/:storeId/settings` sob RLS com 404 uniforme provado por varredura de rotas e smoke com dois donos reais, telas de 404/403/erro e o manifesto do PWA com ícones gerados das cores do tema café.

## O que foi entregue

### Task 1 (tracer): IDOR em toda rota de loja
- `apps/api/test/idor-route-registry.test.ts`: lista as rotas de `app.routes` com `:storeId` (9 rotas, sem `ALL`), chama cada uma como outro dono com corpo válido e exige `404 NOT_FOUND`; também com id aleatório; confere que os dados do dono A ficam intactos; um teste meta prova que uma rota "vazada" é denunciada. Mutação verificada: tirar o `throw` do caso de uso do PATCH fez a varredura falhar.
- `scripts/smoke/flows/idor.mjs`: dois donos reais no stack local (A cria loja, plano e cupom; B cria a própria loja); B chama as 9 rotas de A e recebe 404; dados de A intactos; controle positivo (A edita a própria loja: 204 e nome muda). `pnpm smoke:local --flow idor`: OK.

### Adição aprovada pelo dono (2026-12-12): editar os dados da loja
- DB: `updateStoreProfile(tx, storeId, profile)` em `packages/db` (UPDATE só com `private.is_store_member(id)`, sem `auth.*` no SQL da aplicação); 4 testes de integração (própria loja, loja de B inalterada, uuid aleatório, uuid malformado). `pnpm test:db` 59/59.
- API: `PATCH /api/v1/stores/:storeId/settings` com `protectedMutation` (Origin, JSON, sessão, CSRF), `StoreProfileInputSchema` `.strict()`, 204; 404 uniforme para loja alheia, inexistente ou id malformado; 422 para corpo inválido ou campo extra. 7 testes de rota; entrou na varredura IDOR e no smoke.
- Web: seção "Dados da loja" em Minha loja (StoreProfileForm com initialDraft, "Salvar dados" / "Descartar alteração", aviso "Dados salvos."); o passo 1 com loja criada salva pelo PATCH e segue ao passo 2.

### Task 2: casca do app e Minha loja
- AppShell com TopBar (Logo, "?" da página, botão da conta 44px), TabBar fixa no celular (Início, Minha loja; `aria-current`), SideMenu espresso a partir de `md` (nome da loja, e-mail, "Sair da conta" com `useLogout`, "Saindo…", alerta de falha de rede). AccountSheet (Modal bottom) com nome, e-mail e "Sair da conta" (`useLogout`). AccountAvatar só aceita `https://lh3.googleusercontent.com` (`referrerPolicy="no-referrer"`, `alt=""`), senão a inicial.
- MyStorePage (`/minha-loja`, h1 "Minha loja" com foco, título próprio): Dados da loja, Plano do iFood (`id="plano"`, foco no título quando aberto por `#plano`, PlanForm com "Vale desde"), Promoções (reuso de usePromotionManager, PromotionList, PromotionForm, RemovePromotionDialog).
- Início migrada para a casca (cabeçalho temporário e SignOutButton saíram).

### Task 3: telas de erro e manifesto
- NotFoundPage ("Não achamos essa página." + "Voltar ao início"), ForbiddenPage ("Você não tem acesso a essa loja."), RouteErrorBoundary como `errorElement` ("Algo deu errado aqui. Tente de novo." + "Recarregar a página", sem detalhe técnico). 404/403 do GET da loja mostram a mesma tela (T-01-48). Rota desconhecida dentro da casca.
- `onSessionLost` extraído para `app/session-lost.ts` (limpa o cache do TanStack Query e o CSRF, vai a `/entrar?aviso=sessao`); o login mostra "Sua sessão acabou. Entre de novo." (testado).
- `manifest.webmanifest` (Audry, pt-BR, standalone, `/`, theme #7A5135, background #FBF7F2, 192, 512, maskable 512), `favicon.svg` (mascote claro), `apple-touch-icon` 180, fontes HTML em `apps/web/brand/` só com cores de `colorValues`; `index.html` liga tudo sem script/estilo inline. `manifest.test.ts` lê o tamanho do cabeçalho PNG. Smoke ganhou o check `(e) GET /manifest.webmanifest = 200`.

## Verificação
- `pnpm test`: 98 arquivos, 996 passaram, 1 pulado. `pnpm lint` e `pnpm typecheck`: exit 0. `pnpm test:db`: 59/59 (após a mudança de DB).
- `pnpm smoke:local --flow onboarding`: OK, com CSP sem inline em `/` e `/cadastro/1` e `/manifest.webmanifest` 200. `pnpm smoke:local --flow idor`: OK.
- Ícones conferidos olhando os PNG gerados (mascote inteiro e centrado; maskable dentro da zona segura).
- Human-check em 320/768/1280 px não rodou (fim de fase): registrado como `unrun-verify` no WINDOWS.

## Requisitos
- CONTA-05: provado ("Sair da conta" na casca — TopBar/AccountSheet e SideMenu —, no cabeçalho do cadastro e na tela de rota desconhecida; servidor invalida e o cache é limpo, testes de app-shell e 01-11).
- CONTA-07: provado (plano no cadastro, 01-12, e edição em Minha loja com "Vale desde").
- CONTA-08: provado (promoções no cadastro, 01-13, e em Minha loja: adicionar, editar, remover).
- CONTA-12: já marcado; reforçado pela varredura IDOR e pelo smoke de dois donos.
- CONTA-01: NÃO marcado — depende do teste no iPhone com o PWA instalado (plan 01-16). O manifesto e os ícones desta plan são pré-requisito.

## Novas frases de interface (para revisão do dono)
Fora do UI-SPEC ou criadas nesta plan:
- "Menu principal" (rótulo da navegação para leitor de tela)
- "Abrir menu da conta" (rótulo do botão do avatar)
- "Minha loja — Audry" (título da aba) e "<frase do erro> — Audry" nas telas de erro
- "Dados da loja", "Nome", "Editar dados", "Salvar dados", "Dados salvos." (seção da adição aprovada)
- "Plano do iFood", "Vale desde dd/mm/aaaa", "Editar plano", "Salvar plano", "Plano salvo.", "Descartar alteração", "Promoções", "Adicionar promoção" (já usadas no manual 02/03; conferir se batem com o UI-SPEC)
- Manifesto: description "Auditora de bolso do dono de delivery: confere os repasses do iFood e mostra o dinheiro cobrado a mais."
- Manual 01: seções "Andar pela Audry", "Mudar os dados da loja" e "Se a página não abrir".

## Deviations from Plan

### Owner-approved addition
- PATCH `/stores/:storeId/settings` + seção "Dados da loja" + passo 1 salvando pelo PATCH (decisão do dono de 2026-12-12). Commits e382094, 822deb0, 5e9cee6.

### Auto-fixed / added
1. **[Rule 3 - Blocking] tokens.css fora da lista da plan** — `--container-sidebar: 16rem` e utilitários `pb-tabbar` / `bottom-tabbar` (4rem + safe-area) para a TabBar fixa não cobrir o conteúdo nem o FormActionBar; a escala fechada de Tailwind não tinha esses valores. Commit 3d5d888.
2. **[Rule 2 - Missing critical] 404/403 do GET da loja na Início e em Minha loja** viram a tela de 404/403 (`storeAccessErrorKind`), não o alerta genérico. Commit 487fbd4.
3. **[Rule 2 - CONTA-05] rota desconhecida dentro da casca** — a primeira versão (rota `*` solta) mostrava a 404 sem "Sair da conta" para quem está logado. Commit ec548f1.
4. **[Rule 1 - Bug] render-png com vmin cortava ícones pequenos** — Edge headless não encolhe a janela abaixo de ~500px; os HTML passaram a medir em vh. Registrado na memória (tool-quirks). Commit c8a0ba4.
5. **Refactors para não duplicar** — `StoreFacts`, `PromotionPanels`, `LoadFailedAlert`, `plan-editing.ts`, `calendar-date-format.ts`, helpers de `store-profile-validation`, `SectionCard`, `PageHeader`, `page-help`. Commits 3d5d888, 5e9cee6.
6. **Teste meta no idor-route-registry** (rota vazada é denunciada) e **controle positivo no smoke idor**. Commit b49fa8d.
7. **Smoke**: check `(e) GET /manifest.webmanifest`. Commit c8a0ba4.
8. **`mobile-web-app-capable` e `apple-mobile-web-app-title`** no index.html além do pedido.

## Known Stubs
Nenhum. WINDOWS 2 (SignedInPlaceholder), 3 (/minha-loja), 6 (/minha-loja#plano) e 7 (409 no passo 1) marcados como fixed.

## Deferred Issues
- Links "Editar minha loja" / "Informar plano" da Início usam `Button href` (âncora simples): recarregam a página inteira em vez de navegar pelo router. Funciona; melhorar quando o Button ganhar modo de link do router.
- Human-check visual 320/768/1280 px (WINDOWS unrun-verify) para a verificação da fase.
- Decisão do dono ainda aberta (não implementada): refresh-reuse do GoTrue / `is_session_active` (01-15).

## Revisão de segurança (skill seguranca, seção 9)
- Autorização: PATCH novo com sessão + CSRF + Origin; RLS `is_store_member` no UPDATE; 404 uniforme (sem distinguir alheia/inexistente/malformada); varredura automática de toda rota `:storeId` + smoke com dois donos reais.
- Validação: Zod `.strict()` (campo extra como `storeId` no corpo → 422); trim no servidor.
- SQL da aplicação não cita `auth.*`; nada de `service_role`.
- Front: avatar só de `lh3.googleusercontent.com` com `no-referrer` (casa com `img-src` da CSP); nenhum script/estilo inline novo (teste do index.html e smoke da CSP); telas de erro sem mensagem técnica; sessão perdida limpa cache e CSRF.
- Nenhum segredo, PII ou dependência nova.

## Self-Check: PASSED
