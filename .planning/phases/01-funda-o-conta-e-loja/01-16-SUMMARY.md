---
phase: 01-funda-o-conta-e-loja
plan: 16
subsystem: docs, security, ops
tags: [manual, screenshots, device-test, security-review, gitleaks, memory]
status: complete
requires:
  - 01-15 (dev no ar em workers.dev, smoke remoto verde)
  - 01-13 (fluxo onboarding do smoke)
  - 01-10 (artigos 1 a 3 do manual e páginas /ajuda)
provides:
  - scripts/smoke/flows/manual-prints.mjs (pnpm smoke:local --flow manual-prints)
  - scripts/smoke/manual-print-list.mjs (MANUAL_PRINTS, FICTITIOUS_STORE, FICTITIOUS_EMAIL, runEmail)
  - 9 prints em docs/manual/img/ e artigos 1 a 3 com imagens (publicados em /ajuda)
  - docs/operacao/teste-em-aparelhos.md (roteiro com 7 seções de ID fixo)
  - setViewport e buildViewportParams no driver CDP
affects:
  - verificação de fim de fase (resultados do teste em aparelho)
  - /gsd-plan-phase 1 --gaps, se o Google não voltar para o app instalado do iPhone
tech-stack:
  added: []
  patterns:
    - prints do manual gerados pelo smoke local, com loja e e-mail fictícios e alias de e-mail por execução
    - viewport de celular fixado antes de navegar
    - conferências no banco hospedado só por contagens (sem PII)
key-files:
  created:
    - scripts/smoke/flows/manual-prints.mjs
    - scripts/smoke/manual-print-list.mjs
    - docs/manual/img/01-entrar.png
    - docs/manual/img/01-codigo.png
    - docs/manual/img/01-passo-1-loja.png
    - docs/manual/img/01-inicio.png
    - docs/manual/img/02-passo-2-plano.png
    - docs/manual/img/02-minha-loja-plano.png
    - docs/manual/img/03-passo-3-promocao.png
    - docs/manual/img/03-lista-promocoes.png
    - docs/manual/img/03-remover-promocao.png
    - docs/operacao/teste-em-aparelhos.md
    - tests/docs/device-test-guide.test.ts
    - tests/scripts/manual-print-list.test.ts
  modified:
    - scripts/lib/cdp-browser.mjs
    - docs/manual/01-primeiros-passos.md
    - docs/manual/02-plano-do-ifood.md
    - docs/manual/03-promocoes.md
    - tests/docs/manual-articles.test.ts
    - tests/scripts/cdp-browser.test.ts
    - apps/site/test-dist/help-pages.test.ts
    - .planning/phases/01-funda-o-conta-e-loja/deferred-items.md
decisions:
  - "01-16: os prints do manual saem do smoke local (manual-prints), com Hamburgueria do Bairro e e-mails example.com; cada execução entra com voce+manual-N@example.com"
  - "01-16: CONTA-03 é conferido por contagens em auth.users e auth.identities no SQL Editor (não existe log auth.session_started)"
  - "01-16: FUND-03 provado na máquina do dono num repositório de rascunho com o hook global encadeado e o pre-commit da Audry"
metrics:
  duration: "~1h15 (até o rascunho; o teste em aparelho segue com o dono)"
  completed: 2026-12-13
actuals:
  tokens: 26000
  tasks: 3
  commits: 6
commits: 6
plan_head_before: ca6f2720cb2a0610196966417d647b3d3f79bc53
plan_head_after: 55104232ae85751eaf1fe172dc95a4798db39e50
---

# Phase 01 Plan 16: Prints do manual, teste em aparelhos e revisão de segurança Summary

Os artigos 1 a 3 do manual agora têm 9 prints do app real, tirados no stack local só com dados fictícios. Um teste recusa imagem faltando, sem `alt`, fora de 390 px ou acima de 300 KB. O roteiro repetível do teste em Android e iPhone está escrito e testado, e o FUND-03 foi provado na máquina do dono. A revisão da seção 9 cobriu a fase inteira, não achou violação nova e lista os riscos abertos abaixo.

## Tarefas

| # | Tarefa | Commit |
|---|--------|--------|
| 2 | Roteiro do teste em aparelhos e teste estrutural | 5370873 |
| 1 (tracer) | Prints do manual: fluxo `manual-prints`, 9 imagens, artigos | d93527d |
| 1 (tracer) | Testes: imagens dos artigos, lista dos prints, `/ajuda` | ad739c6 |
| 3 | Revisão §9, portões e memória (sem correção de código necessária) | f0262a4 (deferred-items) |
| — | Correção do reuso de refresh (decisão do dono, feita pelo orquestrador) | f6f9e12, 5510423 |

