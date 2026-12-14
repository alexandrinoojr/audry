---
gsd_state_version: "1.0"
current_phase: 2
current_phase_name: Importação do relatório
status: executing
stopped_at: Phase 2 UI-SPEC approved
last_updated: "2026-12-14T04:12:03.658Z"
last_activity: 2026-12-13
last_activity_desc: Phase 1 complete, transitioned to Phase 2
state_head: f3abbe1e563787c132ba098ff723b83527c78035
progress:
  total_phases: 10
  completed_phases: 1
  total_plans: 26
  completed_plans: 16
  percent: 10
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-11)

**Core value:** Mostrar ao dono, com provas, o dinheiro que o iFood ficou devendo ("A Audry achou R$ X") a partir do relatório que ele já tem, sem nunca pedir a senha do Portal.
**Current focus:** Phase 01 — Fundação + Conta e loja

## Current Position

Phase: 2 (Importação do relatório) — READY TO EXECUTE
Plan: Not started
Status: Ready to execute
Last activity: 2026-12-13 — Phase 1 complete, transitioned to Phase 2

Progress: [█░░░░░░░░░] 10%

## Performance Metrics

**Velocity:**
- Total plans completed: 16
- Average duration: - min
- Total execution time: 0.0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 1 | 16 | - | - |

**Recent Trend:**
- Last 5 plans: -
- Trend: -

