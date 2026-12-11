---
phase: 01-funda-o-conta-e-loja
plan: 12
subsystem: onboarding
tags: [ifood-plan, onboarding, rls, history, hono, zod, react, tanstack-query, smoke, cdp]
status: complete

# Dependency graph
requires:
  - phase: 01-03
    provides: withUserTx, findStoreForMember, private.is_store_member, rls-catalog, seedTwoStores/asUser
  - phase: 01-05
    provides: selectEffectiveIfoodPlan, IfoodPlanPeriod (packages/auditoria)
  - phase: 01-06
    provides: protectedMutation, requireSession, parseJsonBody, Clock/FakeClock, TestApi/buildTestDeps
  - phase: 01-09
    provides: api-client, RadioCardGroup, Field, Input, Alert, HelpLink, helpArticleUrl, renderApp/FakeApiFetch, ui-guard, signInWithEmailCode
  - phase: 01-11
    provides: StoreSummarySchema, readStoreSummary, StoreReader, OnboardingRedirect, STEP_PATHS, StoreSummaryCard, smoke skeleton
provides:
  - "Migration 20261211130400_store_ifood_plans.sql: public.store_ifood_plans (numeric(7,4), UNIQUE (store_id, valid_from_date), CHECKs), idx_store_ifood_plans_store_id, políticas select/insert/update TO audry_app, sem DELETE"
  - "packages/db: listIfoodPlans, upsertIfoodPlan (ON CONFLICT do mesmo dia); readStoreSummary com createdDate (São Paulo)"
  - "Contratos: IFOOD_PLAN_TYPES, CommissionRateSchema, IfoodPlanInputSchema, IfoodPlanViewSchema, IfoodReferencePlansSchema; StoreSummary.ifoodPlan; ONBOARDING_STEPS com promotions"
  - "API: GET /api/v1/reference/ifood-plans, PUT /api/v1/stores/:storeId/ifood-plan; IFOOD_REFERENCE_PLANS, resolveValidFromDate, todayInSaoPaulo, IfoodPlanStore (inStoreTx), saveIfoodPlan, storeNotFound, readStoreIdParam; nextOnboardingStep com hasPlan"
  - "Fakes: FakeIfoodPlanStore; mutationHeaders em test-deps"
  - "Web: PlanForm (+ PlanFormSkeleton, showValidFrom), plan-form-draft, OnboardingPlanStep (/cadastro/2), useIfoodReferencePlans/referenceRateFor, useSaveIfoodPlan, toRateString, toPercentLabel, saoPauloDate, saveFailureMessage; linha Plano no StoreSummaryCard; Input com suffix, inputMode decimal e type date; ícone external-link"
  - "Smoke: scripts/smoke/flows/plan.mjs; skeleton.mjs exporta fillStoreStep, waitForPath, waitForText"