A tarefa 2 rodou antes da 1. O Docker Desktop estava fechado, a precondição da tarefa 1 não valia, e a tarefa 2 não depende dela. Depois que o orquestrador subiu o stack local, a tarefa 1 rodou e passou no portão do tracer.

## Verificação

- `pnpm smoke:local --flow onboarding`: OK (precondição).
- `pnpm smoke:local --flow manual-prints`: 9/9 telas OK, rodado duas vezes seguidas, também depois do portão do tracer.
- `pnpm test`: 104 arquivos, 1080 testes passando (1 pulado).
- `pnpm test:db`: 9 arquivos, 59 testes.
- `pnpm lint`, `pnpm typecheck`, `pnpm check:deps`: verdes.
- `pnpm check:secrets`: 112 commits, nenhum vazamento.
- `pnpm --filter @audry/site build` e `test:dist` (26 testes): cada print vira `<img>` com `alt` e o arquivo existe no `dist`.
- `pnpm audit --prod --audit-level high`: sai com 0. Há 3 avisos moderados de `css-what`, que só entra no build do site (ver riscos).
- `python .ai/scripts/memory_guard.py search "Hyperdrive"` e `search "is_session_active"` acham entradas.

## Teste em aparelhos

Resultado do dono em 13/12/2026, no dev hospedado, entrando só com Google:

| Seção | Resultado | Observação |
|-------|-----------|------------|
| CONTA-01-android | **OK** (Google) | login, cadastro da Hamburgueria do Bairro, Início. Sair, Voltar e reabrir pedem login de novo |
| CONTA-01-iphone-safari | **OK** (Google) | a mesma conta cai na Início sem refazer o cadastro; sair funciona |
| CONTA-01-iphone-app | **OK** (Google, resposta a) | o Google voltou para o app instalado, já com a sessão aberta; sair funciona. O código de 6 dígitos no app instalado fica pendente do SMTP, sem desvio para corrigir |
| CONTA-03 | Parcial (Pendente SMTP) | uma conta por identidade Google, provado nos 3 aparelhos; 0 e-mails duplicados. O caminho e-mail + Google com o mesmo endereço não dá para testar no dev |
| CONTA-05 | **OK** | Android, Safari e app instalado |
| link-por-email | Pendente SMTP | o e-mail não chegou no dev, como esperado; provado só no local (Mailpit) |
| FUND-03 | **OK** | provado em 13/12/2026 (detalhe abaixo) |

**FUND-03:** num repositório de rascunho fora da Audry, com o `core.hooksPath` global do dono e o `_encadear`, mais uma cópia do `.git/hooks/pre-commit` da Audry e do `.gitleaks.toml`, tentei commitar uma credencial AWS fictícia gerada na hora. O commit foi recusado: "leaks found: 2" (regras `aws-access-token` e `generic-api-key`), saída 1 e nenhum commit criado. Depois apaguei o rascunho.

**Contagens no `audry-dev`, depois do primeiro login real com Google:**
- `sessoes` = 1 e `esquema_novo` = 0;
- `refresh_tokens` = 1 e `revogados` = 0;
- `contas` = 2;
- e-mails duplicados (`lower(email)` com mais de 1 conta) = 0.

O banco pelo Hyperdrive foi exercitado com uma sessão real: a loja foi criada e lida de volta.

**Reuso de refresh (decisão do dono):** o projeto hospedado usa o esquema antigo de refresh, então o dono mandou aplicar a correção. A migration `20261213120000_session_requires_live_refresh_token.sql` (commit f6f9e12) e a documentação (5510423) vieram do orquestrador, fora desta plan. Com ela, `private.is_session_active` exige um refresh token não revogado. Depois desses commits, `pnpm test` (1080) e `pnpm test:db` (62) passaram de novo. **Falta aplicar no `audry-dev`:** o dono roda `pnpm exec supabase db push --remote --yes`.

## Revisão de segurança (seguranca §9)

**Passo 1 — Escopo.** Tudo o que a fase criou em `apps/`, `packages/`, `scripts/` e `supabase/`: 465 arquivos. O repositório não tinha código antes da fase. Partes tocadas:
- autenticação e sessão: Google com PKCE, código e link por e-mail, refresh, logout;
- endpoints: 20 rotas em `/api/v1`;
- acesso a dados: `packages/db` com RLS;
- formulários: cadastro, plano, promoções;
- logs: logger JSON;
- configuração: `wrangler.jsonc`, `_headers`, `config.toml`;
- dependências e scripts de deploy e smoke.

