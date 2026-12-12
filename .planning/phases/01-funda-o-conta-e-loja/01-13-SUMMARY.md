---
phase: 01-funda-o-conta-e-loja
plan: 13
subsystem: onboarding
tags: [promotions, campaigns, onboarding, rls, anti-idor, hono, zod, react, tanstack-query, modal, smoke, cdp]
status: complete

# Dependency graph
requires:
  - phase: 01-03
    provides: withUserTx, private.is_store_member, rls-catalog, seedTwoStores/asUser
  - phase: 01-06
    provides: protectedMutation, requireSession, parseJsonBody, FakeClock, TestApi/buildTestDeps
  - phase: 01-09
    provides: api-client, Button, Field, Input, Alert, Card, Skeleton, HelpLink, helpArticleUrl, renderApp/FakeApiFetch, ui-guard
  - phase: 01-11
    provides: StoreSummarySchema, StoreSummaryCard, OnboardingRedirect, STEP_PATHS, OnboardingHeader, smoke skeleton
  - phase: 01-12
    provides: nextStep promotions, readStoreIdParam, storeNotFound, todayInSaoPaulo, toPercentLabel/toRateString, saveFailureMessage, smoke plan
provides:
  - "Migration 20261211130500_store_campaigns.sql: store_campaigns e store_campaign_weekdays (FK composta (campaign_id, store_id) ON DELETE CASCADE), CHECKs, índices, políticas SELECT/INSERT/UPDATE/DELETE TO audry_app"
  - "packages/db: listCampaigns, findCampaign, insertCampaign, updateCampaign, endCampaign, deleteCampaign, countCampaigns, countOpenCampaigns (sempre store_id + id); markOnboardingCompleted"
  - "Contratos: CAMPAIGN_TYPES, WEEKDAYS, CampaignDiscountSchema, CampaignInputSchema, CampaignViewSchema, CampaignListSchema, isDiscountAllowed, DecimalRateSchema; StoreSummary.campaignCount"
  - "API: GET/POST /stores/:storeId/campaigns, PATCH/DELETE /stores/:storeId/campaigns/:campaignId, POST .../:campaignId/end, POST /stores/:storeId/onboarding/complete; MAX_OPEN_CAMPAIGNS_PER_STORE; CampaignStore/OnboardingCompleter; UnprocessableError; campaignNotFound; readCampaignIdParam"
  - "Fakes: FakeCampaignStore, FakeOnboardingCompleter"
  - "Web: SegmentedControl, WeekdayChips, Modal (center/bottom), Button.ref, PromotionForm, PromotionCard, PromotionList, RemovePromotionDialog, promotion-form-draft, usePromotionManager, useCampaigns, useSaveCampaign/useEndCampaign/useRemoveCampaign, useCompleteOnboarding, OnboardingPromotionsStep (/cadastro/3), campaign-summary (describeCampaign, campaignTitle, campaignDetail, describeWeekdays, isCampaignEnded), money-format, toApiError, campaignCountLabel; linha Promoções no StoreSummaryCard"
  - "Smoke: scripts/smoke/flows/onboarding.mjs; skeleton conclui o cadastro pelas saídas dos passos 2 e 3; plan.mjs exporta chooseDeliveryPlan; skeleton.mjs exporta APP_URL"
affects: [01-14 (Minha loja reaproveita usePromotionManager, PromotionList com onAdd, PromotionForm e RemovePromotionDialog; Modal placement bottom para a folha da conta; edição do perfil da loja decidida pelo dono para a 01-14), 01-15 (smoke remoto pode reaproveitar o fluxo onboarding), 01-16 (prints do passo 3)]

tech-stack:
  added: []
  patterns:
    - "Cadeia loja → promoção: toda consulta e escrita filtra store_id E id; o banco reforça com a FK composta dos dias; formato inválido, inexistente, de outra loja e de loja alheia dão o mesmo 404"
    - "Lista de loja alheia responde 404 (isStoreVisible), nunca lista vazia que confirmaria o id"
    - "Mutação sem corpo útil manda {} (requireJson do protectedMutation)"
    - "Hook de tela (usePromotionManager) junta consulta, formulário, encerrar, remover e aviso de sucesso para ser reaproveitado entre passo 3 e Minha loja"
    - "422 de regra de negócio com código próprio (UnprocessableError) e frase do app por código"