*Updated after each plan completion*
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 01 P01 | 110min | 2 tasks | 12 files |
| Phase 01 P02 | 48min | 3 tasks | 53 files |
| Phase 01 P03 | 14min | 3 tasks | 38 files |
| Phase 01 P04 | 35min | 3 tasks | 56 files |
| Phase 01 P06 | 81min | 3 tasks | 62 files |
| Phase 01 P07 | 40min | 3 tasks | 27 files |
| Phase 01 P08 | 70min | 3 tasks | 37 files |
| Phase 01 P05 | 25min | 2 tasks | 7 files |
| Phase 01 P10 | 45min | 3 tasks | 20 files |
| Phase 01 P09 | 50min | 3 tasks | 58 files |
| Phase 01 P11 | 22 min | 3 tasks | 70 files |
| Phase 01 P12 | 28min | 3 tasks | 66 files |
| Phase 01 P13 | 40min | 3 tasks | 73 files |
| Phase 01 P14 | 34min | 3 tasks | 76 files |
| Phase 01 P15 | 40min | 3 tasks | 13 files |
| Phase 01 P16 | 75min | 3 tasks | 22 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [Roadmap]: Fatias verticais na ordem do README de funcionalidades; modo MVP em todas as fases (banco + API + tela + artigo do manual)
- [Roadmap]: PWA (Fase 6) vem depois de Achados e Lucro porque os atalhos "Ver achados" e "Simular preço" precisam dessas telas, e o Share Target precisa da importação
- [Roadmap]: Lucro (Fase 5) depende só da importação, mas fica depois da Recuperação para fechar primeiro o caminho do valor achado
- [Roadmap]: E-mail encaminhado (IMPT-06) é uma fase própria e pequena (Fase 7); Avisos ficam por último (Fase 10)
- [Phase 01]: wrangler pinned to 4.172.1 and jsdom to 31.1.0 (24 h minimumReleaseAge); owner approved full dependency list (T-01-SC)
- [Phase 01]: packageManager pinned to pnpm@12.17.0 (owner-approved): Windows App Control blocks the pnpm 12.29.0 native exe
- [Phase 01]: Owner-approved trustPolicyExclude only for chromium-bidi@157.0.8090-0 (lighthouse chain); trustPolicy no-downgrade kept
- [Phase 01]: A3 confirmed locally: wrangler dev applies the _headers CSP to the SPA fallback; plan B not adopted, re-check on hosted deploy (01-15)
- [Phase 01]: API errors return only { code, traceId, fields? }; Logger uses a closed LogFields allowlist copied field by field
- [Phase 01]: 01-03: Politicas RLS sempre TO audry_app; INSERT em stores sem RETURNING com UUID gerado no app; onboarding serializado por lockProfile FOR UPDATE
- [Phase 01]: 01-03: [api] auto_expose_new_tables=false alem de [api] enabled=false; [auth.email] enable_signup obsoleto na CLI 3.6 foi removido
- [Phase 01]: 01-03: Requisitos CONTA-12/06/03/02 so serao marcados completos depois de pnpm test:db verde (Docker parado na execucao)
- [Phase 01]: 01-03: SQL avulso do app nunca nomeia auth.* (audry_app sem USAGE em auth; o GRANT do postgres na migration 1 e no-op). Politicas podem usar auth.uid(); no repositorio, filtro de membro por private.is_store_member
- [Phase 01]: Astro WASM compiler fallback on Windows (Smart App Control): only the 6 owner-approved packages; other wasm32 fallbacks (rolldown, satteri, sharp, tailwind oxide) in ignoredOptionalDependencies
- [Phase 01]: Landing has 10 h2 (UI-SPEC sections 3-12); dist test checks all 10 in order
- [Phase 01]: Guarantee band (soft) gets border-y to separate from the soft plans section
- [Phase 01]: 01-06: AppDeps.createRequestServices monta os serviços por requisição (pg Client por requisição no Hyperdrive, preguiçoso); toda mutação com sessão usa ...protectedMutation (Origin, JSON, sessão, CSRF HMAC do session_id)
- [Phase 01]: 01-06: Supabase local já assina ES256 (spike de JWKS); verificador com algorithms ['ES256'] em todo ambiente, sem plano B
- [Phase 01]: 01-07: Owner approved landing copy (2026-12-11, D-17) and broadened positioning beyond iFood to delivery-operation losses across iFood, WhatsApp and balcao, dish by dish; h1, guarantee (kept aggressive), Mais escolhido badge and og.png unchanged
- [Phase 01]: 01-07: Meta description ceiling raised 155->160 chars and FAQ 6-8 -> 6-9 items to fit owner-approved verbatim copy (UI-SPEC limits superseded)
- [Phase 01]: 01-08: limite por e-mail aplicado no handler (enforceRateLimits) depois do parseJsonBody; limitBy so para regras por IP
- [Phase 01]: 01-08: AuthThrottle (DO SQLite, um objeto por chave) com alarme que apaga o objeto ao fim da janela; falha do contador = 500 fail closed
- [Phase 01]: 01-08: otp:ip 30/10 min adicionado (skill seguranca 2.4.4); mlc:ip 10/10 min e refresh:ip 30/10 min sao suposicao em AUTH_RATE_LIMITS
- [Phase 01]: 01-05: CI fixa actions por SHA do commit (tag anotada via ^{}) e confere o gitleaks 8.30.1 com sha256sum -c; o job test tambem instala o gitleaks para o teste do hook
- [Phase 01]: 01-05: selectEffectiveIfoodPlan em packages/auditoria escolhe o plano com maior validFromDate <= data; recusa datas fora de AAAA-MM-DD ou inexistentes
- [Phase 01]: 01-10: Manual articles have no frontmatter; /ajuda pages read title from the first '# ' and description from the first paragraph; slug = file name (same as help-articles.ts)
- [Phase 01]: 01-10: ADR-001 addendum records Workers Static Assets (no Pages), __Secure- refresh cookie, AuthGateway, Durable Object limits, is_session_active, Hyperdrive no cache, audry_migrator deferred
- [Phase 01]: 01-10: CONTA-04 wording says __Host- access and __Secure- refresh with restricted Path; CSRF is a session-bound HMAC header, not a cookie
- [Phase 01]: api-client renova a sessão em qualquer 401 fora de /auth/* (o cookie de access some junto com o JWT em 15 min); onSessionLost só quando o refresh responde SESSION_EXPIRED
- [Phase 01]: Cliente HTTP injetado por contexto (AppProviders/useApiClient); ui-guard.test.ts trava convenções de UI em apps/web/src
- [Phase 01]: 01-11: mínimo de um canal num .refine do channels (Zod 4 não roda o refine do objeto quando outro campo falhou); nextStep plan leva a / até a 01-12 criar /cadastro/2
- [Phase 01]: 01-11: GET /api/v1/stores/:storeId responde o mesmo 404 para id malformado, inexistente e de outro dono; nome e foto do perfil só do JWT verificado (foto só de lh3.googleusercontent.com)
- [Phase 01]: 01-12: primeira linha do plano do iFood vale desde a data do cadastro da loja (Sao Paulo); mudancas desde a data pedida ou hoje, nunca futuro nem antes do cadastro
- [Phase 01]: 01-12: comissao trafega como texto decimal 0 a 1 com 4 casas (CommissionRateSchema); 12,5 <-> 0.1250 so na exibicao
- [Phase 01]: 01-12: nextStep ganhou promotions (loja com plano); STEP_PATHS.promotions aponta para / ate a 01-13 criar /cadastro/3
- [Phase 01]: 01-12: com loja e cadastro aberto a guarda deixa andar entre as telas dos passos (Voltar e Faco depois)
- [Phase 01]: 01-12: PlanForm espera a referencia da API antes de mostrar os cartoes (evita comissao vazia por corrida)
- [Phase 01]: 01-13: Encerrar promocao grava fim = hoje em Sao Paulo; ja encerrada devolve sem mudar; inicio futuro da 422 CAMPAIGN_NOT_STARTED (o app sugere Remover)
- [Phase 01]: 01-13: Teto de 20 promocoes abertas por loja (422 CAMPAIGN_LIMIT_REACHED); encerradas nao contam; editar so conta ao reabrir
- [Phase 01]: 01-13: Lista de promocoes de loja alheia responde 404 (nao lista vazia); cadeia loja->promocao com o mesmo 404 para malformado, inexistente e alheio
- [Phase 01]: 01-13: Conclusao do cadastro idempotente e sem exigir plano nem promocao; STEP_PATHS.promotions = /cadastro/3
- [Phase 01]: 01-14: PATCH /stores/:storeId/settings (adicao aprovada pelo dono em 2026-12-12) reusa StoreProfileInputSchema .strict, protectedMutation, withUserTx + is_store_member e 404 uniforme; 204
- [Phase 01]: 01-14: passo 1 com loja criada salva pelo PATCH /settings (fim do 409 ignorado)
- [Phase 01]: 01-14: rota desconhecida fica dentro da casca (Sair da conta a mao); sem sessao a guarda leva ao login; 404/403 do GET da loja mostram a mesma tela
- [Phase 01]: 01-14: idor-route-registry varre app.routes com :storeId (minimo 9) e exige 404 NOT_FOUND para outro dono
- [Phase 01]: FUND-02 proven: first push of development to GitHub, all 6 CI jobs green (run 49174917950)
- [Phase 01]: 01-15: dev publicado em dois Workers workers.dev (audry-dev app + API, audry-site-dev só assets) ligados ao Supabase audry-dev; deploy travado contra alvos de exemplo
- [Phase 01]: 01-15: Hyperdrive do audry-dev pelo session pooler (porta 5432, usuário audry_app.<ref>), cache desligado
- [Phase 01]: 01-15 (dono): sem SMTP próprio o Supabase hospedado não aceita modelos de e-mail; dev testado só com Google, SMTP próprio antes do lançamento
- [Phase 01]: Refresh reuse (owner, 13/12/2026): private.is_session_active also requires a non-revoked auth.refresh_tokens row (migration 20261213120000); GoTrue reuse detection now kills the issued access at once. Hosted audry-dev uses the old refresh scheme (count(refresh_token_hmac_key)=0); a switch to the new scheme would refuse every session
- [Phase 01]: 01-16: prints do manual saem do smoke local (manual-prints) com Hamburgueria do Bairro e e-mails example.com; login por alias voce+manual-N@example.com por execucao
- [Phase 01]: 01-16: CONTA-03 conferido por contagens em auth.users/auth.identities no SQL Editor (nao existe log auth.session_started)
- [Phase 01]: 01-16: teste em aparelho - Google volta ao app instalado do iPhone (resposta a); sem plano de gaps para o Google

### Pending Todos

None yet.

### Blockers/Concerns

- [Phase 1]: O dono cria as contas e os segredos de Supabase, Cloudflare e Google fora do chat; o desenvolvimento não cria contas nem projetos
- [Phase 1]: Testar o retorno do OAuth do Google ao PWA instalado no iPhone (pode cair no Safari); ver aviso no bloco 01
- [Phase 2]: Precisa de um relatório de conciliação real de um mês, anonimizado, como arquivo de exemplo; as colunas ainda precisam ser confirmadas
- [Phase 3]: O prazo de contestação do iFood não foi confirmado; o prazo aparece "estimado" até confirmar
- [Phase 8]: Decidir o gateway (Asaas, Mercado Pago ou Stripe) no ADR-002 antes de planejar a fase
- [Phase 9]: Os artigos 6 (API do iFood) e 12 (avisos) descrevem recursos que chegam depois; saem como versão "em breve" e o 12 é completado na Fase 10
- [v2]: A homologação do módulo Financeiro do iFood corre em paralelo e destrava IFAPI-01..04; não bloqueia o v1
- Plan 01-02 install: pinned pnpm 12.29.0 native exe (@pnpm/exe.win32-x64) is blocked by Windows App Control (os error 4551); corepack absent on Node 26. Owner must allow the binary or approve a pin change before pnpm install.

## Deferred Items

Items acknowledged and deferred at milestone close, most recent first:

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| *(none)* | | | | |

## Session Continuity

Last session: 2026-12-14T01:54:34.759Z
Stopped at: Phase 2 UI-SPEC approved
Resume file: .planning/phases/02-importa-o-do-relat-rio/02-UI-SPEC.md