Desta plan entraram só scripts locais de smoke, imagens, documentação e testes.

**Passo 2 — Varredura com `rg`** em `apps/`, `packages/` e `scripts/`, fora de testes e `dist`.

| Alvo | Resultado |
|---|---|
| Web Storage | OK. Só aparece no smoke `web-login`, que **confere** que o storage está vazio. |
| XSS | OK. Nenhum `innerHTML`, `dangerouslySetInnerHTML`, `eval`, `new Function` ou `set:html`. |
| Segredos | OK. Só nomes (`apikey: publishableKey` no header do GoTrue) e `env(...)` no `config.toml`. O gitleaks não achou nada nos 112 commits. |
| Vazamento em log | OK. Os 6 eventos (`config_invalid`, `unhandled_error`, `logout_upstream_failed`, `oauth_callback_failed`, `email_code_send_failed`, refresh) levam só `traceId`, código e rota, nunca token, cookie, corpo ou e-mail. |
| Injection | OK. Nenhum SQL montado com template ou `unsafe`. Os `shell: true` estão só em scripts locais (`smoke-local`, `db-start`, `deploy-dev`), com comandos fixos e sem entrada de usuário. |
| Segredo em URL | OK. Nada. |
| CORS/TLS | OK. Sem CORS, porque a API está na mesma origem. Sem `rejectUnauthorized`. |
| Cookies | OK. `__Host-audry-at` e `__Secure-audry-rt` são HttpOnly, Secure e SameSite=Strict; o refresh tem Path restrito. `__Host-audry-flow` é Lax (exigência do PKCE, registrada). O logout apaga os cookies repetindo prefixo e Path. |
| Hash fraco | OK. Nenhum `md5`, `sha1` nem `Math.random` em código de app. Os IDs e segredos usam `crypto`. |
| Erros | OK. O `error.message` só vai para o detalhe interno do `AppError`. O corpo é sempre `{ code, traceId }`, e um 500 nunca leva stack. |
| Redirect | OK. O `next` do Google passa por `toSafeNextPath` na entrada e na leitura do cookie assinado. O erro vai para `/entrar?erro=<código fixo>`. O `window.open` só abre o artigo de ajuda, com `noopener,noreferrer`. |
| Exposição | OK. Sem `debug: true` e sem Swagger. |

**Passo 3 — Perguntas por rota.**
- **Rotas de loja** (`GET /stores/:storeId`, `campaigns` GET/POST/PATCH/DELETE e `/end`, `PUT ifood-plan`, `PATCH settings`, `POST onboarding/complete`):
  1. Exigem sessão (`requireSession`: JWT por JWKS e `private.is_session_active` no banco).
  2. As mutações usam `protectedMutation` (Origin exato, JSON, sessão e CSRF HMAC ligado ao `session_id`).
  3. O `storeId` é validado como UUID e a consulta roda com RLS por `private.is_store_member()`. Loja alheia dá 404, provado pelo smoke `idor` e pelos testes de isolamento do `test:db`.
  4. As entradas usam schemas Zod `.strict()` de `@audry/contracts`.
  5. Datas e "hoje" vêm do servidor (São Paulo); a comissão de referência vem da API.
  6. O onboarding é atômico e serializado; o limite de 20 promoções é conferido no servidor.
  7. O erro é um código genérico com `traceId`.
- **`POST /onboarding`:** mesma composição. Loja já existente dá 409 `STORE_ALREADY_EXISTS`, sem detalhe.
- **`GET /me`, `GET /reference/ifood-plans`:** só com sessão, só leitura, sem `id` do cliente.
- **Auth antes do login** (`/email-code`, `/email-code/verify`, `/magic-link/confirm`, `/refresh`):
  - todas exigem Origin exato e `X-Audry-Client`;
  - limites no Durable Object por IP e por e-mail;
  - a resposta é genérica (não revela se a conta existe);
  - o 429 conta pelo texto digitado.
- **`/google/start` e `/callback`:**
  - PKCE no Worker, com o verifier no cookie assinado `__Host-audry-flow` (10 min);
  - o `redirect_to` sai do `APP_ORIGIN` da config, nunca do Host;
  - o cookie de fluxo é apagado em qualquer resultado.
- **`/health`:** público, sem dado.
- **Fluxo de sessão:**
  - rotação: o GoTrue gira a cada refresh;
  - reuso: detectado só com o token de duas gerações atrás; apaga os cookies e registra `refresh_token_reuse` (limitação abaixo);
  - flags de cookie: OK;
  - CSRF: OK;
  - logout: `scope=local` apaga a sessão no GoTrue, e o access antigo cai na hora pelo `is_session_active` (smoke auth-9).