key-files:
  created:
    - supabase/migrations/20261211130500_store_campaigns.sql
    - packages/db/src/campaigns-repository.ts
    - packages/db/test/campaigns.integration.test.ts
    - packages/contracts/src/{campaign.ts,decimal-rate.ts}
    - packages/contracts/test/campaign.test.ts
    - apps/api/src/modules/stores/domain/campaign-limits.ts
    - apps/api/src/modules/stores/application/{campaign-store,campaign-mapping,list-campaigns,save-campaign,end-campaign,remove-campaign,complete-onboarding}.ts
    - apps/api/src/modules/stores/infra/{db-campaign-store,db-onboarding-completer}.ts
    - apps/api/src/modules/stores/http/{campaign-routes,onboarding-completion-routes}.ts
    - apps/api/test/{campaign-routes,end-campaign,onboarding-completion}.test.ts
    - apps/api/test/fakes/{fake-campaign-store,fake-onboarding-completer}.ts
    - apps/web/src/components/ui/{SegmentedControl,WeekdayChips,Modal}.tsx
    - apps/web/src/lib/{campaign-summary,money-format}.ts
    - apps/web/src/features/store/{promotion-form-draft.ts,api/campaigns-api.ts,hooks/use-campaigns.ts,hooks/use-campaign-mutations.ts,hooks/use-promotion-manager.ts}
    - apps/web/src/features/store/components/{PromotionForm,PromotionCard,PromotionList,RemovePromotionDialog}.tsx
    - apps/web/src/features/onboarding/{hooks/use-complete-onboarding.ts,containers/OnboardingPromotionsStep.tsx}
    - apps/web/test/{campaign-summary.test.ts,modal.test.tsx,promotion-form.test.tsx,promotion-list.test.tsx,onboarding-promotions-step.test.tsx}
    - scripts/smoke/flows/onboarding.mjs
  modified:
    - packages/db/src/stores-repository.ts
    - packages/contracts/src/{ifood-plan.ts,store.ts}, packages/contracts/test/onboarding.test.ts
    - apps/api/src/{app.ts,production-deps.ts}, apps/api/src/shared/{errors.ts,http/request-services.ts}
    - apps/api/src/modules/stores/{application/store-not-found.ts,http/store-id-param.ts,infra/db-store-reader.ts}
    - apps/api/test/{fakes/test-deps.ts,store-routes.test.ts}
    - apps/web/src/app/router.tsx, apps/web/src/lib/{messages.ts,api-error.ts}
    - apps/web/src/components/ui/Button.tsx
    - apps/web/src/features/session/onboarding-step-path.ts
    - apps/web/src/features/onboarding/api/onboarding-api.ts
    - apps/web/src/features/store/hooks/use-save-ifood-plan.ts
    - apps/web/src/features/home/components/StoreSummaryCard.tsx
    - apps/web/test/{home-page,onboarding-redirect,onboarding-plan-step,onboarding-store-step}.test.tsx
    - scripts/smoke/flows/{skeleton,plan}.mjs
    - docs/manual/03-promocoes.md

key-decisions:
  - "PATCH da promoção troca tudo (mesmo CampaignInputSchema do POST); data ausente = sem início ou fim (null)"
  - "Taxa de desconto vai de 0,0001 a 1 (0% não é desconto); valor em R$ de R$ 0,01 a R$ 99.999,99 (teto do executor, sem requisito)"
  - "Encerrada = fim hoje ou antes: Encerrar some do cartão; a API grava fim = hoje, devolve sem mudar se o fim já passou e recusa com 422 CAMPAIGN_NOT_STARTED se o início é futuro"
  - "Teto de 20 abertas: criar conta só se a nova está aberta; editar só conta se reabrir uma encerrada"
  - "Lista de promoções de loja alheia responde 404 (não lista vazia)"
  - "Conclusão do cadastro é idempotente (onboarding_completed_at só grava se nulo) e não exige plano nem promoção (D-03)"
  - "Linha Promoções da Início conta todas as promoções cadastradas (abertas e encerradas)"
  - "STEP_PATHS.promotions = /cadastro/3: com o cadastro em aberto, / deixa de ser tela de passo; o smoke skeleton chega à Início por 'Faço depois' nos passos 2 e 3"
  - "CommissionRateSchema passou a ser o DecimalRateSchema comum (comissão e desconto em %), sem mudar o formato"