affects: [01-13 (trocar STEP_PATHS.promotions para /cadastro/3 e registrar a rota; nextStep promotions já existe), 01-14 (Minha loja reaproveita PlanForm com showValidFrom e a rota PUT; /minha-loja#plano), 01-15 (smoke remoto pode reaproveitar o fluxo plan), 01-16 (prints do passo 2)]

tech-stack:
  added: []
  patterns:
    - "Porta de transação por loja: inStoreTx(userId, storeId, work) entrega operações já presas à loja; a infra usa withUserTx, o teste um fake em memória que imita a RLS"
    - "Regra de data pura (resolveValidFromDate) devolve resultado; o caso de uso traduz a recusa em 422 fields.validFromDate"
    - "Taxa como texto decimal ponta a ponta (CommissionRateSchema, numeric(7,4)::text); 12,5 ↔ 0.1250 só na exibição, em inteiros de pontos-base"
    - "Guarda do cadastro: sem loja só /cadastro/1; com loja e cadastro aberto, qualquer tela dos passos fica (voltar e pular), o resto vai ao passo certo"

key-files:
  created:
    - supabase/migrations/20261211130400_store_ifood_plans.sql
    - packages/db/src/ifood-plans-repository.ts
    - packages/db/test/ifood-plans.integration.test.ts
    - packages/contracts/src/ifood-plan.ts
    - packages/contracts/test/ifood-plan.test.ts
    - apps/api/src/shared/time/sao-paulo-date.ts
    - apps/api/src/modules/stores/domain/{ifood-reference-plans.ts,plan-validity.ts}
    - apps/api/src/modules/stores/application/{ifood-plan-store.ts,save-ifood-plan.ts,store-not-found.ts}
    - apps/api/src/modules/stores/infra/db-ifood-plan-store.ts
    - apps/api/src/modules/stores/http/{ifood-plan-routes.ts,reference-routes.ts,store-id-param.ts}
    - apps/api/test/{plan-validity,ifood-plan-routes,reference-routes,sao-paulo-date}.test.ts
    - apps/api/test/fakes/fake-ifood-plan-store.ts
    - apps/web/src/lib/{percent-format.ts,sao-paulo-date.ts,save-error-message.ts}
    - apps/web/src/features/store/{plan-form-draft.ts,api/ifood-plan-api.ts,hooks/use-ifood-reference-plans.ts,hooks/use-save-ifood-plan.ts,components/PlanForm.tsx}
    - apps/web/src/features/onboarding/containers/OnboardingPlanStep.tsx
    - apps/web/test/{percent-format.test.ts,plan-form.test.tsx,onboarding-plan-step.test.tsx}
    - apps/web/test/fakes/fake-window-opener.ts
    - scripts/smoke/flows/plan.mjs
  modified:
    - packages/db/src/stores-repository.ts
    - packages/contracts/src/{me.ts,store.ts}
    - packages/contracts/test/onboarding.test.ts
    - apps/api/package.json, pnpm-lock.yaml (workspace link @audry/auditoria)
    - apps/api/src/{app.ts,production-deps.ts}
    - apps/api/src/shared/http/request-services.ts
    - apps/api/src/modules/me/{application/next-onboarding-step.ts,infra/db-me-reader.ts}
    - apps/api/src/modules/stores/{application/store-reader.ts,infra/db-store-reader.ts,http/store-routes.ts}
    - apps/api/test/{next-onboarding-step,store-routes,onboarding}.test.ts, apps/api/test/fakes/test-deps.ts
    - apps/web/src/app/router.tsx
    - apps/web/src/lib/messages.ts
    - apps/web/src/components/ui/{Input,Icon}.tsx
    - apps/web/src/features/session/onboarding-step-path.ts
    - apps/web/src/features/onboarding/{components/StoreProfileForm.tsx,containers/OnboardingStoreStep.tsx}
    - apps/web/src/features/home/components/StoreSummaryCard.tsx
    - apps/web/test/{home-page,onboarding-redirect,onboarding-store-step}.test.tsx, apps/web/test/fakes/fake-api-fetch.ts
    - scripts/smoke/flows/skeleton.mjs
    - docs/manual/02-plano-do-ifood.md

key-decisions:
  - "A primeira linha do plano vale desde a data do cadastro da loja em São Paulo (decisão 5), mesmo se o corpo trouxer validFromDate; as seguintes valem desde a data pedida ou hoje, recusando futuro e antes do cadastro (422 fields.validFromDate)"
  - "Sem data pedida e com o relógio do Worker ainda no dia anterior ao created_at do banco (virada de dia), a mudança vale desde o cadastro, nunca antes dele"
  - "Comissão trafega como texto decimal de 0 a 1 com até 4 casas (CommissionRateSchema); o banco devolve numeric::text, então '0.23' vira '0.2300'"
  - "nextStep ganhou promotions já nesta plan (loja com plano e cadastro aberto); STEP_PATHS.promotions aponta para / até a 01-13 criar /cadastro/3, como a 01-11 fez com plan"
  - "A guarda deixa a sessão com loja e cadastro aberto andar entre as telas dos passos (Voltar ao passo anterior e Faço depois); fora delas vai ao passo do nextStep"
  - "PlanForm espera a resposta da referência antes de mostrar os cartões: sem isso, um toque rápido deixava a comissão vazia (corrida vista no teste)"
  - "GET /reference/ifood-plans devolve só { plans: [{ planType, commissionRate }] }; fonte e data de conferência ficam no comentário de IFOOD_REFERENCE_PLANS"

requirements-completed: [CONTA-12]   # CONTA-07 fica pendente: falta "pode editar em Minha loja" (01-14); ver Requisitos

duration: ~28 min (20:18Z a 20:46Z)
completed: 2026-12-11
commits: 6
plan_head_before: 2647cd65c87e0ac19dbe44ea28f623f3d60d6968
plan_head_after: 86c7e3b84c2e2d2fefea479066193b64cd337ba2

actuals:
  tokens: 39000   # chars/4 do diff 2647cd6..86c7e3b (156.029 caracteres, 66 arquivos)
  tasks: 3
  commits: 6
---

# Phase 1 Plan 12: Plano do iFood no passo 2, com histórico e a linha Plano na Início Summary

**No passo 2 (`/cadastro/2`) o dono escolhe "Plano Básico" ou "Plano Entrega". A "Comissão do seu contrato" vem preenchida com a referência que a API devolve (12% e 23%, fontes de terceiros) e pode ser editada. O plano vai para `store_ifood_plans`, uma tabela de histórico com RLS por loja e sem DELETE. A primeira linha vale desde o cadastro da loja. O resumo da loja traz o plano vigente hoje em São Paulo, calculado por `selectEffectiveIfoodPlan`, e a Início mostra "Plano Entrega · comissão 23%" ou o selo "Plano a confirmar" com "Informar plano". O fluxo foi provado no Edge headless real por `pnpm smoke:local --flow plan`.**

## Performance

- **Duration:** ~28 min
- **Started:** 2026-12-11T20:18Z
- **Completed:** 2026-12-11T20:46Z
- **Tasks:** 3/3
- **Files:** 66 (2.631 linhas a mais, 104 a menos)

## Accomplishments

- **Tracer (Tarefa 1):** `pnpm smoke:local --flow plan --flow skeleton` passou na primeira rodada. Passou de novo depois da Tarefa 3 (o `PlanForm` passou a esperar a referência). As checagens do `plan` foram:
  - "comissão de referência 23", com o campo preenchido no navegador;
  - "plano gravado" (`delivery`, `0.2300`), lido de volta pela página em `GET /api/v1/stores/:id`;
  - "vale desde hoje", com `validFromDate` igual à data de hoje em São Paulo, que é a data do cadastro.
- **Banco:** a migration 5 foi aplicada com `supabase db reset` (5 migrations, sem erro). `pnpm test:db` deu 43/43: as 34 antigas mais 9 novas. O `rls-catalog` cobre a tabela nova sozinho. Como `audry_app`, o teste prova que:
  - trocar de plano grava uma linha nova e mantém a antiga;
  - salvar no mesmo dia atualiza a linha do dia;
  - o CHECK recusa 1.5 e -0.1 (23514);
  - A não lê, não grava (42501), não altera e não apaga o plano de B;
  - A não move a própria linha para B (WITH CHECK, 42501);
  - nem o dono apaga a própria linha.
- **API:** `PUT /api/v1/stores/:storeId/ifood-plan` usa o `protectedMutation` e o `strictObject`. Respostas testadas:
  - 404 igual para loja alheia, inexistente e id malformado;
  - 422 para `commissionRate` 1.5, -0.1, 0.12345 e 23, e para data no futuro ou antes do cadastro;
  - 403 sem CSRF, sem gravar nada.

  `GET /api/v1/reference/ifood-plans` dá 401 sem sessão e 200 com `0.1200` e `0.2300`.
- **Web:** `/cadastro/2` segue o UI-SPEC:
  - `ProgressSteps` passo 2, `h1` com foco ao abrir, `<title>` "Passo 2 de 3 · Plano do iFood — Audry" e `HelpLink` do artigo 2;
  - comissão com sufixo "%", `inputmode="decimal"`, erro no `blur` e no envio, sem chamar a API com valor inválido;
  - "Não sei meu plano" faz `window.open` com `noopener,noreferrer`, limpa a escolha e mostra o `Alert` info, e "Continuar" segue sem gravar;
  - "Faço depois" e "Voltar ao passo anterior" (passo 1 preenchido com a loja salva);
  - `Alert` "Não deu para salvar agora…" no 500, e o passo retomado já vem preenchido com o plano salvo.
- **Verificações finais:**
  - `pnpm test`: 83 arquivos, 787 passando, 1 pulado herdado;
  - `pnpm lint`, `pnpm typecheck` e `pnpm test:db` (43/43): verdes;
  - `pnpm smoke:local --flow plan --flow skeleton`: verde.

## Task Commits

1. **Tarefa 1 (tracer): o passo 2 grava o plano e lê de volta.**
   - `a7ec050` (feat(db)): tabela, RLS e repositório.
   - `d5e52e0` (feat(api)): referência, PUT, regras de data, plano vigente no resumo e `nextStep` com `promotions`.
   - `32ae63d` (feat(web)): `/cadastro/2`, `PlanForm`, guarda, linha Plano e smoke `plan`.
2. **Tarefa 2: histórico, isolamento e regras de data.** `0fc9f72` (test).
3. **Tarefa 3: saídas do passo 2, erros e linha Plano na Início.** `4c2070e` (feat(web)). Depois veio `86c7e3b` (docs(manual)).

## Tracer feedback gate

O modo é interativo (`auto_advance: false`), com `human_verify_mode` padrão `end-of-phase`, e o `<verify>` do tracer é só automático. Por isso o gate foi rodar a verificação de novo. O smoke `plan` e os testes da API passaram, e a expansão seguiu sem checkpoint.

## TDD Gate Compliance

O plano é `type: execute`, e as Tarefas 2 e 3 são `tdd="true"`. Os testes foram escritos logo depois do código e entraram nos commits de cada tarefa; não houve commit RED separado. Dois testes falharam de verdade antes de passar:
- **Corrida da referência** (`plan-form.test.tsx`): escolher o plano antes da resposta da referência deixava a comissão vazia. O `PlanForm` foi corrigido, não o teste.
- **Fila do `FakeApiFetch`** no teste de retomada: o teste foi corrigido para montar o fake com o corpo certo.

## Decisions Made

Ver `key-decisions` no cabeçalho.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Corrida entre a escolha do plano e a resposta da referência**
- **Found during:** Tarefa 3
- **Issue:** se o dono tocasse no cartão antes de `GET /reference/ifood-plans` responder, a comissão ficava vazia, como se não houvesse referência.
- **Fix:** o `PlanForm` mostra o `PlanFormSkeleton` até a referência responder ou falhar. Com a falha, segue sem valor e mostra a dica "Confira no seu contrato.".
- **Files modified:** `PlanForm.tsx`, `OnboardingPlanStep.tsx`
- **Commit:** `4c2070e`

**2. [Rule 3 - Bloqueio] A guarda mandava `/cadastro/1` e "Faço depois" de volta ao passo do `nextStep`**
- **Found during:** Tarefa 1
- **Issue:** a regra da 01-11 ("fora do passo certo → passo certo") impedia "Voltar ao passo anterior" e "Faço depois" (D-03). Pular o plano não grava nada, então o `nextStep` continua `plan`.
- **Fix:** com a loja criada e o cadastro aberto, qualquer tela dos passos fica. Sem loja, só `/cadastro/1`; concluído, `/cadastro/*` vai a `/`.
- **Files modified:** `onboarding-step-path.ts`, `onboarding-redirect.test.tsx`
- **Commit:** `32ae63d`

**3. [Rule 3 - Hand-off] `promotions` em `ONBOARDING_STEPS` e `nextOnboardingStep` (pedido do orquestrador)**
- `nextOnboardingStep` recebe `hasPlan` (`db-me-reader` lista os planos).
- `STEP_PATHS.promotions` leva a `/` até a 01-13 criar `/cadastro/3`. A 01-13 só troca o mapa e registra a rota.
- Por isso, hoje "Continuar para as promoções" e "Faço depois" caem na Início. Os testes conferem `onboardingStepPath('promotions')`, não um caminho fixo.

**4. [Rule 2 - Correção] O passo 1 abre preenchido quando a loja já existe**
- O plano pede "Voltar ao passo anterior… com os dados preservados". O `OnboardingStoreStep` espera o resumo da loja e abre o `StoreProfileForm` com `initialDraft`, o mesmo formulário de antes com um prop novo.

**5. [Rule 3 - Estrutura] Arquivos fora do `files_modified`**
- `plan-form-draft.ts`: regras puras do formulário, para o `PlanForm` ficar abaixo do limite de tamanho.
- `store-not-found.ts` e `store-id-param.ts`: o 404 anti-IDOR e a leitura do `:storeId`, divididos entre a rota de leitura e a do plano, sem duplicar.
- `save-error-message.ts`: frase do `Alert` de erro ao salvar, agora usada pelos passos 1 e 2.
- `sao-paulo-date.ts` (web): padrão "hoje" do campo "Vale desde".
- `fake-window-opener.ts`: fake nomeado de `window.open`.
- `Input.tsx`: `suffix`, `inputMode="decimal"` e `type="date"`. `Icon.tsx`: `external-link`, do Lucide.
- `StoreProfileForm.tsx`, `skeleton.mjs` (exporta os helpers para o fluxo `plan`), `onboarding.test.ts` (usa `mutationHeaders` de `test-deps`).
- `apps/api/package.json` e `pnpm-lock.yaml`: link de workspace `@audry/auditoria`, que não é pacote de terceiros (T-01-SC ok). O `pnpm install --offline` também reordenou uma linha de `ignoredOptionalDependencies` no lockfile.

**6. [Nota] `PlanForm` já traz o `showValidFrom` para a 01-14**
- Mostra o `ghost` "Mudou de plano? Informe desde quando", que abre o campo "Vale desde" com a data de hoje. Fechado, a data não vai no corpo.

**7. [Nota] Commits intermediários**
- `d5e52e0` deixa `@audry/web` sem compilar: o `Record<OnboardingStep>` ainda não tinha `promotions`, e os fixtures não tinham `ifoodPlan`. `32ae63d` corrige. A ponta do branch está verde.

---

**Total deviations:** 5 auto-fixes, 2 notas. **Impact:** nenhum controle afrouxado; nenhum pacote de terceiros novo (T-01-SC).

## Textos novos fora do UI-SPEC (para o dono revisar)

- "onde achar o seu plano no iFood": assunto do `HelpLink` do passo 2.
- "Confira no seu contrato.": dica da comissão quando a API não traz referência para o plano. Com referência, a dica é a do UI-SPEC: "Valor de referência. Confira no seu contrato.".
- "Plano do iFood" (nome do passo no UI-SPEC) também é a legenda do grupo de cartões. É lida pelo leitor de tela e não aparece como título novo.
- "Confira a data. Ela não pode ser no futuro nem antes do cadastro da loja.": erro do "Vale desde" (Minha loja, 01-14).
- "Plano" (rótulo da linha) e "{Plano} · comissão {n}%" seguem o UI-SPEC. "Informar plano" é `primary` `md`.
- Os cartões "Plano Básico" e "Plano Entrega" não têm a descrição curta. O UI-SPEC diz que ela está "a confirmar no artigo 2 antes de publicar".
- O ícone de link externo e "(abre em nova aba)", só para o leitor de tela, ficam no botão "Não sei meu plano".

## Known Stubs

| Arquivo | Linha | Motivo |
|---------|-------|--------|
| `apps/web/src/features/session/onboarding-step-path.ts` | `STEP_PATHS.promotions` | Leva a `/` até a plan 01-13 criar `/cadastro/3`. "Continuar para as promoções" e "Faço depois" caem na Início. |
| `apps/web/src/features/home/components/StoreSummaryCard.tsx` | `MY_STORE_PLAN_PATH` | "Informar plano" aponta para `/minha-loja#plano`, tela da plan 01-14. Até lá, o React Router mostra a página de erro padrão. |

Os dois estão no `.planning/WINDOWS.md` (entradas 5 e 6). A entrada 4 (`STEP_PATHS.plan`, da 01-11) foi marcada `fixed`. A entrada 7 registra o desvio do passo 1 descrito abaixo.

## Issues Encountered

- **O 404 não aparece em teste de app:** `/minha-loja` ainda não tem rota no router. Um teste de tela nessa rota cai no erro do React Router antes da guarda. A regra "fora dos passos → passo certo" ficou coberta pelos casos de `onboardingRedirectTarget`.

## Deferred Issues

- **Voltar ao passo 1 não salva edição.** Com a loja já criada, o passo 1 abre preenchido, mas enviar de novo cai no 409 `STORE_ALREADY_EXISTS` e segue sem gravar a mudança. Nenhuma plan da fase 1 cria rota de editar a loja. **Decisão do dono:** criar `PATCH /stores/:storeId/settings` (CONTEXT D-05 cita essa rota) ou deixar o passo 1 só de leitura quando a loja existe. Registrado no `WINDOWS.md` (entrada 7).
- **Valores de referência (12% e 23%)** continuam de fontes de terceiros. Falta confirmar com fonte oficial antes da produção (Deferred da fase, comentado em `IFOOD_REFERENCE_PLANS`).
- **Olhar em aparelho (320 px)** do passo 2 com erro e com o `Alert` info: fica para a verificação da fase (`end-of-phase`). O smoke provou o fluxo no Edge headless, sem medir a largura.

## Security Review (skill seguranca, §9)

- **Escopo:**
  - duas rotas novas: `GET /api/v1/reference/ifood-plans` e `PUT /api/v1/stores/:storeId/ifood-plan`;
  - uma tabela nova com RLS;
  - um formulário;
  - `window.open` para o manual;
  - um fluxo de smoke.
- **Varredura do diff:** nenhuma ocorrência de storage, `innerHTML` ou `dangerouslySetInnerHTML`, `eval`, `console.log`, SQL montado com template, CORS aberto, `location.href` com valor do usuário ou segredo. O gitleaks passou em todos os commits.
- **T-01-41 (BOLA):**
  - `:storeId` é validado como UUID antes de qualquer I/O;
  - o caso de uso lê a loja na mesma `withUserTx`, com filtro de membro e RLS;
  - loja alheia, inexistente e malformada dão o mesmo 404 (teste de rota);
  - as políticas `TO audry_app` usam `is_store_member(store_id)` em `USING` e em `WITH CHECK`, e o teste de integração A→B prova leitura, gravação, alteração, remoção e troca de `store_id`.
- **T-01-42 (Tampering):**
  - `IfoodPlanInputSchema` é `strictObject`, e `storeId` no corpo dá 422;
  - a taxa é texto de 0 a 1 com até 4 casas, e o CHECK do banco cobre o mesmo intervalo;
  - a data passa por `resolveValidFromDate` (sem futuro, sem antes do cadastro);
  - a data da primeira linha é calculada no servidor, nunca aceita do cliente.
- **T-01-43 (histórico):**
  - não há política nem GRANT de DELETE, e o teste prova que nem o dono apaga;
  - mudança de plano grava linha nova; o mesmo dia só atualiza a linha do dia (`ON CONFLICT`);
  - o `rls-catalog` segue verde com a tabela nova (RLS ligada, sem privilégio para `anon`, `authenticated` e `service_role`).
- **CSRF:** o PUT usa o `protectedMutation`; sem token responde 403 e não grava (teste).
- **Concorrência:** duas gravações simultâneas do primeiro plano caem na mesma `valid_from_date` e o `ON CONFLICT` deixa uma linha só.
- **`window.open`:** endereço fixo da lista fechada `helpArticleUrl('plano-do-ifood')`, com `noopener,noreferrer`.
- **Respostas:** o 422 devolve só os nomes dos campos e "Confira este campo."; o valor recebido aparece só na mensagem interna.
- **Riscos remanescentes:** (baixo) o PUT não tem limite de taxa próprio, mas exige sessão e CSRF e só escreve na loja do próprio usuário.

## Requisitos

- **CONTA-07:** a parte do cadastro está provada no navegador real (smoke `plan`) e por testes de rota, contrato, integração e tela. Cobre escolha do plano, comissão de referência vinda da API e editável, histórico por `valid_from_date`, "Não sei meu plano" e "Faço depois". O checkbox NÃO foi marcado: a parte "pode editar em Minha loja" ainda não está provada no app (tela da 01-14; a rota e o `PlanForm` com `showValidFrom` já existem).
- **CONTA-12:** já estava marcado. A tabela e a rota novas nascem com RLS, 404 anti-IDOR e teste A→B.

## Manual do usuário

`docs/manual/02-plano-do-ifood.md` (01-10) já descrevia o passo 2 com os mesmos rótulos. Ganhou duas frases:
- "Se o campo vier vazio, digite a comissão do seu contrato.";
- "O plano informado no cadastro vale desde o dia em que você cadastrou a loja." (decisão 5).

Os prints são da 01-16.

## Next Phase Readiness

- **01-13:**
  - trocar `STEP_PATHS.promotions` para `/cadastro/3` e registrar a rota sob o `OnboardingRedirect`;
  - `nextStep: promotions` e `nextOnboardingStep({ hasPlan })` já existem; falta só a conclusão (`onboarding/complete`);
  - com o mapa trocado, `/` deixa de ser tela dos passos para quem está no cadastro, e o smoke `skeleton` (que abre `/` antes de concluir) precisa concluir o cadastro ou abrir `/cadastro/2`;
  - reaproveitar `Input` (`suffix="%"`), `toRateString`, `toPercentLabel`, `saveFailureMessage`, `readStoreIdParam` e `storeNotFound`.
- **01-14:** Minha loja usa o `PlanForm` com `showValidFrom` e o mesmo `PUT`; a âncora `#plano` já é o alvo de "Informar plano".
- **01-15:** o smoke remoto pode reaproveitar o fluxo `plan` com `context.appUrl`.

## Self-Check: PASSED