**Passo 4 — Correções.** Nenhuma violação no código desta entrega. Os scripts novos são locais, falam só com `127.0.0.1` (Mailpit) e com o `wrangler dev`, e não leem chave. Nenhum controle foi afrouxado para um portão passar.

**Passo 5 e 6 — Classificação e riscos remanescentes.**

| # | Risco | Severidade | Recomendação |
|---|---|---|---|
| R1 | **Reuso de refresh.** Mitigado no local: com a migration f6f9e12, a família revogada derruba o access na próxima requisição. Restam três pontos: (a) o GoTrue ainda aceita o pai imediato do token ativo, então o replay de uma geração atrás não é detectado; (b) a correção ainda não está no `audry-dev`; (c) se o GoTrue passar para o esquema novo de refresh (`refresh_token_hmac_key`), a checagem pode derrubar todo mundo. | Médio | O dono aplica com `db push`. Antes de cada atualização do Supabase, conferir de novo a contagem `esquema_novo`. CONTA-04 segue pendente. |
| R2 | **Números de limite assumidos** em `AUTH_RATE_LIMITS` (e-mail 5/h, código 5/10 min por e-mail e 30/10 min por IP, confirmação 10/10 min, refresh 30/10 min). | Médio | Revisar com uso real antes do lançamento. |
| R3 | **Comissões de referência** (Básico e Entrega) e o **caminho do menu no Portal** ("Meu plano ou parecida") não foram confirmados com fonte oficial. | Médio (produto) | Confirmar com o dono antes de abrir para clientes. O app já trata o valor como "referência, confira no contrato". |
| R4 | **Sem SMTP próprio** no projeto hospedado: o e-mail sai no modelo padrão em inglês, limitado a 2 por hora, só para o time. | Alto para o lançamento, N/A no dev | SMTP próprio e modelos pt-BR antes do lançamento público. |
| R5 | **Limites por IP do Supabase Auth** valem para o IP de saída do Worker: todos os donos compartilham o mesmo orçamento. | Médio | Subir os limites no painel antes de abrir ao público (Pitfall 10). |
| R6 | **Chaves legadas `anon` e `service_role` ainda ligadas** no projeto hospedado. O app não usa nenhuma das duas, mas uma chave legada vazada daria acesso direto. | Médio | Desligar as chaves legadas no painel do Supabase (o dono faz). |
| R7 | **Durable Object fora do ar = 500** nas rotas de auth com limite (fail closed). | Baixo | Se o dono preferir, trocar por 503 `AUTH_UNAVAILABLE`. |
| R8 | **`css-what` < 8.1.0** (3 avisos moderados), só no build do site via `astro > svgo`, sobre SVGs próprios. | Baixo | Acompanhar as atualizações do Astro, sem `overrides` fora do portão de pacotes. |
| R9 | **`audry_migrator` adiado:** as migrations rodam com o papel padrão do Supabase. | Baixo | Criar antes da produção. |
| R10 | **Google no app instalado do iPhone.** A suposição A1 da RESEARCH não se confirmou neste aparelho: o Google voltou para o app instalado (resposta a). | Baixo | Repetir a seção CONTA-01-iphone-app a cada versão grande do iOS. Não é preciso `--gaps`. |

**Não pôde ser verificado pelo repositório:**
- **Painel do Supabase:** MFA, Data API do `public` desligada no hospedado, chaves legadas, URL allowlist do Auth e limites por IP.
- **Painel da Cloudflare:** MFA, segredos gravados e regras de borda.
- **Google Cloud:** origens e redirects autorizados do cliente OAuth.
- **Banco pelo Hyperdrive com sessão real:** depende do teste em aparelho.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Bloqueio] Ordem das tarefas trocada**
- **Found during:** início da execução.
- **Issue:** o Docker Desktop estava fechado, e a precondição da tarefa 1 não valia.
- **Fix:** a tarefa 2 rodou antes. A tarefa 1 rodou depois que o orquestrador subiu o stack local. Nenhuma das duas depende da outra.

**2. [Rule 1 - Bug no plano] O log `auth.session_started` não existe**
- **Found during:** tarefa 2.
- **Issue:** a plan mandava conferir o `sub` do CONTA-03 por esse log no `wrangler tail`.
- **Fix:** o roteiro usa contagens no SQL Editor (`auth.users`, e `auth.identities` com 2 formas de entrar no mesmo usuário), sem PII e sem CLI para o dono.
- **Files modified:** `docs/operacao/teste-em-aparelhos.md`.
- **Commit:** 5370873.