requirements-completed: []   # CONTA-08 fica pendente: falta "em Minha loja" (01-14). CONTA-06 e CONTA-12 já estavam marcados (ver Requisitos)

duration: ~40 min de trabalho (2026-12-11 20:53Z a 2026-12-12 11:37Z, com pausa pelo limite de uso)
completed: 2026-12-12
commits: 6
plan_head_before: ab1468c2a393b004034ea330d0b0f8f0f97eb77d
plan_head_after: 2383eb469dada2aea41d21038011641a1217e138

actuals:
  tokens: 56400   # chars/4 do diff ab1468c..2383eb4 (225.600 caracteres, 73 arquivos)
  tasks: 3
  commits: 6
---

# Phase 1 Plan 13: Promoções no passo 3, conclusão do cadastro e linha Promoções na Início Summary

**No passo 3 (`/cadastro/3`) o dono cadastra as promoções que ele mesmo ativou: tipo (Cupom, Desconto em item, Entrega grátis, % no cardápio), valor em R$ ou % conforme o tipo, início e fim opcionais e os dias da semana em linhas explícitas (`store_campaigns` + `store_campaign_weekdays`, RLS por loja e FK composta que impede cruzar lojas). Encerrar grava o fim com hoje em São Paulo, sem confirmação; Remover pede confirmação com "Manter promoção" focado. "Concluir cadastro", "Não ativei nenhuma promoção" e "Faço depois" chamam `POST /stores/:storeId/onboarding/complete` e levam à Início, que mostra "Plano Entrega · comissão 23%" e "1 promoção cadastrada". Provado no Edge headless real por `pnpm smoke:local --flow onboarding`.**

## Performance

- **Duration:** ~40 min de trabalho efetivo (houve pausa pelo limite de uso entre a Tarefa 1 da API e a web)
- **Started:** 2026-12-11T20:53Z
- **Completed:** 2026-12-12T11:37Z
- **Tasks:** 3/3
- **Files:** 73 (4.615 linhas a mais, 42 a menos)

## Accomplishments

- **Tracer (Tarefa 1):** `pnpm smoke:local --flow onboarding --flow skeleton --flow plan` passou na primeira rodada e de novo no fim (com `web-login`). Checagens do `onboarding`: passos 1 e 2 levam ao passo 3, cupom salvo ("Cupom de R$ 10,00" e "Todos os dias · Sem data definida" na página), cadastro concluído (URL `/`), Início com "Plano Entrega · comissão 23%" e "1 promoção cadastrada", e `/cadastro/1` recarregado volta para `/`.
- **Banco:** `supabase db reset` aplica as 6 migrations sem erro. `pnpm test:db` 55/55 (43 antigas + 12 novas). O `rls-catalog` cobre as duas tabelas sem mudança. Como `audry_app`, prova: gravar e ler com os dias; editar troca campos e dias; encerrar; contagens de abertas e total; remover apaga os dias em cascata; CHECK recusa valor duplo, taxa fora de 0 a 1 e fim antes do início; A não lê, não altera e não apaga promoções nem dias de B; pela cadeia loja → promoção, A não alcança a promoção de B; A não grava na loja B (42501); dia com `store_id` de A apontando para a promoção de B falha pela FK composta (23503); A não move a promoção para B (WITH CHECK); A não conclui o cadastro de B; a conclusão grava uma vez só.
- **API:** 279 testes. Rotas com 404 igual para id malformado, inexistente, de outra loja e de loja alheia (8 casos cruzados em PATCH, end e DELETE), regras por tipo com 422 apontando o campo, `strictObject`, 403 sem CSRF sem gravar, teto de 20 abertas (encerradas não contam) e os casos do encerrar (sem fim, fim futuro, já encerrada, início futuro, início hoje).
- **Web:** passo 3 com título focado, `<title>`, barra "Passo 3 de 3 · Promoções" e `HelpLink` do artigo 3. Formulário no lugar do rodapé, erros com foco no primeiro inválido, valor conforme o tipo, `WeekdayChips` (48×48, `flex-wrap` gap 8) com "Todos os dias" e "Vale em: …". Lista com esqueleto, erro com "Tentar de novo", vazio com o texto e o link do artigo 3, contador com plural e cartões com Editar, Encerrar (some se encerrada) e Remover. `Modal` com foco preso, Esc, toque no fundo e devolução do foco.
- **Verificações finais:** `pnpm test` 92 arquivos (917 passando, 1 pulado herdado); `pnpm lint`, `pnpm typecheck` e `pnpm test:db` (55/55) verdes; smoke `onboarding`, `skeleton`, `plan` e `web-login` verdes.

## Task Commits

1. **Tarefa 1 (tracer): passo 3 grava o cupom, conclui e a Início mostra 1 promoção.**
   - `b95258b` feat(db): tabelas, RLS e repositório.
   - `093019f` feat(api): contratos, GET/POST/PATCH das promoções, conclusão do cadastro, `campaignCount`.
   - `d18835b` feat(web): `/cadastro/3`, componentes, smoke `onboarding`, skeleton ajustado.
2. **Tarefa 2: encerrar, remover, regras, limite e isolamento.** `a58c66c` feat(api).
3. **Tarefa 3: estados da lista e do formulário, confirmação de remoção.** `d5c7cd3` feat(web). Depois `2383eb4` docs(manual).

## Tracer feedback gate

Modo interativo (`auto_advance: false`), `human_verify_mode` padrão `end-of-phase`, e o `<verify>` do tracer é só automático. O gate foi rodar a verificação de novo: o smoke `onboarding` e a suíte da API passaram, e a expansão seguiu sem checkpoint.

## TDD Gate Compliance

O plano é `type: execute`; as Tarefas 2 e 3 são `tdd="true"`. Os testes foram escritos logo depois do código e entraram nos commits das tarefas; não houve commit RED separado. Um teste falhou de verdade antes de passar: o erro de campo vindo da API no `PromotionForm` perdia o foco para o efeito de abertura do formulário; o componente foi corrigido (ordem dos efeitos), não o teste.

## Decisions Made

Ver `key-decisions` no cabeçalho.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Ordem] Componentes da Tarefa 3 entraram no commit web da Tarefa 1**
- `Modal`, `RemovePromotionDialog`, as ações Encerrar/Remover dos cartões e os hooks de encerrar e remover já estão em `d18835b`: o passo 3 e os cartões usam esses arquivos, e separar deixaria o commit sem compilar. A Tarefa 3 (`d5c7cd3`) trouxe os testes do comportamento e a correção de foco.

**2. [Rule 3 - Hand-off] Smoke `skeleton` ajustado**
- Com `STEP_PATHS.promotions = /cadastro/3`, abrir `/` com o cadastro em aberto leva ao passo certo. O skeleton agora toca "Faço depois" nos passos 2 e 3 (o do passo 3 conclui) e só então confere a Início.

**3. [Rule 2 - Correção] Lista de loja alheia responde 404**
- O plano só falava de 404 nas rotas de promoção. Sem conferir a loja, `GET .../campaigns` de loja alheia devolveria lista vazia (200), diferente de uma loja inexistente com formato errado. `isStoreVisible` dá o mesmo 404.

**4. [Rule 2 - Correção] Encerrar com início futuro e reabertura no teto**
- `CAMPAIGN_NOT_STARTED` (do plano) evita gravar fim antes do início, que o CHECK recusaria com 500. Editar uma promoção encerrada para reabri-la também passa pelo teto de 20.