**3. [Rule 2 - Correção] Viewport fixado antes de navegar**
- **Found during:** tarefa 1.
- **Issue:** `screenshot()` só emulava o celular na hora do print.
- **Fix:** entraram `page.setViewport` e a função pura `buildViewportParams` em `scripts/lib/cdp-browser.mjs` (arquivo fora do `files_modified`), com teste em `tests/scripts/cdp-browser.test.ts`.
- **Commits:** d93527d, ad739c6.

**4. [Rule 2 - Repetível] E-mail de login por execução**
- **Issue:** o GoTrue manda 1 e-mail por minuto por endereço, e a loja nasce uma vez por conta. Um `FICTITIOUS_EMAIL` fixo só rodaria uma vez.
- **Fix:** o login usa `runEmail(stamp)` = `voce+manual-N@example.com`. O print da tela de entrada mostra `voce@example.com`, e no celular as outras telas só mostram a inicial "V".

**5. [Ajuste] Ordem da lista e campos**
- `MANUAL_PRINTS` segue a ordem do fluxo (a Início vem depois do passo 3).
- Os campos são `waitForText` (texto visível, no lugar de seletor) e `scrollTo`, que enquadra a tela antes do print.

**6. [Ajuste] Data dos artigos**
- A última linha dos três artigos passou para "Atualizado em 13/12/2026". O texto dos passos não mudou.

## Requisitos

- **CONTA-01:** marcado agora. Google provado no Chrome do Android, no Safari do iPhone e no app instalado do iPhone.
- **CONTA-05:** provado nos três (já estava marcado).
- **FUND-03:** provado na máquina do dono (já estava marcado).
- **CONTA-03:** já estava marcado por uma plan anterior, e eu não desmarquei. Nesta plan, só parte dele foi provada:
  - provado: uma conta por identidade Google, com 0 e-mails duplicados;
  - não testado no dev: o caminho "mesmo e-mail pelo Google e pelo link cai na mesma conta", que depende do SMTP próprio;
  - o vínculo automático do Supabase nunca foi provado de ponta a ponta (o local não tem Google configurado).
  
  Recomendo que o `/gsd-verify-work` trate o CONTA-03 como parcial, até a seção CONTA-03 do roteiro rodar com SMTP.
- **CONTA-02:** provado só no local (Mailpit); no dev, Pendente SMTP.
- **CONTA-04:** segue pendente (replay de uma geração atrás e correção ainda não aplicada no dev hospedado).

## Known Stubs

Nenhum.

## New UI copy

Nenhum texto novo na interface. Os textos alternativos dos prints (`alt`, em pt-BR) estão em `scripts/smoke/manual-print-list.mjs`, para revisão do dono.

## Threat Flags

Nenhuma superfície nova. As mitigações conferidas:
- T-01-56: loja e e-mail fictícios fixos; o print do código é tirado antes de digitar; `manual-print-list.test.ts` confere os dados.
- T-01-57: memória só por `memory_guard.py`; o roteiro cita as contas pelo papel; `device-test-guide.test.ts` recusa e-mail fora de `example.com`.
- T-01-58: seção 9 sobre a fase inteira.
- T-01-SC: nenhum pacote novo; `check:deps` e `audit` nos portões.

## Memória

Novas entradas, todas sem valores nem PII. O `.ai/` está no `.gitignore`, então a memória não é versionada:
- `tool-quirks`: viewport do CDP antes de navegar; o hook do gitleaks falha fechado sem `.gitleaks.toml`.
- `decisoes-arquitetura`: prints do manual pelo `manual-prints`.
- `infra-deploy`: checklist antes da produção (SMTP, chaves legadas, limites por IP, `audry_migrator`, `AUTH_RATE_LIMITS`).

As entradas pedidas pela plan (JWKS local, Worker único com Static Assets, cookie `__Secure-` de refresh, CSRF por HMAC, `AuthGateway`, `is_session_active`, nomes no plural, `audry_migrator`, Hyperdrive sem cache, nomes dos segredos) já existiam e continuam corretas.

O `commits: 6` medido desde ca6f272 inclui f6f9e12 e 5510423, feitos pelo orquestrador. Esta plan tem 4 commits próprios mais o commit final de docs.

## Self-Check: PASSED

- Arquivos criados conferidos: os 2 scripts, os 9 PNGs, o roteiro e os 2 testes novos.
- Commits conferidos no HEAD: 5370873, d93527d, ad739c6, f0262a4 (e f6f9e12 e 5510423, do orquestrador).