**5. [Rule 3 - Estrutura] Arquivos fora do `files_modified`**
- `campaign-mapping.ts`, `list-campaigns.ts`, `db-onboarding-completer.ts`, `fake-onboarding-completer.ts` (porta própria da conclusão), `decimal-rate.ts` (taxa comum à comissão e ao desconto), `promotion-form-draft.ts` (regras puras do formulário), `use-promotion-manager.ts` (lógica de tela reaproveitável na 01-14), `money-format.ts`, `errors.ts` (`UnprocessableError`), `store-not-found.ts` (`campaignNotFound`), `store-id-param.ts` (`readCampaignIdParam`), `api-error.ts` (`toApiError`, que tirou a cópia de `use-save-ifood-plan.ts`), `Button.tsx` (prop `ref`, para o foco em "Manter promoção"), `onboarding-api.ts` (`completeOnboarding`), `plan.mjs`/`skeleton.mjs` (exportam helpers).
- `next-onboarding-step.ts`, `db-me-reader.ts`, `me.ts` e `OnboardingRedirect.tsx`: sem mudança. A 01-12 já tinha `promotions` e `hasPlan`; o mapa do passo fica em `onboarding-step-path.ts`. `next-onboarding-step.test.ts` já cobria os 4 casos.

**6. [Nota] Commits intermediários**
- `093019f` deixa os testes da web vermelhos (os fixtures do resumo ainda sem `campaignCount`); `d18835b` corrige. A ponta do branch está verde.

---

**Total deviations:** 5 auto-fixes, 1 nota. **Impact:** nenhum controle afrouxado; nenhum pacote novo (T-01-SC).

## Textos novos fora do UI-SPEC (para o dono revisar)

- "como cadastrar suas promoções": assunto do `HelpLink` do passo 3.
- "Como cadastrar promoções": texto do link do artigo 3 no estado vazio da lista.
- "Concluindo…": rótulo do botão de saída do passo 3 enquanto conclui.
- "Desconto em reais ou em porcentagem": nome do grupo "R$ | %" para o leitor de tela.
- "Desconto em item de 15%" / "Cupom de 10%": títulos que o UI-SPEC não exemplifica.
- "desde 01/12/2026" e "de 01/12/2026 até 31/12/2026": período com só início, ou com início e fim (o UI-SPEC só mostra "até 31/12/2026").
- "seg, qua e sex": dias soltos (o UI-SPEC mostra "seg a sex" e "sáb e dom").
- "Confira a data.": data de início recusada pela API (formato inválido; o campo nativo não deixa chegar lá).
- "Você já tem 20 promoções valendo. Encerre ou remova uma para cadastrar outra.": 422 `CAMPAIGN_LIMIT_REACHED`.
- "Essa promoção ainda não começou. Para tirar da lista, use Remover.": 422 `CAMPAIGN_NOT_STARTED`.
- "Não deu para encerrar agora. Tente de novo." e "Não deu para remover agora. Tente de novo.": falhas de encerrar e remover.
- "Removendo…": botão `danger` durante a remoção.
- Visual para revisão: o resumo "Vale em: …" some quando nenhum dia está marcado (aparece o erro); os cartões usam o título como `<p>` em 700 (não como `h2`/`h3`), para servir ao passo 3 e à seção de Minha loja sem quebrar a hierarquia de títulos.

## Known Stubs

Nenhum stub novo. A entrada 5 do `.planning/WINDOWS.md` (`STEP_PATHS.promotions` levava a `/`) foi marcada `fixed`.

## Issues Encountered

- **Limite de uso:** a execução parou depois de `093019f` e foi retomada no dia seguinte sem perda (o trabalho da web estava no disco, sem commit).
- **Aviso do Vite:** o bundle do app passa de 500 kB minificado (519 kB; 157 kB gzip). É aviso, não erro; dividir por rota fica para quando a casca (01-14) existir.

## Deferred Issues

- **Human-check da Tarefa 3** (320 px, chips quebrando linha sem rolagem lateral e 4 promoções rolando com a página): coberto por classe nos testes (`size-12`, `flex-wrap`, `gap-2`, lista `gap-4`), mas sem olhar no navegador nessa largura. Registrado no `WINDOWS.md` como `unrun-verify`, para a verificação da fase (`end-of-phase`).
- **Edição do perfil da loja (nome, tipo, canais):** o dono decidiu (opção 1, editar em Minha loja), e isso é da plan 01-14. O passo 1 segue como está: reenviar com a loja criada cai no 409 e segue sem salvar (entrada 7 do `WINDOWS.md`, sem mudança aqui).
- **Teto de 20 promoções abertas e teto de R$ 99.999,99 por promoção** são suposições (planner e executor); rever com uso real.

## Security Review (skill seguranca, §9)

- **Escopo:** 6 rotas novas (lista, criar, editar, encerrar, remover, concluir cadastro), duas tabelas com RLS, um formulário, um diálogo e um fluxo de smoke.
- **Varredura do diff:** nenhuma ocorrência de storage, `innerHTML`/`dangerouslySetInnerHTML`, `eval`, `console.log`, SQL montado com valor do usuário, CORS aberto ou segredo. O `ui-guard` segue verde. O gitleaks passou em todos os commits.
- **T-01-44 (BOLA):**
  - `:storeId` e `:campaignId` validados como UUID antes de qualquer I/O;
  - toda consulta filtra `store_id` E `id`, dentro de `withUserTx`, com filtro de membro e RLS;
  - o mesmo 404 para formato inválido, inexistente, de outra loja e de loja alheia (teste de rota em PATCH, end e DELETE, e na lista);
  - FK composta `(campaign_id, store_id)` nos dias (teste de integração: 23503);
  - políticas `TO audry_app` com `USING` e `WITH CHECK` por `is_store_member(store_id)` nas 4 operações (teste A→B: SELECT, UPDATE, DELETE, INSERT e troca de `store_id`).
- **T-01-45 (mass assignment e valores):** `CampaignInputSchema` é `strictObject`, também na união do desconto; `storeId` no corpo dá 422; regras por tipo e "fim ≥ início" no Zod; CHECKs do banco (valor único, faixa, período). O `id` da promoção nasce no servidor (`crypto.randomUUID()`), nunca do corpo.
- **T-01-46 (DoS):** `MAX_OPEN_CAMPAIGNS_PER_STORE = 20` com 422 `CAMPAIGN_LIMIT_REACHED` (teste).
- **CSRF:** todas as mutações usam `protectedMutation`; sem token dão 403 sem mudar nada (teste no POST, DELETE e conclusão).
- **Remoção:** é definitiva por decisão do dono (8), sempre depois de confirmação no app, com "Manter promoção" focado.
- **T-01-SC:** nenhum pacote novo.
- **Riscos remanescentes:** (baixo) as rotas de promoção não têm limite de taxa próprio, mas exigem sessão e CSRF, só escrevem na loja do próprio usuário e o teto de 20 limita o volume.

## Requisitos

- **CONTA-08 (não marcado):** a parte do cadastro está provada no navegador real (smoke `onboarding`) e por testes de contrato, rota, integração e tela. Falta "em Minha loja" (tela da 01-14, que reaproveita `usePromotionManager`, `PromotionList` com `onAdd`, `PromotionForm` e `RemovePromotionDialog`).
- **CONTA-06:** já estava marcado. O fluxo de 3 passos agora termina com a conclusão do cadastro (D-01).
- **CONTA-12:** já estava marcado. As duas tabelas novas e as 6 rotas nascem com RLS, 404 anti-IDOR e teste A→B.

## Manual do usuário

`docs/manual/03-promocoes.md` ganhou: o detalhe "Seg a sex · Sem data definida", "Concluir cadastro" e "Adicionar outra promoção" depois de salvar, o teto de 20 promoções valendo, que promoção que ainda não começou não se encerra (use Remover) e que encerrar e remover também funcionam no passo 3. Os prints são da 01-16.

## Next Phase Readiness

- **01-14 (Minha loja):**
  - seção "Promoções": `usePromotionManager(storeId)` + `PromotionList` com `onAdd` (mostra "Adicionar promoção" no vazio) + `PromotionForm` + `RemovePromotionDialog`; o primary "Adicionar promoção" fica a cargo da seção;
  - folha da conta: `Modal` com `placement="bottom"`;
  - edição do perfil da loja (decisão do dono, opção 1) fica com a 01-14.
- **01-15:** o smoke remoto pode reaproveitar o fluxo `onboarding` com `context.appUrl`.
- **01-16:** prints do passo 3 vazio, com cupom e com o diálogo de remoção.

## Self-Check: PASSED
