# Phase 1: Fundação + Conta e loja - Research

**Researched:** 2026-12-11
**Domain:** Monorepo TypeScript em Cloudflare Workers (Hono, BFF) + Supabase Auth/Postgres com RLS + PWA React + landing estática
**Confidence:** MEDIUM (stack e configuração verificadas em documentação oficial e no registro npm; três pontos de LOW dependem de teste em aparelho real ou de spike: retorno do OAuth no PWA do iPhone, `auth.uid()` com o papel `audry_app` e `_headers` na rota de fallback do SPA)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Cadastro em 3 passos (onboarding)**
- **D-01:** A ordem é **Loja → Plano do iFood → Promoções**.
  - O passo 1 pede nome da loja, cidade, tipo de cardápio (hamburgueria, açaí, marmitaria, pizzaria, lanchonete ou outro) e canais.
  - O "Conectar seus dados" do protótipo não é um passo do cadastro: vira o primeiro cartão da tela Início e ganha função na fase 2.
- **D-02:** Os canais (iFood, WhatsApp e balcão) são todos opcionais, com no mínimo **um** marcado (validação no front e no Zod do back). O iFood não é travado.
- **D-03:** Os passos 2 (plano) e 3 (promoções) podem ser pulados.
  - O passo 2 tem "Faço depois".
  - O passo 3 tem "Faço depois" e "Não ativei nenhuma promoção".
  - Plano pulado deixa a loja como "plano a confirmar".
  - Tudo pode ser completado em "Minha loja".
- **D-04:** Cada promoção (`store_campaigns`) guarda:
  - tipo: cupom, desconto em item, entrega grátis ou % no cardápio;
  - valor, que pode ser `<algo>_amount_cents` ou `<algo>_rate`, conforme o tipo;
  - início e fim opcionais (`_date`);
  - dias da semana.
  - Motivo: a regra 3 da fase 3 vai usar esses campos para decidir se um desconto pago pela loja estava coberto. — **Reversibility:** costly — mudar o formato depois exige migration de `store_campaigns` e ajuste da regra 3.
- **D-05:** A rota `POST /api/v1/onboarding` cria o perfil, a loja e o vínculo em `store_members` numa transação, sem trigger (skill `database`). Os passos 2 e 3 salvam por `PATCH /api/v1/stores/:storeId/settings`, ou por rotas equivalentes definidas no plano, sempre com `storeId` conferido contra `store_members`.

**Plano do iFood**
- **D-06:** Escolhido o plano (Básico ou Entrega), o campo da comissão vem preenchido com o **valor de referência** público, editável, com a frase "Confira no seu contrato".
  - Os valores de referência ficam numa configuração do back-end, fácil de atualizar, e nunca fixos no front.
  - O front só exibe o que a API devolve.
- **D-07:** O passo pede **só a comissão** (`commission_rate numeric(7,4)`), sem a taxa de pagamento online. A taxa real vem dos lançamentos (fase 2) e entra no lucro (fase 5).
- **D-08:** O botão "Não sei meu plano" marca "plano a confirmar", abre o artigo 2 do manual ("onde achar seu plano no Portal") e deixa o dono seguir o cadastro. Na fase 2 o botão passa a aceitar o print.
- **D-09:** `store_ifood_plan` guarda **histórico**, com uma linha por plano e a data em que passou a valer (`valid_from_date`). Mudar de plano cria uma linha nova e não sobrescreve a anterior.
  - Motivo: a regra 2 da fase 3 compara cada pedido com o plano vigente na data do pedido. — **Reversibility:** one-way — trocar por "só o plano atual" depois perderia o histórico e exigiria migration.

**Ambientes e infraestrutura**
- **D-10:** O repositório fica no **GitHub**, com a CI no **GitHub Actions** (`.github/workflows/`).
  - O dono cria o repositório privado; o remoto só é configurado e o push só é feito quando ele pedir.
  - Os jobs rodam em push e PR para `development` e `main`: lint, typecheck, `pnpm test`, gitleaks, migrations num Supabase local descartável e o teste de isolamento.
- **D-11:** A fase termina com **deploy num ambiente de dev na internet**, com Worker de dev, site de dev e o projeto `audry-dev`. Só assim dá para provar o login no Android e no iPhone, inclusive com o app adicionado à tela inicial.
  - O dono cria as contas e os projetos (Cloudflare, Supabase `audry-dev`, Google Cloud OAuth, GitHub).
  - O plano entrega um passo a passo e os **nomes** dos segredos. Os valores nunca passam pelo chat nem pelo repositório.
- **D-12:** Ainda **não há domínio próprio**. Em dev, um único Worker em `*.workers.dev` serve o app (assets estáticos) e a `/api/*` na mesma origem, preservando o "sem CORS" do adendo BFF.
  - O domínio próprio (`app.<dominio>` para o app e o domínio raiz para o site) entra antes da produção.
  - A pesquisa da fase deve confirmar se servir o PWA pelo Worker (static assets) em vez do Cloudflare Pages exige um adendo na ADR-001. Se exigir, registrar o adendo.
- **D-13:** O dono tem ou vai instalar o **Docker Desktop**. O desenvolvimento local usa `supabase start` (Supabase CLI), idêntico ao da CI, e o teste de RLS roda localmente.

**Entrada, landing e pós-cadastro**
- **D-14:** A entrada pública é uma **landing page de vendas completa**, que é um site estático separado em `apps/site` (ex.: Astro, decisão final da pesquisa) no Cloudflare.
  - Conteúdo: dor, como funciona, achados, recuperação, lucro, app no celular, preços, garantia e perguntas frequentes.
  - O botão **"Entrar"** fica no canto superior direito e leva à tela de login do app.
  - A tela de login do app tem "Entrar com Google" em destaque e "Receber link por e-mail" logo abaixo (bloco 01).
- **D-15:** As telas do app aparecem na landing como **animações em HTML/CSS de como o sistema funciona** (ex.: "A Audry achou R$ 1.558" subindo, o saldo positivo aparecendo, um achado virando "recuperado"). Não são uma demo clicável e não chamam a API.
  - Os dados são fictícios, da "Hamburgueria do Bairro".
  - As animações respeitam `prefers-reduced-motion` e funcionam sob CSP sem `unsafe-inline` (CSS em arquivo e, se houver JS, arquivo próprio).
- **D-16:** A landing mostra os planos Grátis, Essencial R$ 59 e Pro R$ 99, com "15 dias grátis, sem cartão" e a garantia em destaque. Preços e textos ficam em arquivos de conteúdo do site, fáceis de trocar quando o bloco 07 for validado.
- **D-17:** Os textos de venda são **rascunhados pelo Claude** a partir de `docs/pesquisa/relatorio-dores-e-validacao.md` e `docs/produto/audry-produto.md`, na linguagem do dono. O dono aprova antes de publicar (checkpoint humano no plano).
- **D-18:** Depois do cadastro, o dono vê a **tela Início em estado vazio**:
  - "Falta só trazer seus números";
  - o cartão "Enviar relatório" marcado "em breve";
  - o resumo da loja, com atalho para "Minha loja".
- **D-19:** Telas **com o celular primeiro e web responsiva**: o mesmo componente, com menu lateral a partir do tablet, como o "Web 0" do protótipo.
- **D-20:** No dev, o link mágico sai pelo **SMTP embutido do Supabase**, com o modelo do e-mail em português e a marca Audry. O SMTP próprio de produção (ex.: Resend ou SES) é decidido antes do lançamento (checklist `docs/seguranca/seguranca-supabase.md` §4).

**Git e entregas**
- **D-21:** O trabalho é feito na branch `development`; a `main` é produção. Os commits seguem Conventional Commits, pequenos e padronizados (`feat:`, `fix:`, `test:`, `chore:`, `docs:`, com escopo quando ajudar), para facilitar a revisão.
- **D-22:** `CLAUDE.md` e `.claude/` não são versionados (gitignore global do dono, decisão mantida). O `.gitignore` do projeto não deve reabri-los.

### Claude's Discretion
- O framework do `apps/site` (Astro é a sugestão) e se ele compartilha os tokens do tema café com `apps/web` por um pacote (ex.: `packages/brand-tokens`) ou por um arquivo CSS gerado.
- Os nomes exatos das rotas de configuração da loja, desde que sigam `/api/v1/...`, a anti-IDOR e o CSRF.
- A ferramenta de lint e format (ESLint + Prettier ou Biome), desde que rode na CI.
- A organização das plans e waves da fase, que é grande. O planner pode dividir em plans paralelos, por exemplo: fundação e CI → banco e RLS → auth BFF → onboarding e telas → landing → deploy de dev.

### Deferred Ideas (OUT OF SCOPE)
- Troca das animações da landing pelas telas reais do app: SITE-05, fase 9.
- Domínio próprio (`app.<dominio>` e domínio raiz) e SMTP próprio de produção: antes do lançamento.
- O valor da comissão de referência de cada plano do iFood precisa ser confirmado com uma fonte oficial antes da produção.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FUND-01 | `pnpm test` na raiz roda o Vitest de `apps/web`, `apps/api`, `packages/auditoria`, `packages/db` | Vitest 5 `test.projects` com globs; Hono testável em Node com `app.request()` e fakes (seção Monorepo e Validation Architecture) |
| FUND-02 | CI em push/PR para `development` e `main`: lint, typecheck, testes, gitleaks, migrations em Postgres descartável com teste de isolamento | `supabase/setup-cli@v3` + `supabase start`; gitleaks por binário fixado; Biome `ci`; `tsc -b`; esqueleto do workflow |
| FUND-03 | gitleaks no pre-commit bloqueia segredo | Hook em `.git/hooks/pre-commit` instalado por script (NÃO lefthook/husky, por causa do `core.hooksPath` global do dono); `gitleaks git --pre-commit --staged` |
| FUND-04 | `env` validado com Zod na 1ª requisição, falha fechada | Config Zod 4 lazy em módulo; nomes de variáveis na seção "Setup do dono" |
| FUND-05 | Headers de segurança + `no-store` em `/api/*`; app com `_headers` e CSP | Hono `secureHeaders` + middleware próprio; `_headers` dos Static Assets não cobre respostas geradas pelo Worker |
| SITE-01..04 | Landing estática, animações CSS, planos/garantia em arquivos de conteúdo, SEO e Lighthouse ≥ 90 | Astro 7 estático, `inlineStylesheets: 'never'`, teste "csp-lint" no `dist`, `@lhci/cli`, fonte `@fontsource-variable` |
| CONTA-01 | Google até o passo 1 em ≤ 2 toques (Android, iPhone, PWA) | BFF com PKCE no servidor; **risco iPhone PWA** com plano de contingência |
| CONTA-02 | Link mágico (1 h, resposta genérica, 5/h por e-mail e IP) | Template com `token_hash` + código de 6 dígitos; limite em Durable Object (o binding de rate limit só aceita 10 s ou 60 s) |
| CONTA-03 | Mesmo e-mail por Google e link mágico = mesma conta | Vinculação automática por e-mail único em `auth.users`; spike obrigatório em `audry-dev` |
| CONTA-04 | Cookies `__Host-`, access 15 min, refresh com rotação, CSRF + Origin | Cookies, JWKS com `jose`, CSRF HMAC vinculado a `session_id`; **nota sobre `__Host-` exigir `Path=/`** |
| CONTA-05 | Logout invalida no servidor e limpa cache | `POST /logout?scope=local` + limpeza de cookies + checagem de sessão ativa |
| CONTA-06 | Onboarding cria perfil, loja e vínculo sem trigger | Transação com `set_config` e políticas `TO audry_app`; UUID gerado no app (sem `RETURNING` em `stores`) |
| CONTA-07 | Plano Básico/Entrega + comissão editável | `store_ifood_plans` com histórico; valores de referência (12% e 23%, fontes de terceiros) na config do back-end |
| CONTA-08 | Promoções marcadas no cadastro e em "Minha loja" | `store_campaigns` + `store_campaign_weekdays` |
| CONTA-12 | RLS em 100% das tabelas, 404 em ID de outra loja, teste automatizado | Teste Vitest com `audry_app` e claims forjadas + teste de catálogo (`pg_class.relrowsecurity`) + teste de rotas |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

Diretivas acionáveis extraídas de `CLAUDE.md` (raiz) e `.claude/CLAUDE.md`, com a mesma autoridade das decisões travadas. As skills `seguranca`, `backend`, `database` e `frontend` (seção 0 de cada) também valem; `seguranca` prevalece em conflito.

- **Stack:** TypeScript `strict`; React + Vite; Tailwind só com tokens do tema café; TanStack Query; Hono + Zod `.strict()` (em Zod 4, usar `z.strictObject`); Supabase Postgres via Hyperdrive com `audry_app` sem `BYPASSRLS`; Vitest; pnpm workspaces.
- **Arquitetura:** `apps/web`, `apps/api`, `packages/auditoria`, `packages/db`, `supabase/`; acesso a dados só por `packages/db`, sempre com `storeId`.
- **Segurança:** front nunca usa `supabase-js` nem guarda token; sessão em cookies `HttpOnly; Secure; SameSite=Strict`; CSRF + Origin; mesma origem, sem CORS; `Cache-Control: no-store` em `/api/*`; Data API do `public` desligada; `service_role` fora da aplicação; gitleaks no pre-commit e na CI.
- **Dados:** dinheiro `bigint` `<algo>_amount_cents`; percentuais `numeric(7,4)` `<algo>_rate`; `timestamptz` UTC; `store_id` + RLS por `private.is_store_member()`; sem trigger de regra de negócio; sem view com soma; migrations só em `supabase/migrations/` (nome `AAAAMMDDHHMMSS_descricao.sql`); constraints e índices com nome explícito (`pk_`, `fk_`, `uq_`, `ck_`, `idx_`); tabelas no plural.
- **Código:** funções de 4 a 20 linhas, arquivos < 500 linhas, tipos explícitos (sem `any`), early return, máximo 2 níveis de indentação, teste para toda função nova, dependências injetadas, bibliotecas de terceiros atrás de interface própria, mocks com classes fake nomeadas, logs JSON estruturados, mensagens de exceção com o valor ofensivo e o formato esperado.
- **Idioma:** interface e documentação em pt-BR; código, identificadores e commits em inglês. Textos de UI em `apps/web/src/lib/messages.ts`.
- **Definição de pronto:** `pnpm test` verde + revisão de segurança (skill `seguranca` §9) + artigo do manual criado ou atualizado (artigos 1, 2 e 3 nesta fase).
- **Memória viva:** consultar `.ai/memory/` antes de agir (busquei `supabase`, `hyperdrive`, `auth`, `cookie`, `rls`, `workers`: só há as decisões de arquitetura já registradas; nenhum quirk anterior). Nunca editar `.ai/memory/` direto; registrar via `memory_guard.py upsert`. As armadilhas descobertas abaixo são candidatas a registro em `tool-quirks`/`infra-deploy` **depois** de validadas no código.
- **Contas externas:** o desenvolvimento não cria contas nem projetos; o dono cria e configura os segredos fora do chat.
- **Git:** branch `development`, Conventional Commits pequenos; `CLAUDE.md` e `.claude/` ficam fora do versionamento (D-22).
- **GSD:** edições de arquivo só dentro de um fluxo GSD.

## Summary

A fase é um greenfield completo e grande. A pilha pedida nas ADRs e nas skills é viável e atual (Hono 5, Zod 4, Vitest 5, Vite 8, Astro 7, Supabase CLI 3), mas a pesquisa achou **15 pontos em que a documentação atual contradiz uma premissa dos documentos do projeto** ou que mudam a forma de implementar. Os mais importantes: (1) o `@supabase/ssr` guarda access e refresh token **no mesmo cookie** e não deixa separar o `Path` do refresh, então a recomendação é uma interface própria (`AuthGateway`) sobre a API REST do GoTrue; (2) o prefixo `__Host-` **exige `Path=/`**, logo o cookie de refresh com `Path=/api/v1/auth/refresh` só pode usar `__Secure-` (precisa de confirmação do dono, porque CONTA-04 diz `__Host-`); (3) o binding de Rate Limiting só aceita janelas de 10 s ou 60 s, então "5 por hora" precisa de um Durable Object (grátis em SQLite); (4) o cache de consultas do Hyperdrive vem ligado e **não tem o contexto da RLS na chave**, então a configuração do Hyperdrive tem de ser criada com `--caching-disabled`; (5) `hono/csrf` só confere formulários, não JSON.

Há ainda armadilhas de ambiente e de ferramenta: o dono tem `core.hooksPath` **global** (um hook de commit-msg próprio que encadeia `.git/hooks`), o que inviabiliza lefthook e husky e leva a um hook simples versionado; `@cloudflare/vitest-pool-workers` foi renomeado e o `vitest@5` só combina com `@cloudflare/vitest-plugin`; `typescript@7` não tem API JS estável e o `typescript-eslint` não o suporta, então fixar `typescript@6.0.3` e usar Biome para lint/format; o `supabase init` da CLI 3 cria `config.jsonc` (não `config.toml`) e o SMTP embutido do Supabase **só entrega para membros do time e limita a 2 e-mails por hora no projeto**, o que afeta o teste de aceite do link mágico (D-20).

O maior risco de produto é CONTA-01 no **PWA instalado do iPhone**: a evidência disponível é anedótica (fóruns e PRs), sem documento da Apple. A pesquisa recomenda tratar como risco LOW: spike em aparelho real no primeiro deploy de dev, e já projetar a contingência (código de 6 dígitos digitado no próprio PWA para o link mágico, e fluxo de "entrega" com código de uso único para o Google, se o simples falhar).

**Primary recommendation:** Construir o BFF de autenticação como uma interface própria (`AuthGateway`) sobre os endpoints REST do GoTrue, com cookies `__Host-audry-at` (acesso) e `__Secure-audry-rt` (refresh, `Path` restrito), validação do JWT por JWKS com `jose` (ES256 fixado), RLS com políticas `TO audry_app` e `set_config` por transação, limites de envio em Durable Object, um único Worker servindo `/api/*` e os assets do app, e provar tudo com um teste Vitest de isolamento contra `supabase start` na CI.

## Descobertas que mudam o plano (leia primeiro)

| # | Descoberta | Impacto | Fonte |
|---|-----------|---------|-------|
| 1 | `__Host-` exige `Secure`, sem `Domain` e `Path=/`. Refresh com `Path=/api/v1/auth/refresh` só pode ser `__Secure-` | Decisão do dono sobre a redação de CONTA-04 (Open Question 1) | [CITED: developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie] |
| 2 | `@supabase/ssr` grava access+refresh num cookie só (`sb-<ref>-auth-token`, em pedaços `.0`, `.1`), `httpOnly: false` por padrão; `cookieOptions.name` troca o nome | Não atende `Path` próprio do refresh; usar `AuthGateway` próprio | [VERIFIED: leitura de `@supabase/ssr@0.12.7` `src/createServerClient.ts` e `src/utils/constants.ts` desta sessão] |
| 3 | SameSite=Strict não é enviado em navegação top-level vinda de outro site; o retorno do Google/Supabase para `/api/v1/auth/callback` chega sem cookies Strict | O cookie do PKCE (`code_verifier`) precisa ser `SameSite=Lax` (exceção justificada pela skill §2.3) | [CITED: MDN Set-Cookie, seção `Lax`; inferência para redirecionamentos marcada [ASSUMED]] |
| 4 | Binding de Rate Limiting: `period` só `10` ou `60` s, contagem por localização e eventualmente consistente | Não serve para 5/h; usar Durable Object SQLite (plano grátis permite) | [CITED: developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/], [CITED: developers.cloudflare.com/durable-objects/platform/pricing/] |
| 5 | Hyperdrive cacheia leituras 60 s por padrão; o texto da consulta é a chave; contexto de sessão não é citado como parte dela | Criar o Hyperdrive com `--caching-disabled` (risco de vazamento entre lojas) | [CITED: developers.cloudflare.com/hyperdrive/concepts/query-caching/] |
| 6 | `hono/csrf` só valida `application/x-www-form-urlencoded`, `multipart/form-data` e `text/plain` | CSRF de JSON tem de ser middleware próprio | [CITED: hono.dev/docs/middleware/builtin/csrf] |
| 7 | `_headers` dos Static Assets não se aplica a respostas geradas pelo Worker | Headers de `/api/*` vão no middleware; `_headers` só cobre os assets | [CITED: developers.cloudflare.com/workers/static-assets/headers/] |
| 8 | SMTP embutido do Supabase: 2 e-mails/h por projeto e só entrega a membros do time | D-20 limita o teste de aceite; plano deve prever uma decisão (Open Question 3) | [CITED: supabase.com/docs/guides/auth/rate-limits], [CITED: supabase.com/changelog/29370-supabase-auth-changes-to-default-email-provider via WebSearch] |
| 9 | Supabase CLI 3.x: `supabase init` cria `config.jsonc`; comandos de banco miram o local por padrão; `--remote` e `--yes` para o hospedado; `[inbucket]` virou `[local_smtp]` | Fixar a CLI, decidir formato do config, ajustar comandos de CI | [CITED: supabase.com/docs/guides/local-development/cli/migrating-to-v3.md] |
| 10 | `typescript@7.0.2` é o `latest`, sem API JS; `typescript-eslint@8.75.0` aceita `typescript >=4.8.4 <6.1.0` | Fixar `typescript@6.0.3`; Biome para lint/format | [VERIFIED: npm view typescript-eslint@8.75.0 peerDependencies, 2026-12-11], [CITED: devblogs.microsoft.com/typescript/announcing-typescript-7-0/ via WebSearch] |
| 11 | `@cloudflare/vitest-pool-workers@0.23.0` exige `vitest ^4.1.0` e está marcado "renamed to @cloudflare/vitest-plugin"; o plugin aceita `^4.1.0 \|\| ^5.0.0` | Testes da API em Node puro com fakes; plugin só para um teste opcional do Durable Object | [VERIFIED: npm view, 2026-12-11] |
| 12 | `core.hooksPath` global do dono aponta para `C:/Users/Alexandrino/.config/git/hooks`, com um `commit-msg` próprio e um `_encadear` que chama `.git/hooks/<nome>` do repositório | lefthook/husky mexeriam no hooksPath; usar um `pre-commit` em `.git/hooks` instalado por script | [VERIFIED: `git config --show-origin --get-all core.hooksPath` e leitura de `_encadear` nesta sessão] |
| 13 | Pages não está descontinuado, mas a Cloudflare "recomenda Workers para novos projetos"; `_headers` e SPA funcionam nos Static Assets | Um Worker serve app e `/api/*` na mesma origem; **sim**, a ADR-001 precisa de adendo | [CITED: developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/], [CITED: docs.astro.build/en/guides/deploy/cloudflare/] |
| 14 | Os limites por IP do Supabase Auth (`/token` 150/5 min, `/verify` e `/otp` 30/5 min) contam o IP de saída do Worker, compartilhado por todos os usuários; encaminhar o IP exige chave secreta (`sb_secret_`), proibida pelas skills | Em escala, subir esses limites no painel; em dev não é problema | [CITED: supabase.com/docs/guides/auth/rate-limits e /ip-forwarding] |
| 15 | O Postgres aplica a política SELECT ao `RETURNING`; `INSERT INTO stores ... RETURNING` falha antes de existir o vínculo | Gerar o UUID da loja no app e não usar `RETURNING` nesse insert | [ASSUMED: comportamento do PostgreSQL; coberto pelo teste de onboarding] |

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Login Google / link mágico (PKCE, callback, verify) | API / Backend (Worker BFF) | Supabase Auth (GoTrue) | O navegador nunca vê token; o Worker fala com o GoTrue e grava cookies |
| Sessão (cookies, refresh, logout, CSRF) | API / Backend | Browser (só cookies HttpOnly) | JS não lê token; o `api-client` só reage a 401 e reenvia |
| Validação do JWT por requisição + sessão ativa | API / Backend | Database (função de sessão ativa) | Zero Trust a cada requisição; JWKS em cache no isolate |
| Isolamento entre lojas (RLS) | Database / Storage | API (filtro `storeId` + 404) | Defesa em profundidade: consulta com `storeId` e política `TO audry_app` |
| Cadastro em 3 passos (regras: ≥ 1 canal, tipos) | API / Backend (Zod em `packages/contracts`) | Browser (espelho de UX) | Regra no servidor; front só dá feedback |
| Valores de referência da comissão (12%/23%) | API / Backend (config) | — | D-06: nunca fixos no front |
| Headers de segurança de `/api/*` | API / Backend (middleware) | — | `_headers` não cobre respostas do Worker |
| Headers e CSP do app e do site | CDN / Static (`_headers`) | — | Aplicados pelos Static Assets às respostas de arquivo e ao fallback do SPA (a confirmar, A3) |
| Rate limit de envio (5/h por e-mail e IP) | API / Backend (Durable Object) | — | Estado compartilhado e consistente, sem tocar no banco antes do login |
| Landing, animações CSS, preços | CDN / Static (`apps/site`) | — | Sem JS de dados, sem chamada à API |
| Casca do app (rotas, formulários, tema café) | Browser / Client (React) | — | Somente apresentação (skill `frontend` §1) |
| PWA "casca" (manifest, ícones) | CDN / Static | Browser | Sem service worker nesta fase (PWA-01..05 são da fase 6) |

## Standard Stack

Versões lidas com `npm view` em 2026-12-11 (a data de hoje do projeto). Context7 não estava disponível como ferramenta nesta sessão; a documentação foi lida diretamente nos sites oficiais.

### Core
| Library | Versão | Purpose | Why Standard |
|---------|--------|---------|--------------|
| `typescript` | **6.0.3** (fixar; o `latest` 7.0.2 não serve) | Typecheck (`tsc -b`) | `typescript-eslint`, `@astrojs/check` (peer `^5 \|\| ^6`) e ferramentas de framework ainda usam a API JS do 6.x |
| `hono` | 5.0.1 | Roteamento e middlewares do Worker | Decisão do projeto (skill `backend`); v5 mudou a assinatura de cookies assinados (inclui o nome do cookie) |
| `zod` | 4.6.7 | Schemas estritos (`z.strictObject`) | Decisão do projeto; `.strict()` ainda existe, mas o Zod 4 recomenda `z.strictObject()` |
| `jose` | 6.3.1 | `createRemoteJWKSet` + `jwtVerify` (ES256) | Citada na documentação do Supabase para verificar JWT fora do cliente |
| `pg` | 8.23.1 (+ `@types/pg` 8.23.1) | Driver Postgres no Worker (Hyperdrive) e nos testes | Cloudflare recomenda `pg` (melhor compatibilidade com cache) e pede `pg` > 8.16.3 no exemplo do Supabase |
| `wrangler` | 4.173.1 | Dev, deploy, `wrangler types`, Hyperdrive | Oficial; tipos de runtime via `wrangler types` (sem `@cloudflare/workers-types`) |
| `vitest` | 5.1.2 | Testes em todo o monorepo (`test.projects`) | Decisão do projeto; exige Vite ≥ 6.4 e Node ≥ 22.12 |
| `vite` | 8.4.2 | Build do `apps/web` | Astro 7 também embute Vite ^8.4.1 |
| `react`, `react-dom` | 19.3.1 | UI | Decisão do projeto |
| `react-router` | 8.5.4 | Rotas do cliente | Peer `react >= 19.2.7`; Node ≥ 22.22 |
| `@tanstack/react-query` | 5.108.7 | Dados remotos | Decisão do projeto |
| `tailwindcss` + `@tailwindcss/vite` | 4.3.5 | Estilo só com tokens | Decisão do projeto; v4 configura tema em CSS (`@theme`) |
| `@vitejs/plugin-react` | 6.3.1 | JSX/Fast Refresh | Peer `vite ^8` |
| `astro` | 7.5.0 | `apps/site` estático | Sugestão do CONTEXT; `output: 'static'` por padrão |
| `@fontsource-variable/plus-jakarta-sans` | 5.3.1 | Fonte auto-hospedada (família `'Plus Jakarta Sans Variable'`, pesos 200 a 800, OFL-1.1) | Skill `frontend`: sem Google Fonts |
| `@biomejs/biome` | 2.6.10 | Lint + format (CI com `biome ci`) | Não depende do TypeScript, evita o impasse do TS 7; regras de a11y, `noDangerouslySetInnerHtml`, `noRestrictedImports` |
| `supabase` (CLI) | 3.6.0 | `supabase start`, migrations | Instalar como devDependency fixa; binário vem por pacote opcional `@supabase/cli-<plataforma>` |

### Supporting
| Library | Versão | Purpose | When to Use |
|---------|--------|---------|-------------|
| `@astrojs/sitemap` | 3.7.7 | `sitemap.xml` (SITE-04) | Só com `site` definido (URL pública do ambiente) |
| `jsdom` | 31.2.0 | Ambiente de teste do `apps/web` | Projeto Vitest do front |
| `@testing-library/react` | 16.3.3 | Testes de componentes por papel/label | Front |
| `@testing-library/user-event`, `@testing-library/dom` | última estável (não consultada) [ASSUMED] | Interação nos testes | Front |
| `@types/react`, `@types/react-dom` | ^19 (não consultada) [ASSUMED] | Tipos | Front |
| `@lhci/cli` | 0.17.0 | Lighthouse CI com asserts de nota ≥ 0,9 | Job do site (SITE-04) |
| `@cloudflare/vitest-plugin` | 1.11.3 (opcional) | Teste do Durable Object no runtime real | Só se o planner quiser cobrir o DO além da lógica pura |
| `@supabase/supabase-js`, `@supabase/ssr` | 2.120.0, 0.12.7 | **NÃO instalar** no front. Opcional só como referência de comportamento | Proibido no navegador (skills); não usar no Worker (decisão abaixo) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `AuthGateway` sobre REST do GoTrue | `@supabase/ssr` com cookies | Mais rápido de começar, mas junta access e refresh no mesmo cookie sem `Path` próprio, `httpOnly: false` por padrão, e muda o formato do cookie a cada versão. Não atende a skill §2.2.6 |
| `AuthGateway` próprio | `@supabase/supabase-js` com `storage` em memória por requisição | Funciona, mas traz o cliente inteiro (Realtime, Storage, PostgREST) para o bundle do Worker e o `flowId` novo no auth-js 2.120 complica a captura do verifier |
| Durable Object (limite 5/h) | Tabela no Postgres com função `SECURITY DEFINER` | Mais uma função definer fora da regra "só `is_store_member` sem revisão" e escrita no banco antes do login |
| Durable Object | KV | Não atômico e eventualmente consistente; aceitável só como camada grossa |
| Biome | ESLint 10 + `typescript-eslint` 8.75 + Prettier | Regras com tipo (`no-floating-promises`) são mais maduras, mas exigem `typescript@6` fixo e 3 ferramentas; Biome tem `noFloatingPromises` ainda em *nursery* [CITED: biomejs.dev/linter/rules/] |
| `pg` | `postgres` (postgres.js 4.3.0, ≥ 3.4.5) | Também suportado pelo Hyperdrive; tagged templates, mas Cloudflare cita `pg` como o recomendado |
| `config.toml` | `config.jsonc` (padrão do `supabase init` na CLI 3.4+) | JSONC permite comentários e tem `$schema`; TOML segue suportado (`supabase config convert --to toml`, CLI ≥ 3.3). Recomendado: **manter `config.toml`**, que é o que as skills e docs do projeto citam |
| Workers Static Assets | Cloudflare Pages + Pages Functions | Pages não é descontinuado, mas é o caminho secundário; `/api/*` na mesma origem sem domínio próprio só é natural em um Worker único |
| Astro 7 | Eleventy, Vite puro | Astro entrega HTML estático sem JS por padrão, bom para Lighthouse; o resto exigiria montar sitemap/SEO à mão |

**Installation (raiz do monorepo; versões exatas no lockfile, que é versionado):**
```bash
pnpm add -D -w typescript@6.0.3 @biomejs/biome@2.6.10 vitest@5.1.2 supabase@3.6.0
pnpm --filter @audry/api add hono zod jose pg
pnpm --filter @audry/api add -D wrangler @types/pg
pnpm --filter @audry/web add react react-dom react-router @tanstack/react-query
pnpm --filter @audry/web add -D vite @vitejs/plugin-react tailwindcss @tailwindcss/vite jsdom @testing-library/react @testing-library/user-event @testing-library/dom @types/react @types/react-dom
pnpm --filter @audry/site add astro @astrojs/sitemap @fontsource-variable/plus-jakarta-sans
pnpm --filter @audry/site add -D @lhci/cli
```
O pnpm 12 bloqueia scripts de instalação por padrão (`strictDepBuilds: true`): liberar explicitamente em `pnpm-workspace.yaml` com `allowBuilds` (por exemplo `esbuild`, `workerd`, `sharp`), conforme [CITED: pnpm.io/settings/build]. `minimumReleaseAge` já vem com 1440 minutos por padrão; manter e ligar `trustPolicy: no-downgrade` [CITED: pnpm.io/settings/dependency-resolution].

**Fixar a ferramenta:** `"packageManager": "pnpm@12.29.0"` (versão `latest` lida no registro; a máquina do dono tem 12.17.0), Node 26 (LTS "Lithium" em 2026-12) em `.nvmrc` e `engines`, igual ao da máquina (26.13.0). [VERIFIED: `nodejs.org/dist/index.json` e `node --version` desta sessão]

### Package Legitimacy Audit

Rodado `gsd-tools query package-legitimacy check --ecosystem npm` em todos os pacotes acima. O veredito **SUS** de quase todos vem **só** do sinal `too-new`, que mede a data de publicação da **versão mais recente** (dias atrás), e não a idade do pacote. Todos têm repositório oficial, 1,5 a 311 milhões de downloads/semana (exceto os `@types/*` e `@testing-library/*`, para os quais o seam não devolveu downloads), nenhum tem `postinstall`, e foram criados entre 2011 e 2023 (o `supabase` em 2020, o `@cloudflare/vitest-plugin` em 2026-08).

| Package | Registry | Age (created) | Downloads/sem | Source Repo | Verdict | Disposition |
|---------|----------|---------------|---------------|-------------|---------|-------------|
| zod | npm | 2020 | 476 M | github.com/colinhacks/zod | OK | Approved |
| pg | npm | 2011 | 114 M | github.com/brianc/node-postgres | OK | Approved |
| @types/pg | npm | n/a | 111 M | DefinitelyTyped | OK | Approved |
| react, react-dom | npm | 2011 | 290 M / 275 M | facebook/react | OK | Approved |
| tailwindcss, @tailwindcss/vite | npm | n/a | 199 M / 78 M | tailwindlabs | OK | Approved |
| typescript | npm | 2012 | 480 M | microsoft/TypeScript | OK | Approved (fixar 6.0.3) |
| hono | npm | 2021-12 | 123 M | github.com/honojs/hono | SUS (too-new) | Approved com ressalva `[WARNING: flagged as suspicious — verify before using.]` |
| jose | npm | 2014 | 262 M | github.com/panva/jose | SUS (too-new) | Idem |
| wrangler | npm | 2012 | 54 M | cloudflare/workers-sdk | SUS (too-new) | Idem |
| vitest | npm | 2021-12 | 206 M | vitest-dev/vitest | SUS (too-new) | Idem |
| vite | npm | 2020 | 312 M | vitejs/vite | SUS (too-new) | Idem |
| @vitejs/plugin-react | npm | 2021 | 155 M | vitejs/vite-plugin-react | SUS (too-new) | Idem |
| react-router | npm | 2014 | 86 M | remix-run/react-router | SUS (too-new) | Idem |
| @tanstack/react-query | npm | 2022 | 98 M | TanStack/query | SUS (too-new) | Idem |
| astro, @astrojs/sitemap | npm | 2021 / 2022 | 13.5 M / 6.9 M | withastro/astro | SUS (too-new) | Idem |
| @fontsource-variable/plus-jakarta-sans | npm | 2023-05 | 1.6 M | fontsource/font-files | SUS (too-new) | Idem |
| @biomejs/biome | npm | 2023-08 | 31.7 M | biomejs/biome | SUS (too-new) | Idem |
| supabase (CLI) | npm | 2020 | 9 M | github.com/supabase/cli | SUS (too-new) | Idem; sem `postinstall`, binário vem de `@supabase/cli-windows-x64` etc. |
| jsdom | npm | 2011 | 176 M | jsdom/jsdom | SUS (too-new) | Idem |
| @testing-library/react, /user-event | npm | 2019 | n/d | testing-library | SUS (unknown-downloads) | Idem |
| @types/react, @types/react-dom | npm | 2016 | n/d | DefinitelyTyped | SUS (unknown-downloads) | Idem |
| @lhci/cli | npm | 2019 | 3.1 M | GoogleChrome/lighthouse-ci | SUS (too-new) | Idem |
| @cloudflare/vitest-plugin | npm | 2026-08 | 3.7 M | cloudflare/workers-sdk | SUS (too-new) | Opcional; idem |
| @cloudflare/vitest-pool-workers | npm | — | 3.4 M | cloudflare/workers-sdk | SUS (deprecated) | **NÃO usar**: renomeado para `@cloudflare/vitest-plugin` |

**Packages removed due to [SLOP] verdict:** nenhum.
**Packages flagged as suspicious [SUS]:** todos os marcados acima. Em vez de um `checkpoint:human-verify` por pacote (inviável com ~20 itens oficiais), o planner deve inserir **um único checkpoint** antes do primeiro `pnpm install`: o dono confere a lista de dependências, o `pnpm-lock.yaml` gerado, o bloco `allowBuilds` e o `npm view <pkg> scripts.postinstall` (vazio em todos os conferidos). Pacotes não listados aqui e descobertos depois são `[ASSUMED]` e exigem checkpoint próprio.

*Observação:* os nomes `hono`, `jose`, `pg`, `wrangler`, `vitest`, `astro`, `supabase` foram confirmados em documentação oficial lida nesta sessão (hono.dev, supabase.com, developers.cloudflare.com, docs.astro.build, vitest.dev). `@lhci/cli`, `@testing-library/*`, `@types/*` e `@fontsource-variable/*` vieram de conhecimento prévio e do registro: tratar como `[ASSUMED]` até o checkpoint acima.

## Architecture Patterns

### Pergunta de foco → onde está a resposta

| # | Tema | Resposta curta | Seção |
|---|------|----------------|-------|
| 1 | Auth no Worker (`@supabase/ssr` vs REST) | `AuthGateway` próprio sobre REST do GoTrue; verifier do PKCE num cookie `__Host-audry-flow` (Lax) | Padrão 1 |
| 2 | Vinculação de identidades | Automática por e-mail único; spike em `audry-dev` | Padrão 2 |
| 3 | Endurecimento de sessão | 900 s, rotação e reuso 10 s, JWKS ES256 com `jose`, refresh por cookie com `Path` | Padrão 3 |
| 4 | Hyperdrive + RLS | `pg`, `--caching-disabled`, `set_config` por transação, políticas `TO audry_app` | Padrão 5 e "Banco" |
| 5 | Teste de isolamento | Vitest + `audry_app` + claims forjadas; teste de catálogo de RLS | Validation Architecture |
| 6 | Um Worker para app e API | Static Assets com `run_worker_first: ["/api/*"]`; **adendo na ADR-001: sim** | Padrão 7 |
| 7 | `apps/site` | Astro 7 estático, CSS externo, `_headers`, `@lhci/cli` | Padrão 8 |
| 8 | Monorepo | `test.projects`, Hono com `app.request()`, Biome, `tsc -b`, `wrangler types` | Estrutura e Padrão 9 |
| 9 | gitleaks | Hook próprio em `.git/hooks`; binário fixado na CI | Padrão 10 |
| 10 | Supabase CLI e painel | CLI 3.6, `--remote --yes`, lista do que fica no painel | Padrão 11 e "Setup do dono" |
| 11 | CSRF e rate limit | HMAC vinculado a `session_id` + Origin; Durable Object | Padrão 4 e 6 |
| 12 | OAuth no PWA do iPhone | LOW; spike e contingência | Padrão 12 |
| 13 | Comissões de referência | 12% (Básico) e 23% (Entrega), fontes de terceiros | Padrão 13 |
| 14 | Forma do banco | 6 tabelas, DDL e políticas | "Banco de dados da fase" |
| 15 | Validation Architecture | Mapa requisito → teste | Seção própria |

### System Architecture Diagram

```
 Navegador (Chrome/Safari/PWA instalado)
   │
   ├─ GET /, /assets/*, /entrar, /cadastro/*  ─────────►  [Worker audry-<env> · Static Assets]
   │                                                        apps/web/dist + _headers (CSP) + SPA fallback
   │
   └─ /api/v1/*  (cookies HttpOnly, mesma origem) ─────►  [Worker audry-<env> · Hono]  (run_worker_first: /api/*)
                                                            1 requestId/traceId
                                                            2 config Zod (falha fechada)
                                                            3 secureHeaders + no-store
                                                            4 Origin allowlist  → 403
                                                            5 auth: cookie at → jose/JWKS → sessão ativa → userId
                                                            6 CSRF (HMAC ligado a session_id) nas mutações
                                                            7 rotas → casos de uso → packages/db
                                                                 │            │             │
                              ┌──────────────────────────────────┘            │             └───────────┐
                              ▼                                               ▼                         ▼
                    AuthGateway (REST GoTrue)                      Durable Object AuthThrottle     Hyperdrive (sem cache)
                    /authorize /otp /token /verify /logout          (5/h e-mail, 5/h IP, tentativas)     │ papel audry_app
                              │                                                                           ▼
                    Supabase Auth ──► Google (OAuth)                                          Postgres (RLS TO audry_app)
                              │                                                               set_config('request.jwt.claims', …, true)
                    SMTP ──► e-mail do dono ──► /entrar/confirmar?token_hash=… (ou código de 6 dígitos)

 Visitante ──► [Worker audry-site-<env> · Static Assets] apps/site/dist ──"Entrar"──► https://<app>/entrar
```

### Recommended Project Structure
```
.
├── apps/
│   ├── api/                      # Worker Hono (+ Durable Object AuthThrottle)
│   │   ├── src/
│   │   │   ├── index.ts          # export default { fetch } e a classe do DO
│   │   │   ├── app.ts            # createApp(deps): monta middlewares e rotas (testável com app.request)
│   │   │   ├── shared/           # config, errors, logger, middlewares (headers, origin, csrf, auth), http
│   │   │   └── modules/
│   │   │       ├── auth/{http,application,domain,infra}     # AuthGateway REST, cookies, PKCE, JWKS
│   │   │       ├── onboarding/{http,application,domain,infra}
│   │   │       └── stores/{http,application,domain,infra}   # settings, plano, promoções, referência
│   │   ├── wrangler.jsonc        # assets, hyperdrive, DO, vars por ambiente (dev | production)
│   │   ├── worker-configuration.d.ts   # gerado por `wrangler types` e versionado
│   │   └── .dev.vars.example
│   ├── web/                      # SPA React (Vite)
│   │   ├── public/{_headers,manifest.webmanifest,icons/}
│   │   └── src/{components/ui,features/{auth,onboarding,store}/{components,containers,hooks,api},lib,styles}
│   └── site/                     # Astro estático
│       ├── public/{_headers,robots.txt}
│       └── src/{content/site.ts,pages,components,styles}
├── packages/
│   ├── auditoria/                # esqueleto com 1 teste (puro), regras vêm nas fases 3 e 5
│   ├── db/                       # interface DbClient, withUserTx, repositórios, testes de RLS
│   ├── contracts/                # (recomendado) schemas Zod 4 e DTOs compartilhados web ↔ api
│   └── brand-tokens/             # (recomendado) tokens.css do tema café, fonte única
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   ├── templates/magic_link.html
│   └── seed.sql                  # só local: senha do audry_app local
├── scripts/                      # install-git-hooks.mjs, hooks/pre-commit, csp-lint.mjs
├── .github/workflows/{ci.yml,deploy-dev.yml}
├── docs/ …                       # ADR-001 ganha adendo; docs/manual/01,02,03
├── .gitleaks.toml  .nvmrc  biome.json  tsconfig.base.json  vitest.config.ts
└── pnpm-workspace.yaml  package.json
```
Justificativa de `packages/contracts` e `packages/brand-tokens` (decisão do planner, não travada): a regra D-02 ("no mínimo um canal") precisa existir no Zod do back e no front sem duplicação, e a skill `frontend` pede "tipos de contrato da API centralizados". O arquivo `apps/web/src/styles/tokens.css`, exigido pela skill como fonte única, passa a ser **uma linha `@import`** do pacote, preservando o caminho que a skill cita. Valores dos tokens (cópia verbatim de `.claude/skills/frontend/SKILL.md` linhas 28 a 41): `--color-brand` `#7A5135`, `--color-background` `#FBF7F2`, `--color-text` `#2B1A12`, `--color-surface-soft` `#F3E9DD`, `--color-border` `#E2CFB6`, `--color-feedback-money` `#3F7D4E`, `--color-feedback-loss` `#B3261E`, `--color-feedback-warning` `#C98A2E`.

### Pattern 1: Autenticação BFF com `AuthGateway` (Q1)

**What:** Uma interface própria em `apps/api/src/modules/auth/application/auth-gateway.ts` com a implementação REST em `infra/gotrue-rest-gateway.ts`. Os endpoints abaixo foram lidos no código de `@supabase/auth-js@2.120.0` (`src/GoTrueClient.ts`) nesta sessão, e todos levam o header `apikey` com a chave publicável (`sb_publishable_…`, que **não** é JWT) [CITED: supabase.com/docs/guides/api/api-keys]:

| Operação | Requisição ao GoTrue | Observação |
|----------|----------------------|------------|
| Iniciar Google | `GET {SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=<callback>&code_challenge=<S256>&code_challenge_method=s256` | O Worker responde `302` para essa URL; `redirect_to` é montado de `APP_ORIGIN` (config), nunca do `Host` |
| Trocar o código | `POST /auth/v1/token?grant_type=pkce` `{ auth_code, code_verifier }` | Devolve `access_token`, `refresh_token`, `expires_in`, `user` |
| Enviar link/código | `POST /auth/v1/otp` `{ email, create_user: true, code_challenge, code_challenge_method }` | Resposta tratada em `waitUntil` para tempo uniforme |
| Confirmar link | `POST /auth/v1/verify` `{ token_hash, type: 'email' }` | Documentado para o fluxo PKCE com `{{ .TokenHash }}` |
| Confirmar código | `POST /auth/v1/verify` `{ email, token, type: 'email' }` | Código de 6 dígitos do `{{ .Token }}` |
| Renovar | `POST /auth/v1/token?grant_type=refresh_token` `{ refresh_token }` | Rotação e reuse detection no GoTrue |
| Sair | `POST /auth/v1/logout?scope=local` com `Authorization: Bearer <access>` | `global` é o padrão do cliente e derruba **todos** os aparelhos; usar `local` |

[VERIFIED: leitura de `GoTrueClient.ts` e `GoTrueAdminApi.ts` do pacote baixado com `npm pack`, linhas citadas por busca: `/token?grant_type=pkce`, `/otp`, `/verify`, `/token?grant_type=refresh_token`, `/logout?scope=`, `/authorize`.]

**Onde vive o `code_verifier`:** num cookie curto `__Host-audry-flow` (`HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=600`), assinado (HMAC) e apagado no callback. O verifier prende o `code` ao navegador que iniciou o fluxo (é a proteção contra *login CSRF*, equivalente ao `state` do OAuth). O `state` do provedor é gerado e validado pelo próprio GoTrue. Gerar o verifier com `crypto.getRandomValues` (≥ 43 caracteres, o auth-js usa 56) e o challenge com SHA-256 base64url.

**Por que não `@supabase/ssr`:** o código lido mostra que (a) a sessão inteira (access, refresh e `user`) vai num cookie `sb-<ref>-auth-token` em pedaços `.0`, `.1`; (b) `cookieOptions.name` vira o `storageKey`, então `__Host-audry` seria possível, mas o refresh continuaria junto do access e com o mesmo `Path=/`; (c) `httpOnly` é `false` por padrão em `src/utils/constants.ts`; (d) o cliente novo exige chamar `getClaims()`/`getSession()` cedo e criar um cliente por requisição. Tudo isso é contornável, mas a skill `seguranca` §2.2.6 pede refresh com `Path` restrito.

**When to use:** em toda a rota `/api/v1/auth/*`. O resto do código depende só da interface (injeção por construtor, `FakeAuthGateway` nos testes).

### Pattern 2: Vinculação automática de identidades (Q2)

- A documentação diz que o Supabase "automatically links identities with the same email address to a single user", procura um usuário existente com o mesmo e-mail ao entrar por OAuth e remove identidades **não confirmadas** do usuário alvo, para evitar *pre-account takeover* [CITED: supabase.com/docs/guides/auth/auth-identity-linking e /identities]. Não há configuração para ligar (o *manual linking* beta é outra coisa: `linkIdentity`).
- Em qualquer ordem o resultado esperado é **uma linha em `auth.users`** (e-mail único), logo o mesmo `profiles.id`, a mesma loja. A documentação **não** diz explicitamente que o e-mail do Google conta como verificado nem o que acontece quando o OTP chega depois do Google: [ASSUMED], por isso **spike obrigatório** (login Google, depois link mágico com o mesmo e-mail, e o inverso; comparar `sub`).
- Exigir `[auth.email] enable_confirmations = true` (a confirmação de e-mail do checklist `docs/seguranca/seguranca-supabase.md` §4). O Worker nunca chama `/signup` nem `grant_type=password`, e a chave publicável não vai ao navegador.
- **Pegadinha de produto:** Gmail ignora pontos (`jo.ao@gmail.com` = `joao@gmail.com`), mas o Supabase compara a string. Quem digitar o e-mail com pontos diferentes no link mágico cria **outra conta**. Mitigação: texto do botão "Use o mesmo e-mail da sua conta Google" no formulário e normalização apenas para minúsculas e trim (nunca reescrever o endereço).

### Pattern 3: Sessão, JWT e revogação (Q3)

- **Config (Supabase):** `jwt_expiry = 900`, `enable_refresh_token_rotation = true`, `refresh_token_reuse_interval = 10`, `[auth.email] otp_expiry = 3600` [CITED: supabase.com/docs/guides/local-development/cli/config]. A documentação de sessões diz que o intervalo de reuso padrão é de 10 s e que o reuso fora dele revoga a sessão inteira [CITED: supabase.com/docs/guides/auth/sessions]. Valores abaixo de 5 min "não devem ser usados na maioria das situações"; 900 s está dentro do recomendado de 5 min a 1 h. Time-box e inatividade de sessão são só do plano Pro.
- **JWKS:** chaves públicas em `GET {SUPABASE_URL}/auth/v1/.well-known/jwks.json`; ES256 (P-256) é o recomendado; o borda do Supabase guarda o discovery por 10 min; ao rotacionar, esperar ≥ 20 min [CITED: supabase.com/docs/guides/auth/signing-keys e /jwts]. É preciso **migrar o projeto para chaves assimétricas** no painel (Settings → JWT Keys → "Migrate JWT secret") antes do primeiro deploy.
- **Validação por requisição** com `jose`: `createRemoteJWKSet(new URL(jwksUrl), { cooldownDuration })` criado **uma vez por isolate** (escopo de módulo) e `jwtVerify(token, jwks, { algorithms: ['ES256'], issuer: `${SUPABASE_URL}/auth/v1`, audience: 'authenticated' })`. `iss` no formato `https://<ref>.supabase.co/auth/v1` e `aud` = `authenticated` [CITED: supabase.com/docs/guides/auth/jwt-fields]. Opções de `jwtVerify` e `cooldownDuration` confirmadas na documentação do `jose`; `cacheMaxAge`, `timeoutDuration` e `clockTolerance` são [ASSUMED] (não lidas nesta sessão).
- **Local (`supabase start`):** a documentação não diz se o stack local publica JWKS assimétrico [CITED: supabase.com/docs/guides/auth/jwts, "não coberto"]. **Spike no primeiro plano do auth:** subir o stack local e chamar `/auth/v1/.well-known/jwks.json`. Se vier HS256 local, o `TokenVerifier` precisa de uma implementação de teste (`LocalJwtVerifier` com segredo de dev) escolhida por `APP_ENV=local`, nunca em dev/produção.
- **Cookies (propostas):**

| Cookie | Prefixo | Path | SameSite | Max-Age | Conteúdo |
|--------|---------|------|----------|---------|----------|
| `__Host-audry-at` | `__Host-` | `/` | Strict | 900 | JWT de acesso |
| `__Secure-audry-rt` | `__Secure-` | `/api/v1/auth/refresh` | Strict | 30 dias (teto) | refresh token |
| `__Host-audry-flow` | `__Host-` | `/` | **Lax** | 600 | verifier PKCE assinado (só no login) |

Todos `HttpOnly; Secure`, sem `Domain`. Justificativas: o refresh não pode ser `__Host-` por causa do `Path` (descoberta 1); o `flow` precisa ser Lax porque o retorno do Google é navegação entre sites (descoberta 3). Hono já impõe as regras do prefixo (`prefix: 'host'` exige `secure`, `path: '/'` e sem `domain`; erro se não cumprir) [CITED: hono.dev/docs/helpers/cookie].
- **Refresh dirigido pelo cliente:** como o cookie de refresh só viaja para `/api/v1/auth/refresh`, o `api-client.ts` trata `401` com `error.code = 'SESSION_EXPIRED'` assim: uma única renovação em andamento por vez (single-flight), `POST /api/v1/auth/refresh`, repete a requisição uma vez; se a renovação falhar, limpa o cache do TanStack Query e vai para `/entrar`. O Worker, na renovação, grava os dois cookies novos; em `refresh_token_already_used` ou `session_not_found`, apaga os cookies e registra o evento de segurança `refresh_token_reuse`.
- **Logout:** `POST /api/v1/auth/logout` chama `/logout?scope=local` com o access token e apaga os dois cookies (inclusive o do refresh, repetindo o `Path`). Se o access já expirou, o `401` dispara a renovação do cliente e o logout é repetido (mesmo caminho do refresh dirigido). Resposta sempre limpa os cookies.
- **Revogação do access token (skill §2.2.5):** o JWT continua válido por até 15 min após o logout se o Worker só verificar a assinatura. Recomendação: no início da transação da requisição, `SELECT private.is_session_active($1)` com o `session_id` do JWT (função `SECURITY DEFINER` com `search_path = ''` que lê `auth.sessions`). Isso fecha a janela também para a revogação por reuso. **É uma segunda função `SECURITY DEFINER`** (a skill só aceita `is_store_member` sem revisão extra) e depende de colunas internas de `auth.sessions` [ASSUMED]. Decisão do dono na Open Question 4; a alternativa documentada é aceitar a janela de 15 min e registrar o risco residual.

### Pattern 4: CSRF e Origin (Q11)

- `hono/csrf` **não basta**: cobre só tipos de conteúdo de formulário e não verifica token [CITED: hono.dev/docs/middleware/builtin/csrf].
- **Rotas com sessão:** middleware próprio em toda requisição fora de `GET/HEAD/OPTIONS`: (1) `Origin` presente e igual a um item da allowlist (`ALLOWED_ORIGINS`, comparação exata; ausente = recusa, *fail closed*); (2) `Content-Type: application/json` exato; (3) header `X-CSRF-Token` válido, onde o token é `base64url(HMAC-SHA256(CSRF_SIGNING_KEY, "csrf:v1:" + session_id))`, entregue no corpo de `GET /api/v1/me` e guardado só em memória pelo `api-client`. Verificar com `crypto.subtle.verify` (tempo constante, sem comparação manual). Vincular ao `session_id` do JWT cumpre "token vinculado à sessão" (skill §2.3.4) sem cookie legível por JS.
- **Rotas antes do login** (`magic-link`, `magic-link/confirm`, `otp/verify`, `refresh`): Origin + JSON + header fixo `X-Audry-Client: web` (força preflight cross-origin, e não há CORS) mais o limitador. `GET /auth/google/start` e `GET /auth/callback` não mudam estado do usuário.
- Hono v5: cookies assinados incluem o nome do cookie na assinatura; se usar `setSignedCookie` para o cookie `flow`, nada emitido em v4 vale [CITED: newreleases.io/project/npm/hono/release/5.0.0 via WebSearch].

### Pattern 5: Postgres via Hyperdrive com RLS (Q4)

- **Driver:** `pg` com um `Client` **por requisição**, `connect()`, uma transação por caso de uso e `ctx.waitUntil(client.end())`. A conexão só vai ao pool do Hyperdrive no fim da transação; `SET` dentro de `BEGIN/COMMIT` vale só para a transação [CITED: developers.cloudflare.com/hyperdrive/concepts/how-hyperdrive-works/]. `postgres` (postgres.js ≥ 3.4.5) também é suportado, mas **nunca** `prepare: false` com ele.
- **Hyperdrive sem cache:** `wrangler hyperdrive create audry-dev --connection-string="<…>" --caching-disabled`. O padrão é `max_age` 60 s e a chave é o texto da consulta [CITED: developers.cloudflare.com/hyperdrive/concepts/query-caching/]; como o `user` da RLS não faz parte do texto, o mesmo `SELECT` de dois usuários poderia ser servido do cache. A documentação não afirma que haja esse vazamento (nem o contrário); desligar elimina a dúvida. Registrar como regra no `.ai/memory`.
- **Conexão com o Supabase:** a Cloudflare manda usar a **conexão direta** (não a do pooler) e criar um papel dedicado com privilégio mínimo [CITED: developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/]. Um relato de comunidade fala em erro 2015 com a string direta; a documentação não trata de IPv6. Fallback documentado no plano: string do Supavisor em modo sessão (usuário `audry_app.<project-ref>`) [ASSUMED].
- **Local:** `localConnectionString` no binding do `wrangler.jsonc` ou a variável `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` (a variável tem precedência); no local a conexão é direta e não há pool nem cache [CITED: developers.cloudflare.com/hyperdrive/configuration/local-development/]. Apontar para `postgresql://audry_app:<senha local do seed>@127.0.0.1:54322/postgres`.
- **Papel e políticas (decisão):** políticas **`TO audry_app`**, sem `SET ROLE authenticated`. Assim `audry_app` não precisa ser membro de `authenticated`, e, mesmo que a Data API fosse ligada por engano, nenhum JWT de `authenticated` enxergaria uma linha (não há política para esse papel). `auth.uid()` lê as claims da sessão; definir **as duas** GUCs na transação (`request.jwt.claims` JSON e `request.jwt.claim.sub`) por causa da mudança de nome entre versões do Postgres/Supabase [CITED: discussão supabase/discussions/19695 via WebSearch]. Requer `GRANT USAGE ON SCHEMA auth` e `EXECUTE ON FUNCTION auth.uid()` para `audry_app` [ASSUMED] (o teste de isolamento falha alto se faltar).
- `private.is_store_member(p_store_id uuid)`: `SECURITY DEFINER`, `STABLE`, `SET search_path = ''`, tabela e função qualificadas, `REVOKE ALL … FROM PUBLIC` e `GRANT EXECUTE … TO audry_app`, política chamando `(SELECT private.is_store_member(store_id))` [padrão do guia de RLS do Supabase: supabase.com/docs/guides/database/postgres/row-level-security]. **Sem `FORCE ROW LEVEL SECURITY`** nas tabelas, senão a função definer é barrada pela própria RLS.
- Timeouts do papel: `ALTER ROLE audry_app SET statement_timeout = '10s'` e `idle_in_transaction_session_timeout` na migration.

### Pattern 6: Limite de envio do link mágico (Q11)

- O binding de Rate Limiting só aceita `period` de `10` ou `60` s, conta por localização e é eventualmente consistente [CITED: developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/]. Não cobre "5 por hora".
- **Durable Object `AuthThrottle`** (SQLite, permitido no plano grátis: 100 mil requisições/dia, 5 GB) [CITED: developers.cloudflare.com/durable-objects/platform/pricing/]. Interface do projeto: `RateLimitStore.hit(key, limit, windowSeconds): Promise<{ allowed: boolean; retryAfterSeconds: number }>`; implementação `DurableObjectRateLimitStore` e fake `InMemoryRateLimitStore` nos testes. Chaves: `ml:email:<HMAC-SHA256(RATE_LIMIT_PEPPER, e-mail normalizado)>`, `ml:ip:<CF-Connecting-IP>`, `otp:email:<hash>` (tentativas de código: 5 por 10 min), `refresh:ip:<ip>`. Guardar **hash** do e-mail, nunca o e-mail (LGPD).
- A resposta ao pedido de link é sempre `202` com a mesma mensagem ("Se o e-mail existir, enviamos o link") e o envio ao GoTrue roda em `ctx.waitUntil` (tempo uniforme, sem enumeração). Estouro de limite responde `429` + `Retry-After`; como o contador é por texto digitado e não por existência da conta, não revela cadastro.
- Camada opcional de rajada: o binding de rate limit por IP (10 s) na frente do DO.

### Pattern 7: Um Worker para app e API (Q6)

```jsonc
// apps/api/wrangler.jsonc  (trecho; compatibility_date = data do deploy)
{
  "name": "audry-dev",
  "main": "src/index.ts",
  "compatibility_date": "2026-12-11",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": "../web/dist",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/api/*"]
  },
  "hyperdrive": [{ "binding": "HYPERDRIVE", "id": "<id do audry-dev>" }],
  "durable_objects": { "bindings": [{ "name": "AUTH_THROTTLE", "class_name": "AuthThrottle" }] },
  "migrations": [{ "tag": "v1", "new_sqlite_classes": ["AuthThrottle"] }]
}
```
[CITED: developers.cloudflare.com/workers/static-assets/binding/ (run_worker_first com `!`, `not_found_handling`, `ASSETS`); Hyperdrive e `nodejs_compat`: developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/; DO: developers.cloudflare.com/durable-objects.] Observação: a doc do Hyperdrive diz que datas de compatibilidade a partir de 2026-08-04 ligam `nodejs_compat` por padrão; manter a flag explícita não prejudica.

- **Headers:** `run_worker_first: ["/api/*"]` faz os assets serem servidos direto pela camada de assets, onde o arquivo `_headers` (limite de 100 regras e 2000 caracteres por linha) se aplica; as respostas do Worker **não** recebem `_headers` [CITED: developers.cloudflare.com/workers/static-assets/headers/]. Portanto: `/api/*` → middleware Hono; app → `apps/web/public/_headers`. Se a CSP no fallback do SPA (`/cadastro/1` devolve `index.html`) não vier do `_headers`, é [ASSUMED] (A3) e há plano B: `run_worker_first: true` e o Hono delegando a `env.ASSETS.fetch(request)` com `secureHeaders`.
- **Smoke:** o deploy de dev roda `curl -sI` em `/`, `/cadastro/1`, `/assets/<arquivo>.js`, `/api/v1/health` e confere CSP/HSTS/`no-store`.
- **ADR-001 precisa de adendo:** a tabela da ADR e o CLAUDE.md dizem "Cloudflare Pages". A mudança para Workers Static Assets é uma decisão de infraestrutura que o dono deve registrar. Adendo sugerido: o front passa a ser servido pelo mesmo Worker da API (Workers Static Assets), sem custo extra de requisições de assets, mesmo domínio e sem CORS; Pages fica fora; a `REQUIREMENTS.md` FUND-05 ("o app no Pages") ganha a redação "o app servido pelo Worker". [CITED: developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/ (Cloudflare recomenda Workers em projetos novos)]

`_headers` do app (`apps/web/public/_headers`), com a CSP da skill `seguranca` §0 (verbatim do arquivo, linhas 31 a 37: `default-src 'self'`, `connect-src 'self'`, ``img-src 'self' data: https://lh3.googleusercontent.com``, `font-src 'self'`, `frame-ancestors 'none'`, sem `unsafe-inline` nem `unsafe-eval`) mais as diretivas da §3.3 (`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`):
```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://lh3.googleusercontent.com; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
/assets/*
  Cache-Control: public, max-age=31536000, immutable
```
Atenção: repetir um header em duas regras **concatena** os valores com vírgula; por isso `Cache-Control` só aparece na regra de `/assets/*`. O React define estilos por `element.style.x = …` (CSSOM), que a CSP **não** bloqueia; só `style="…"` no HTML e `setAttribute('style')`/`cssText` são bloqueados [CITED: developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src]. Logo, "valor dinâmico via custom property" da skill funciona com `style.setProperty`. A CSP vale no build/preview, não no `vite dev`.

### Pattern 8: Landing estática `apps/site` (Q7)

- **Astro 7.5.0**, `output: 'static'` (padrão), `build.inlineStylesheets: 'never'` (padrão é `'auto'`, que inlina CSS < 4 kB), `vite.build.assetsInlineLimit: 0` (impede inlinar assets e, [ASSUMED], pequenos scripts), nada de `<style>`, `style=""`, `define:vars`, `<script is:inline>` ou handlers inline. `security.csp` do Astro 6+ (hash na `<meta>`) existe, mas **não** é a escolha: CSP por header em `public/_headers` com `script-src 'self'; style-src 'self'`, que também permite `frame-ancestors` (que `<meta>` não suporta) [CITED: docs.astro.build/en/reference/configuration-reference/].
- **Teste que protege a CSP:** `scripts/csp-lint.mjs` varre `dist/**/*.html` e falha se achar `<script>` sem `src`, `<style>`, atributo `style=`, `on*=` ou `javascript:`; roda em `pnpm --filter @audry/site test` após o build (Vitest que chama o build ou etapa da CI).
- **Fonte:** `import '@fontsource-variable/plus-jakarta-sans/wght.css'` (família `'Plus Jakarta Sans Variable'`, 200 a 800, `font-display: swap`, um `@font-face` por subconjunto com `unicode-range`, então só o `latin` é baixado para pt-BR). Fazer `<link rel="preload" as="font" type="font/woff2" crossorigin>` só do arquivo `…latin-wght-normal.woff2`. [VERIFIED: leitura de `wght.css` e `files/` do pacote 5.3.1 desta sessão] Pesos de uso: 400, 500, 600 e 700 (skill `frontend` §2.6).
- **Animações:** CSS em arquivo. Padrão de **melhoria progressiva**: o estado padrão (sem regra de movimento) já é o **final** da animação; as `@keyframes` e `animation` ficam dentro de `@media (prefers-reduced-motion: no-preference)`. Quem pede menos movimento vê o valor "R$ 1.558" e o saldo já prontos. Contador subindo: rolo de dígitos com `translateY` (funciona em todos os navegadores); `@property` com `counter()` é opção só para navegadores novos. Gatilho por rolagem: um `reveal.js` externo com `IntersectionObserver` que adiciona uma classe; sem JS o conteúdo aparece pronto. Dados fictícios da "Hamburgueria do Bairro".
- **Tokens compartilhados:** `packages/brand-tokens/tokens.css` (`:root` com as variáveis da tabela da skill) importado por `apps/web` e `apps/site`. Sem Tailwind no site é aceitável; se usar Tailwind, `@tailwindcss/vite` (peer `vite ^8`) funciona com Astro 7.
- **SEO e dev:** `<title>`, `description`, Open Graph (com imagem PNG estática 1200×630), `@astrojs/sitemap` (exige `site`) e `robots.txt`. **No ambiente dev em `*.workers.dev` publicar `X-Robots-Tag: noindex` e `Disallow: /`** (gerar o `_headers` e o `robots.txt` por ambiente, a partir de `PUBLIC_SITE_ENV`).
- **Botão "Entrar" sem domínio próprio:** link absoluto para `${PUBLIC_APP_URL}/entrar`, lido em tempo de build de `import.meta.env.PUBLIC_APP_URL` e documentado em `content/site.ts`. No dev: o site em `audry-site-dev.<conta>.workers.dev` e o app em `audry-dev.<conta>.workers.dev`. É navegação normal (link `<a>`), sem CORS e sem cookie compartilhado.
- **Lighthouse ≥ 90:** HTML estático, zero JS de terceiros, SVG para ilustrações, uma fonte com `preload` e fallback com `size-adjust` para evitar CLS, contraste AA (os tokens da identidade visual já seguem), `lang="pt-BR"`, um `h1`, `alt` nas imagens, áreas de toque de 44 px. Medir com `@lhci/cli` contra `astro preview`, com `assert` de `categories:performance` e `categories:accessibility` ≥ 0,9 na CI (rodar em modo móvel e em desktop).
- **Deploy do site:** segundo Worker só de assets: `wrangler.jsonc` com `{ "name": "audry-site-dev", "assets": { "directory": "./dist" } }` e `wrangler deploy` [CITED: docs.astro.build/en/guides/deploy/cloudflare/]. Astro 7: `compressHTML` agora usa regras de espaço do JSX por padrão; conferir visualmente textos com `<strong>` e links inline.

### Pattern 9: Monorepo e ferramentas (Q8)

- `pnpm-workspace.yaml`: `packages: ['apps/*', 'packages/*']`, `allowBuilds`, `catalog:` para versões compartilhadas (React, Vitest, TypeScript) [CITED: pnpm.io/workspaces e /settings].
- **Vitest 5 raiz:**
```ts
// vitest.config.ts (raiz)
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { projects: ['apps/*', 'packages/*'] },
});
```
Cada pacote tem seu `vitest.config.ts` com `defineProject`, `name` único e `environment` (`node` no `api`, `db` e `auditoria`; `jsdom` no `web`). Mudanças do Vitest 5: `clearMocks` agora é `true` por padrão, `vi.mock` só no topo do arquivo, config não é procurada em pastas-pai (rodar sempre da raiz ou passar `--config`) [CITED: vitest.dev/guide/migration]. Projetos de glob usam o `name` do `package.json` (`@audry/api`, …). O projeto de banco (`@audry/db`) separa `unit` e `integration`; o teste de integração **falha** quando `REQUIRE_DB_TESTS=1` e o Postgres local não responde (CI), e é pulado com aviso claro quando não há banco local (conveniência do dono).
- **Testar o Worker:** Node puro, `createApp(deps).request('/api/v1/…', init, env)`, com `FakeAuthGateway`, `InMemoryRateLimitStore`, `FakeClock` e um `FakeDbClient` (nomeados, como pede o CLAUDE.md). O DO só tem a lógica pura testada; o runtime real fica para o smoke em `wrangler dev` e, opcionalmente, `@cloudflare/vitest-plugin`.
- **Lint/format:** Biome 2.6.10 (`biome ci` na CI). Regras úteis confirmadas na lista oficial: `noDangerouslySetInnerHtml` (segurança), `useExhaustiveDependencies`, a11y (`useButtonType`, `noStaticElementInteractions`, `useKeyWithClickEvents`, `noLabelWithoutControl`), `noRestrictedImports` (proibir `@supabase/*` e `pg` no `apps/web`), `noProcessEnv`; `noFloatingPromises` está em *nursery* [CITED: biomejs.dev/linter/rules/]; `noConsole` e `noExplicitAny` não apareciam na parte lida da página [ASSUMED que existem]. Cobertura de `.astro` do Biome é parcial [ASSUMED]; os arquivos `.astro` têm pouca lógica.
- **Guarda extra em Vitest (teste de repositório):** falha se `apps/web/src` ou `apps/site/src` tiver classe Tailwind com valor arbitrário (`-\[`) ou `style=`/`dangerouslySetInnerHTML`/`localStorage`/`sessionStorage` (skills `frontend` e `seguranca`).
- **Typecheck:** `tsconfig.base.json` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `moduleResolution: "bundler"`), um `tsconfig.json` por pacote com `references`, e `tsc -b` na raiz com TypeScript 6.0.3.
- **Tipos do Worker:** `wrangler types` gera `worker-configuration.d.ts` (versionar) com `Env` e tipos de runtime; no CI, `wrangler types --check`; `tsconfig` do `api` com `"types": ["./worker-configuration.d.ts", "node"]` e `@types/node` por causa do `nodejs_compat` [CITED: developers.cloudflare.com/workers/languages/typescript/]. Não instalar `@cloudflare/workers-types`.
- **Scripts da raiz:** `test`, `test:db`, `lint` (`biome ci .`), `typecheck`, `check:secrets`, `dev:api`, `dev:web`, `dev:site`, `db:start`, `db:reset`, `deploy:dev`.

### Pattern 10: gitleaks (Q9)

- **Local (Windows):** `gitleaks` 8.30.1 **já está instalado** no PATH do dono (winget). Flags `--pre-commit` e `--staged` existem em `gitleaks git` [VERIFIED: `gitleaks git --help`, 8.30.1, nesta sessão].
- **Por que não lefthook/husky:** o `core.hooksPath` global do dono é `C:/Users/Alexandrino/.config/git/hooks` (arquivo `~/.gitconfig`), e esse diretório tem hooks que **chamam o hook local de `.git/hooks/<nome>`** via `_encadear`. O `commit-msg` global ainda remove atribuições a ferramentas de IA das mensagens. Husky regravaria `core.hooksPath` no repositório e **desligaria** o hook global; o lefthook instala nos hooks do caminho configurado e poderia escrever dentro da pasta global [ASSUMED para o lefthook]. [VERIFIED: leitura de `~/.config/git/hooks/_encadear` e `commit-msg`]
- **Solução:** `scripts/hooks/pre-commit` (sh) versionado + `scripts/install-git-hooks.mjs` (roda no `prepare` do `package.json`) que copia para `$(git rev-parse --git-common-dir)/hooks/pre-commit` e marca como executável. O hook roda `gitleaks git --pre-commit --staged --redact --verbose --config .gitleaks.toml` e **falha fechado** se o binário não existir, com a instrução `winget install Gitleaks.Gitleaks`. O encadeamento do `_encadear` executa esse arquivo [ASSUMED que `test -x` no Git for Windows reconhece o script por causa do `#!`; confirmar com um commit de teste, checkpoint humano].
- **CI:** não usar `gitleaks/gitleaks-action` (v3.0.0, licença própria desde a v2; exige `GITLEAKS_LICENSE` em repositórios de **organização** e é grátis em conta pessoal) [CITED: github.com/gitleaks/gitleaks-action]. Baixar o binário oficial fixado, conferir o SHA-256 do arquivo `gitleaks_8.30.1_checksums.txt` e rodar `gitleaks git --redact -v` com `fetch-depth: 0`. Assets existentes: `gitleaks_8.30.1_linux_x64.tar.gz` e o arquivo de checksums [VERIFIED: `gh api repos/gitleaks/gitleaks/releases/tags/v8.30.1`].
- `.gitleaks.toml`: `[extend] useDefault = true` e allowlist por caminho só para a senha local fictícia do `seed.sql` e para `.dev.vars.example`. O teste do hook gera o "segredo" falso em tempo de execução (nunca no código-fonte).

### Pattern 11: Supabase CLI, CI e painel (Q10)

- **CLI 3.6.0 como devDependency** (`pnpm exec supabase …`). Mudanças da v3 que importam [CITED: supabase.com/docs/guides/local-development/cli/migrating-to-v3.md]: `db push`/`migration list`/`gen types` miram o **local**; hospedado exige `--remote` e, sem terminal, `--yes` (ou `SUPABASE_YES=1` exportado, nunca em `.env`); `[inbucket]` virou `[local_smtp]`; `config push` também aplica as variáveis `SUPABASE_*` do ambiente.
- **Formato:** `supabase init` na CLI 3.4+ cria `config.jsonc`; o arquivo `config.toml` continua válido e é ignorado se existir `config.json(c)`. Manter `config.toml` (as skills e docs citam esse nome): `supabase config convert --to toml` (CLI ≥ 3.3) logo após o `init`. [CITED: supabase.com/docs/guides/local-development/cli/config-formats.md]
- **`supabase/config.toml` (chaves e padrões lidos na referência):**
```toml
[api]
enabled = false            # Data API fora; se o `supabase start` local reclamar, plano B: schemas = [] [ASSUMED]
[auth]
site_url = "http://localhost:5173"
additional_redirect_urls = ["http://localhost:5173/api/v1/auth/callback"]
jwt_expiry = 900
enable_refresh_token_rotation = true
refresh_token_reuse_interval = 10
enable_signup = true
enable_anonymous_sign_ins = false
[auth.email]
enable_signup = true
enable_confirmations = true
otp_expiry = 3600
max_frequency = "1m"
[auth.email.template.magic_link]
subject = "Seu link de acesso à Audry"
content_path = "./supabase/templates/magic_link.html"
[auth.external.google]
enabled = false            # local: o Google real é testado no audry-dev
[auth.rate_limit]
email_sent = 100           # o padrão local é 2; sem isso a suíte e o UAT local travam
[local_smtp]               # (era [inbucket] na CLI 2; Mailpit na porta 54324)
enabled = true
```
[CITED: supabase.com/docs/guides/local-development/cli/config (chaves e defaults), exceto `[api] enabled=false` comportamento local, que é [ASSUMED].]
- **Template PT-BR** (`supabase/templates/magic_link.html`, só HTML e estilos inline, sem imagem): botão "Entrar na Audry" apontando para `{{ .SiteURL }}/entrar/confirmar?token_hash={{ .TokenHash }}&type=email` e, logo abaixo, "Ou digite o código: **{{ .Token }}**" (variáveis documentadas em supabase.com/docs/guides/auth/auth-email-passwordless). O texto avisa "O link vale por 1 hora e só funciona uma vez".
- **CI com banco descartável:** `supabase/setup-cli@v3` com `version: 3.6.0` (explícito), `supabase start -x <serviços desnecessários>` (Studio, imgproxy, etc.; lista exata a validar com `supabase start --help`) e testes contra `postgresql://postgres:postgres@127.0.0.1:54322/postgres` (porta padrão 54322) [CITED: getting-started]. Migrations aplicadas pelo `start` num banco novo; `supabase db reset` só se o teste precisar repetir. Em job com `supabase start`, `db push` sem `--remote` mira o local.
- **O que fica no painel do `audry-dev` (não vai em config):** desligar a Data API (Integrations → Data API → "Enable Data API" off [CITED: supabase.com/docs/guides/api/securing-your-api]); Google (Client ID e Secret); migrar para chaves de assinatura assimétricas; `JWT expiry` 900; rotação de refresh e intervalo de reuso 10; Site URL e lista de redirecionamento (**exata**, sem curinga); desligar login anônimo; confirmação de e-mail ligada; template do e-mail; SMTP; limites por IP; MFA nas contas. `supabase config push` consegue aplicar `[api]`, `[auth]` e templates, mas **sobrescreve** valores do painel e não tem `--dry-run`: rodar `config diff` antes, só com um bloco `[remotes.dev]` revisado, e com `--yes` [CITED: supabase.com/docs/guides/local-development/config-as-code.md]. Recomendação: no primeiro deploy, fazer pelo painel seguindo um passo a passo; adotar `config push` só depois de `config pull`.
- **Migrations em dev hospedado:** `pnpm exec supabase link --project-ref <ref>` e `pnpm exec supabase db push --remote --yes` **a partir da máquina do dono** na fase 1 (evita guardar `SUPABASE_DB_PASSWORD` no GitHub). A CI de PR só usa o banco local descartável.

### Pattern 12: OAuth e link mágico no PWA do iPhone (Q12) — risco LOW

- **Evidência:** relatos de fórum e um PR descrevem que, no PWA instalado do iPhone, navegar para fora do escopo abre uma folha do Safari (Safari View Controller), a autenticação conclui lá, e **a sessão/cookies não chegam ao PWA**; a mitigação relatada seria abrir a janela com `window.open('about:blank','_blank')` a partir do toque [CITED: github.com/warren-wyn-dev/wynteam/pull/663 e threads do Apple Developer Forums via WebSearch]. Não achei documento da Apple que fixe o comportamento atual. Tudo `[ASSUMED]` até testar. Android (WebAPK + Custom Tab, que compartilham o perfil do Chrome) tem risco menor [ASSUMED].
- **Plano recomendado:**
  1. **Spike no primeiro deploy de dev**, com aparelho real: (a) Safari normal; (b) PWA instalado, "Entrar com Google" por navegação normal (link para `/api/v1/auth/google/start`); (c) link mágico aberto do e-mail (no iPhone o link abre no Safari, **não** no PWA).
  2. **Já implementar o código de 6 dígitos** no e-mail e um campo "Digite o código" depois de "Receber link por e-mail". O código é digitado **dentro do PWA** e a sessão nasce no cookie jar do PWA: elimina o problema do link mágico. Limite de tentativas no DO. (Aumenta levemente o escopo da tela de login; Open Question 7.)
  3. **Contingência do Google, só se o spike falhar:** fluxo de "entrega" estilo *device code*: o PWA cria um `claim` (segredo guardado num cookie `HttpOnly` do PWA), o callback (no Safari) grava a sessão cifrada (AES-GCM) no DO por 60 s e o PWA reclama por polling em `POST /api/v1/auth/handoff/claim`. Esconde-se atrás da mesma interface `AuthGateway`. Estimar como plano à parte (não construir antes do spike).
  4. Alternativa barata: no iPhone, orientar "entre no Safari e depois adicione à tela inicial" (relato de fornecedor de que, a partir do iOS 16.7, o domínio já logado é copiado na instalação; [ASSUMED]).
- O callback deve tolerar requisição duplicada (relatos de dois pedidos, um do PWA e outro do navegador interno).

### Pattern 13: Valores de referência da comissão (Q13) — D-06

- **Plano Básico: 12%** (`0.1200`); **Plano Entrega: 23%** (`0.2300`); taxa de pagamento online 3,2%; mensalidades de R$ 110 e R$ 150 para quem fatura acima de R$ 1.800/mês. Fonte: artigo da Saipos "Planos iFood", atualizado em 23/06/2025 [CITED: saipos.com/integracoes/ifood/planos-ifood]; outras fontes de 2026 trazem os mesmos 12% e 23%, e uma de fevereiro de 2026 (Bling) traz 3,5% de taxa online e mensalidades diferentes [CITED: resultados de WebSearch; nenhuma fonte oficial do iFood encontrada].
- **Incerteza alta:** fontes de terceiros, o Plano Entrega não existe em todas as cidades, há relato de "27%" em comentários de donos (`docs/pesquisa/curadoria_dores.csv`). Por isso o valor é só pré-preenchimento, vem do back-end (`GET /api/v1/reference/ifood-plans`, arquivo de config em `apps/api/src/modules/stores/domain/ifood-reference-plans.ts` com `sourceNote` e `checkedOn`) e a tela diz "Confira no seu contrato". Confirmar com fonte oficial antes da produção (já está em "Deferred").

### Pattern 14: Config validada com Zod e falha fechada (FUND-04)

```ts
// apps/api/src/shared/config.ts
import { z } from 'zod';
const ConfigSchema = z.strictObject({
  APP_ENV: z.enum(['local', 'dev', 'production']),
  APP_ORIGIN: z.url(),
  ALLOWED_ORIGINS: z.string().min(1),
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  CSRF_SIGNING_KEY: z.string().min(32),
  COOKIE_SIGNING_KEY: z.string().min(32),
  RATE_LIMIT_PEPPER: z.string().min(32),
});
export type Config = z.infer<typeof ConfigSchema>;
```
`z.strictObject` recusaria as bindings extras do `env` (`HYPERDRIVE`, `ASSETS`, `AUTH_THROTTLE`); usar `z.object({...})` para o `env` e `z.strictObject` só nos corpos de requisição. O `getConfig(env)` guarda o resultado num `let` de módulo e, se falhar, o middleware de configuração responde `500 { error: { code: 'CONFIG_INVALID', traceId } }` e registra **apenas os nomes** das chaves inválidas. Toda rota, inclusive `/api/v1/health`, passa por esse middleware.

### Anti-Patterns to Avoid
- **`@supabase/ssr` ou `supabase-js` no navegador/Worker com cookies compartilhados:** junta access+refresh, `httpOnly: false` por padrão; quebra a skill §2.2.6.
- **`SameSite=Strict` no cookie do verifier PKCE:** o retorno do Google não o envia e todo login falha com "verifier ausente".
- **Refresh com prefixo `__Host-` e `Path` restrito:** o navegador rejeita o cookie.
- **`hono/csrf` como única proteção de CSRF** em API JSON.
- **Hyperdrive com cache ligado** quando a RLS depende de `set_config`.
- **`INSERT … RETURNING` em `stores` antes do vínculo** (a política de SELECT barra a linha retornada).
- **Link mágico confirmado por `GET`:** scanners de e-mail consomem o token; confirmar por botão (`POST`) ou pelo código.
- **`lefthook install`/`husky` com o `core.hooksPath` global do dono.**
- **`@cloudflare/vitest-pool-workers` com Vitest 5** e **`typescript@7` com `typescript-eslint`**.
- **Valores de comissão fixos no front** (D-06).
- **Regras de negócio no banco:** o "mínimo de um canal" (D-02) fica no Zod e no caso de uso, não em `CHECK` (a skill `database` §1.5 só admite `CHECK` de invariante intrínseca).

## Banco de dados da fase (Q14)

Convenções da skill `database` §0 aplicadas: schema em inglês, `uuid` com `gen_random_uuid()`, `store_id` em toda tabela de loja, dinheiro em `bigint` `<algo>_amount_cents`, percentual `numeric(7,4)` `<algo>_rate`, `_date` para data, `timestamptz`, nomes de constraint explícitos, FK com `ON DELETE` explícito, índice em toda FK. Os nomes das migrations seguem `AAAAMMDDHHMMSS_descricao.sql`. As migrations abaixo são **sugestões de forma**, não código final.

**Migration 1: papéis, schema `private` e padrões de privilégio**
```sql
-- audry_app: login, sem BYPASSRLS; a senha é definida fora da migration (painel em dev; seed.sql no local)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'audry_app') THEN
    CREATE ROLE audry_app LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
END $$;
ALTER ROLE audry_app SET statement_timeout = '10s';
ALTER ROLE audry_app SET idle_in_transaction_session_timeout = '15s';
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO audry_app;
GRANT USAGE ON SCHEMA public TO audry_app;
GRANT USAGE ON SCHEMA auth TO audry_app;
GRANT EXECUTE ON FUNCTION auth.uid() TO audry_app;     -- [ASSUMED]; o teste de isolamento prova
-- Defesa em profundidade: o que nascer em public não é exposto às chaves do Supabase
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated, service_role;
```
[CITED: os `ALTER DEFAULT PRIVILEGES … REVOKE` vêm de supabase.com/docs/guides/api/securing-your-api.] O `seed.sql` (só local) faz `ALTER ROLE audry_app WITH PASSWORD 'audry_local_dev'` (valor fictício e local; entra na allowlist do gitleaks). O `db push` hospedado não roda seeds por padrão.

**Migration 2: perfis, lojas, vínculos**
```sql
CREATE TABLE public.profiles (
  id          uuid         NOT NULL,
  email       varchar(320) NOT NULL,        -- cópia do e-mail verificado do JWT: audry_app não lê auth.users
  full_name   varchar(120) NULL,            -- NULL: o provedor pode não informar o nome
  created_at  timestamptz  NOT NULL DEFAULT now(),
  updated_at  timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT pk_profiles PRIMARY KEY (id),
  CONSTRAINT fk_profiles_user FOREIGN KEY (id) REFERENCES auth.users (id) ON DELETE CASCADE
);
CREATE TABLE public.stores (
  id                       uuid         NOT NULL DEFAULT gen_random_uuid(),
  name                     varchar(80)  NOT NULL,
  city                     varchar(80)  NOT NULL,
  menu_type                varchar(20)  NOT NULL,
  has_ifood_channel        boolean      NOT NULL DEFAULT false,
  has_whatsapp_channel     boolean      NOT NULL DEFAULT false,
  has_counter_channel      boolean      NOT NULL DEFAULT false,
  onboarding_completed_at  timestamptz  NULL,   -- NULL = cadastro ainda não concluído; retoma do passo certo
  created_at               timestamptz  NOT NULL DEFAULT now(),
  updated_at               timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT pk_stores PRIMARY KEY (id),
  CONSTRAINT ck_stores_menu_type CHECK (menu_type IN ('burger','acai','meal_box','pizza','snack_bar','other'))
);
CREATE TABLE public.store_members (
  id          uuid        NOT NULL DEFAULT gen_random_uuid(),
  store_id    uuid        NOT NULL,
  profile_id  uuid        NOT NULL,
  role        varchar(20) NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pk_store_members PRIMARY KEY (id),
  CONSTRAINT fk_store_members_store   FOREIGN KEY (store_id)   REFERENCES public.stores (id)   ON DELETE CASCADE,
  CONSTRAINT fk_store_members_profile FOREIGN KEY (profile_id) REFERENCES public.profiles (id) ON DELETE CASCADE,
  CONSTRAINT uq_store_members_store_id_profile_id UNIQUE (store_id, profile_id),
  CONSTRAINT ck_store_members_role CHECK (role IN ('owner','member'))
);
CREATE UNIQUE INDEX uq_store_members_store_id_owner ON public.store_members (store_id) WHERE role = 'owner';
CREATE INDEX idx_store_members_profile_id ON public.store_members (profile_id);
```
- **Canais como três booleanos** (extensível por migration quando entrarem 99Food e Keeta, `APPS-01`). O mínimo de um canal (D-02) fica no Zod/caso de uso, não em `CHECK` (nota acima).
- **`onboarding_completed_at`:** necessário para retomar o cadastro: "plano pulado" e "ainda não chegou ao passo" são indistinguíveis só pela ausência de linhas.
- **Tabela de plano com nome plural:** o CONTEXT escreve `store_ifood_plan`, a skill `database` §2.2 exige plural ("nenhuma tabela no singular"). Recomendo `store_ifood_plans` (e ajustar `docs/funcionalidades/modelo-de-dados.md`); trocar depois custa migration (Open Question 9).

**Migration 3: políticas (padrão para toda tabela de loja)**
```sql
CREATE FUNCTION private.is_store_member(p_store_id uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public.store_members AS sm
                     WHERE sm.store_id = p_store_id AND sm.profile_id = (SELECT auth.uid())) $$;
REVOKE ALL ON FUNCTION private.is_store_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_store_member(uuid) TO audry_app;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO audry_app USING (id = (SELECT auth.uid()));
CREATE POLICY profiles_insert ON public.profiles FOR INSERT TO audry_app WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO audry_app
  USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
CREATE POLICY stores_select ON public.stores FOR SELECT TO audry_app USING ((SELECT private.is_store_member(id)));
CREATE POLICY stores_insert ON public.stores FOR INSERT TO audry_app WITH CHECK ((SELECT auth.uid()) IS NOT NULL);
CREATE POLICY stores_update ON public.stores FOR UPDATE TO audry_app
  USING ((SELECT private.is_store_member(id))) WITH CHECK ((SELECT private.is_store_member(id)));

ALTER TABLE public.store_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY store_members_select ON public.store_members FOR SELECT TO audry_app USING (profile_id = (SELECT auth.uid()));
CREATE POLICY store_members_insert ON public.store_members FOR INSERT TO audry_app
  WITH CHECK (profile_id = (SELECT auth.uid()) AND role = 'owner');
```
- **Por que o vínculo "owner" só pode ser criado assim:** o índice parcial `uq_store_members_store_id_owner` impede um segundo dono; a política só aceita `role = 'owner'` para o próprio usuário. Resultado: quem conhecer o UUID de uma loja **não consegue se vincular** a ela. Convidar membros fica para uma fase futura (nova política `WITH CHECK` por dono).
- **Sem política de `DELETE`** nas tabelas desta fase (exclusão de conta é a fase 9, com papel de job).
- Grants mínimos por tabela, explícitos (`GRANT SELECT, INSERT, UPDATE ON public.stores TO audry_app`), sem `ALTER DEFAULT PRIVILEGES … TO audry_app`.
- **UUID da loja gerado no app** (`crypto.randomUUID()`) e `INSERT` sem `RETURNING`: o `RETURNING` aplica a política de SELECT, que só passa depois do vínculo (descoberta 15).

**Migration 4: plano do iFood e promoções**
```sql
CREATE TABLE public.store_ifood_plans (          -- histórico: uma linha por plano vigente desde uma data (D-09)
  id               uuid          NOT NULL DEFAULT gen_random_uuid(),
  store_id         uuid          NOT NULL,
  plan_type        varchar(20)   NOT NULL,
  commission_rate  numeric(7,4)  NOT NULL,
  valid_from_date  date          NOT NULL,
  created_at       timestamptz   NOT NULL DEFAULT now(),
  updated_at       timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT pk_store_ifood_plans PRIMARY KEY (id),
  CONSTRAINT fk_store_ifood_plans_store FOREIGN KEY (store_id) REFERENCES public.stores (id) ON DELETE CASCADE,
  CONSTRAINT uq_store_ifood_plans_store_id_valid_from_date UNIQUE (store_id, valid_from_date),
  CONSTRAINT ck_store_ifood_plans_plan_type CHECK (plan_type IN ('basic','delivery')),
  CONSTRAINT ck_store_ifood_plans_commission_rate_range CHECK (commission_rate >= 0 AND commission_rate <= 1)
);
CREATE TABLE public.store_campaigns (
  id                    uuid          NOT NULL DEFAULT gen_random_uuid(),
  store_id              uuid          NOT NULL,
  campaign_type         varchar(20)   NOT NULL,   -- coupon | item_discount | free_delivery | menu_percentage
  discount_amount_cents bigint        NULL,       -- NULL: o tipo não usa valor em reais
  discount_rate         numeric(7,4)  NULL,       -- NULL: o tipo não usa percentual
  start_date            date          NULL,       -- NULL: sem início definido
  end_date              date          NULL,       -- NULL: sem fim definido
  created_at            timestamptz   NOT NULL DEFAULT now(),
  updated_at            timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT pk_store_campaigns PRIMARY KEY (id),
  CONSTRAINT uq_store_campaigns_id_store_id UNIQUE (id, store_id),
  CONSTRAINT fk_store_campaigns_store FOREIGN KEY (store_id) REFERENCES public.stores (id) ON DELETE CASCADE,
  CONSTRAINT ck_store_campaigns_type CHECK (campaign_type IN ('coupon','item_discount','free_delivery','menu_percentage')),
  CONSTRAINT ck_store_campaigns_single_value CHECK (discount_amount_cents IS NULL OR discount_rate IS NULL),
  CONSTRAINT ck_store_campaigns_amount_non_negative CHECK (discount_amount_cents IS NULL OR discount_amount_cents >= 0),
  CONSTRAINT ck_store_campaigns_rate_range CHECK (discount_rate IS NULL OR (discount_rate >= 0 AND discount_rate <= 1)),
  CONSTRAINT ck_store_campaigns_period CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date)
);
CREATE INDEX idx_store_campaigns_store_id ON public.store_campaigns (store_id);
CREATE TABLE public.store_campaign_weekdays (    -- dias da semana em tabela filha (skill: nada de lista em coluna)
  id           uuid        NOT NULL DEFAULT gen_random_uuid(),
  store_id     uuid        NOT NULL,
  campaign_id  uuid        NOT NULL,
  weekday      smallint    NOT NULL,              -- 0 = domingo … 6 = sábado
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pk_store_campaign_weekdays PRIMARY KEY (id),
  CONSTRAINT fk_store_campaign_weekdays_campaign FOREIGN KEY (campaign_id, store_id)
    REFERENCES public.store_campaigns (id, store_id) ON DELETE CASCADE,   -- impede cruzar lojas
  CONSTRAINT uq_store_campaign_weekdays_campaign_id_weekday UNIQUE (campaign_id, weekday),
  CONSTRAINT ck_store_campaign_weekdays_weekday CHECK (weekday BETWEEN 0 AND 6)
);
CREATE INDEX idx_store_campaign_weekdays_store_id ON public.store_campaign_weekdays (store_id);
```
- Todas com `ENABLE ROW LEVEL SECURITY` e políticas `SELECT/INSERT/UPDATE` (e `DELETE` para `store_campaigns` e `store_campaign_weekdays`) `TO audry_app` com `private.is_store_member(store_id)`; `store_ifood_plans` com `SELECT/INSERT/UPDATE` (o `UPDATE` serve ao upsert do mesmo dia) e **sem** `DELETE`. Em toda política de escrita: `WITH CHECK` com `is_store_member(store_id)`, que impede trocar `store_id`.
- Valores por tipo (ex.: `free_delivery` sem valor; `menu_percentage` só `discount_rate`) são validados no Zod (`packages/contracts`) e no caso de uso, não no banco. Pelo menos um dia da semana também é regra de Zod; usar **sempre linhas explícitas** (nunca "sem linha = todos os dias").
- **`valid_from_date` da primeira linha:** o dono pode ter o plano há anos, mas o cadastro acontece hoje. Sem convenção, a regra 2 da fase 3 não acharia plano vigente para pedidos importados anteriores ao cadastro. Recomendação: `valid_from_date = data do cadastro` e a fase 3 trata "pedido anterior ao primeiro registro" usando o primeiro registro (regra na aplicação, sem sentinela no banco). Registrar na Open Question 5.
- **Hard delete de promoção:** aceitável nesta fase; risco de apagar uma promoção já vencida que cobria pedidos antigos (fase 3). A UI pode oferecer "Encerrar" (preenche `end_date`) como ação principal e "Remover" como secundária (Open Question 8).
- **Perfil:** `email` e `full_name` vêm **do JWT verificado**, nunca do corpo (campos do servidor). A foto não é guardada: `GET /api/v1/me` devolve `avatarUrl` apenas se o host for `lh3.googleusercontent.com` (alinhado ao `img-src` da CSP).

**Rotas sugeridas** (nomes exatos são do planner; todas em `/api/v1`, anti-IDOR e CSRF):

| Método e rota | Auth | Observação |
|---------------|------|------------|
| `GET /health` | pública | sem detalhe de infra; passa pela config |
| `GET /auth/google/start` | pública | 302; `next` só caminho interno (valida `/x`, rejeita `//`, `/\`, esquema) |
| `GET /auth/callback` | pública | troca o `code`, grava cookies, 302 para `/` ou `/cadastro/1`; erros viram `/entrar?erro=<código>` |
| `POST /auth/magic-link` | pública + limite | sempre `202` genérico |
| `POST /auth/magic-link/confirm` | pública | `{ tokenHash }` |
| `POST /auth/otp/verify` | pública + limite | `{ email, code }` |
| `POST /auth/refresh`, `POST /auth/logout` | cookie de refresh / sessão | descritas no Padrão 3 |
| `GET /me` | sessão | usuário, loja resumida, estado do cadastro, `csrfToken` |
| `POST /onboarding` | sessão + CSRF | cria perfil + loja + vínculo em **uma** transação |
| `GET /stores/:storeId`, `PATCH /stores/:storeId/settings` | sessão (+ CSRF) | `404` se não for membro (checado na consulta e pela RLS) |
| `PUT /stores/:storeId/ifood-plan` | sessão + CSRF | cria linha nova (ou upsert do mesmo dia) |
| `POST/PATCH/DELETE /stores/:storeId/campaigns[/:campaignId]` | sessão + CSRF | valida a cadeia loja → promoção |
| `POST /stores/:storeId/onboarding/complete` | sessão + CSRF | marca `onboarding_completed_at` (intenção, não resultado) |
| `GET /reference/ifood-plans` | sessão | valores de referência do back-end (D-06) |

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Verificação de JWT e JWKS | Parser de JWT, cache de chaves | `jose` (`createRemoteJWKSet`, `jwtVerify`) | Algoritmo fixado, `iss`/`aud`/`exp`, `kid`, cooldown de busca |
| Criptografia do token CSRF / assinatura de cookie | HMAC e comparação manual | WebCrypto `crypto.subtle` (`sign`/`verify`) e `hono/cookie` | `verify` é de tempo constante; Hono já impõe as regras de `__Host-` |
| PKCE | Gerador próprio fora do padrão | `crypto.getRandomValues` + SHA-256 base64url (≈ 10 linhas, formato igual ao do auth-js) | S256 é trivial; o difícil (troca do código) é do GoTrue |
| Fluxo OAuth, link mágico, rotação e reuso de refresh | Servidor de tokens próprio | Supabase Auth (GoTrue) | Rotação, reuse detection e revogação de família já existem |
| Envio e entrega de e-mail de login | SMTP/envio no Worker | SMTP do Supabase (dev) e SMTP próprio configurado no Supabase (produção) | Entregabilidade, SPF/DKIM |
| Limite de taxa de contagem alta | Contador em KV | Durable Object SQLite atrás de `RateLimitStore` | KV não é atômico; o binding só tem 10/60 s |
| Cabeçalhos de segurança | Lista manual de headers | `hono/secure-headers` com opções + `_headers` | Remove `X-Powered-By`; defaults razoáveis (COOP/CORP/nosniff) |
| Validação de entrada | `if` manuais | `z.strictObject` em `packages/contracts` | Allowlist de campos (anti mass assignment) |
| Detecção de segredos | Regex própria | gitleaks 8.30.1 | Regras mantidas, allowlist, `--staged` |
| Migrations e banco local | Scripts SQL soltos | Supabase CLI (`supabase/migrations`) | Mesma ferramenta local, CI e dev |
| Lint, format, a11y estática | Script próprio | Biome (`biome ci`) | Uma ferramenta, rápida, sem depender do TypeScript |
| Sitemap, SEO, fingerprint de assets | Geradores manuais | `@astrojs/sitemap`, build do Astro | Padrão do framework |
| Contador animado do site | Biblioteca de animação JS | CSS (`@keyframes` dentro de `prefers-reduced-motion: no-preference`) | CSP sem `unsafe-inline`, sem JS de terceiros |
| Tipos do Worker (`Env`, runtime) | Interface escrita à mão | `wrangler types` | Evita divergência da configuração |

**Key insight:** o difícil nesta fase não é nenhuma biblioteca isolada, e sim a **costura**: cookies com prefixos e `Path` diferentes, PKCE com `SameSite`, RLS com `set_config` por transação e um teste que prove que a costura não vaza. Reaproveitar GoTrue, `jose`, WebCrypto e o Postgres, e escrever só a cola testável.

## Runtime State Inventory

Não se aplica: fase greenfield, sem renomeação, refatoração nem migração (o repositório só tem `docs/`, `.gitignore` e `.planning/`). Nada a inventariar.

## Common Pitfalls

### Pitfall 1: Retorno do Google sem o verifier do PKCE
**What goes wrong:** o callback responde "verifier ausente" e ninguém consegue entrar.
**Why it happens:** o cookie do `code_verifier` foi gravado com `SameSite=Strict`, e o retorno de `supabase.co` para `/api/v1/auth/callback` é navegação iniciada em outro site.
**How to avoid:** cookie `__Host-audry-flow` com `SameSite=Lax`, `Max-Age` 600, apagado no callback; comentar a justificativa no código (skill §2.3.2). O cookie de sessão definido na **resposta** do callback pode ser Strict.
**Warning signs:** erro só em produção/dev e não em teste unitário (o fake não simula navegação entre sites); por isso o spike com navegador real é parte do aceite.

### Pitfall 2: Cookie de refresh rejeitado pelo navegador
**What goes wrong:** o login "funciona" e a sessão cai em 15 min.
**Why it happens:** `__Host-` com `Path=/api/v1/auth/refresh` é inválido; o navegador descarta o cookie sem aviso.
**How to avoid:** prefixo `__Secure-` para o refresh (descoberta 1); teste automatizado do `Set-Cookie` de cada cookie (nome, prefixo, `Path`, flags). Hono lança erro se `prefix: 'host'` vier com `path` diferente de `/`.
**Warning signs:** `401` após exatamente 15 min e nenhuma chamada a `/refresh` no log.

### Pitfall 3: Hyperdrive devolvendo dado de outra sessão
**What goes wrong:** `SELECT` idêntico de dois usuários retorna a mesma resposta em cache.
**Why it happens:** cache de 60 s com chave no texto da consulta; a RLS depende de `set_config`, que não está no texto.
**How to avoid:** criar o Hyperdrive com `--caching-disabled`; teste no `deploy-dev` consultando a configuração (`wrangler hyperdrive get <id>`) e falhando se o cache estiver ligado.
**Warning signs:** tela "Minha loja" mostrando dado velho logo após salvar.

### Pitfall 4: `INSERT … RETURNING` da loja falha na RLS
**What goes wrong:** `new row violates row-level security policy` no onboarding, embora o `WITH CHECK` do insert passe.
**Why it happens:** o `RETURNING` exige que a linha passe também na política de SELECT, que depende do vínculo ainda inexistente. [ASSUMED]
**How to avoid:** UUID gerado no app, `INSERT` sem `RETURNING`, depois o vínculo, depois a leitura.
**Warning signs:** o teste de onboarding falha só com `audry_app`, passa como `postgres`.

### Pitfall 5: Link mágico "queimado" pelo leitor de e-mail
**What goes wrong:** o dono clica e vê "link expirado" no primeiro uso.
**Why it happens:** gateways de segurança de e-mail abrem o link por `GET` e consomem o token de uso único. (Risco conhecido; a documentação do Supabase lida não o cita.)
**How to avoid:** a URL do e-mail abre uma tela do app que mostra o botão "Entrar"; só o `POST` consome o token. Mais o código de 6 dígitos como alternativa.
**Warning signs:** relatos de "link inválido" só com e-mails corporativos.

### Pitfall 6: SMTP embutido trava o teste de aceite
**What goes wrong:** o terceiro e-mail da hora volta `429`, e um endereço fora do time do Supabase nunca recebe.
**Why it happens:** o provedor embutido limita a 2 e-mails/h por projeto e só entrega a membros do time [CITED: supabase.com/docs/guides/auth/rate-limits e changelog 29370]; os números variam entre fontes.
**How to avoid:** decidir em Open Question 3; no local, `email_sent = 100` e Mailpit. O limite de 5/h do Worker não depende disso.
**Warning signs:** `over_email_send_rate_limit` ou "Email address not authorized" no corpo do GoTrue (logar só o `code`).

### Pitfall 7: Hook de pré-commit que não roda (ou que quebra os outros repositórios)
**What goes wrong:** segredo entra no commit sem alerta; ou o hook global do dono é sobrescrito.
**Why it happens:** `core.hooksPath` global ignora `.git/hooks` salvo pelo `_encadear`; husky/lefthook mexem em `hooksPath`.
**How to avoid:** instalar apenas `.git/hooks/pre-commit` por script; testar com um commit de segredo falso; nunca rodar `git config core.hooksPath` no repositório.
**Warning signs:** `git commit` não imprime nada do gitleaks.

### Pitfall 8: Atualização "silenciosa" de ferramentas
**What goes wrong:** `pnpm add typescript` instala 7.0.2 e quebra `astro check` e o lint; `npx supabase init` gera `config.jsonc` e a CI procura `config.toml`; `supabase db push` mira o banco local achando que é o hospedado (ou o contrário).
**How to avoid:** versões fixas no `package.json` e no lockfile; `--remote --yes` explícitos; `supabase config convert --to toml`; renomear `[inbucket]` para `[local_smtp]`.

### Pitfall 9: CSP quebra a landing sem ninguém ver
**What goes wrong:** estilos ou animações somem em produção porque algum `<style>`/`style=` apareceu.
**How to avoid:** `inlineStylesheets: 'never'`, `assetsInlineLimit: 0` e o `csp-lint` no `dist`; abrir a página com a CSP aplicada (`astro preview` com `_headers` não vale; testar o deploy de dev).

### Pitfall 10: Limites por IP do Supabase compartilhados pelo Worker
**What goes wrong:** em escala, usuários distintos recebem `429` do GoTrue ao mesmo tempo.
**Why it happens:** `/token` (150 por 5 min), `/verify` e `/otp` (30 por 5 min) contam o IP de saída do Worker. [CITED: supabase.com/docs/guides/auth/rate-limits] Encaminhar o IP exige chave `sb_secret_`, proibida pela skill (`service_role` fora da aplicação).
**How to avoid:** subir esses limites no painel antes de abrir ao público; manter o limitador por IP do próprio Worker. Registrar como risco aceito até o lançamento.

### Pitfall 11: PWA do iPhone entra no Safari e não no app
Ver Padrão 12. Não declarar CONTA-01 pronto sem o teste em aparelho.

### Pitfall 12: Variáveis `VITE_*` e segredos
Nada de segredo em `VITE_*`/`PUBLIC_*`. O front não precisa de nenhuma variável do Supabase.

## Code Examples

Os exemplos abaixo são esqueletos (≤ 20 linhas por função, como pede o CLAUDE.md). Nomes de cookie e de função são **propostas** deste documento, não valores já existentes no repositório.

### Cookies de sessão (Hono 5)
```ts
// Source: https://hono.dev/docs/helpers/cookie  (opções prefix, httpOnly, sameSite, path, maxAge)
import { setCookie, deleteCookie } from 'hono/cookie';
import type { Context } from 'hono';

const ACCESS_MAX_AGE_SECONDS = 900;
const REFRESH_PATH = '/api/v1/auth/refresh';

export function writeSessionCookies(c: Context, accessToken: string, refreshToken: string): void {
  setCookie(c, 'audry-at', accessToken, {
    prefix: 'host', secure: true, httpOnly: true, sameSite: 'Strict', path: '/', maxAge: ACCESS_MAX_AGE_SECONDS,
  });
  // __Host- exige Path=/; o refresh tem Path restrito, então usa __Secure- (skill seguranca §2.2.6)
  setCookie(c, 'audry-rt', refreshToken, {
    prefix: 'secure', secure: true, httpOnly: true, sameSite: 'Strict', path: REFRESH_PATH, maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSessionCookies(c: Context): void {
  deleteCookie(c, 'audry-at', { prefix: 'host', secure: true, path: '/' });
  deleteCookie(c, 'audry-rt', { prefix: 'secure', secure: true, path: REFRESH_PATH });
}
```

### Verificação do access token
```ts
// Source: https://supabase.com/docs/guides/auth/jwts (JWKS + jose) e jose (issuer, audience, algorithms)
import { createRemoteJWKSet, jwtVerify } from 'jose';

export function createTokenVerifier(supabaseUrl: string): TokenVerifier {
  const jwks = createRemoteJWKSet(new URL(`${supabaseUrl}/auth/v1/.well-known/jwks.json`), { cooldownDuration: 30_000 });
  return {
    async verify(token: string): Promise<VerifiedClaims> {
      const { payload } = await jwtVerify(token, jwks, {
        algorithms: ['ES256'],
        issuer: `${supabaseUrl}/auth/v1`,
        audience: 'authenticated',
      });
      return toVerifiedClaims(payload); // exige sub (UUID) e session_id; senão lança
    },
  };
}
```

### PKCE e URL de início do Google
```ts
// Formato igual ao do auth-js 2.120 (challenge S256 em base64url); fonte: leitura de lib/helpers.ts
export async function createPkcePair(): Promise<{ verifier: string; challenge: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(48));
  const verifier = toBase64Url(bytes);                       // 64 caracteres, dentro de 43..128
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: toBase64Url(new Uint8Array(digest)) };
}

export function buildAuthorizeUrl(cfg: AuthUrlConfig, challenge: string): string {
  const url = new URL(`${cfg.supabaseUrl}/auth/v1/authorize`);
  url.searchParams.set('provider', 'google');
  url.searchParams.set('redirect_to', `${cfg.appOrigin}/api/v1/auth/callback`);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 's256');
  return url.toString();
}
```

### Transação com a identidade do usuário (RLS)
```ts
// packages/db/src/with-user-tx.ts  (interface DbClient é do projeto; a implementação usa `pg`)
export async function withUserTx<T>(db: DbClient, userId: string, work: (tx: DbClient) => Promise<T>): Promise<T> {
  await db.query('BEGIN');
  try {
    await db.query(
      "SELECT set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)",
      [JSON.stringify({ sub: userId, role: 'authenticated' }), userId],
    );
    const result = await work(db);
    await db.query('COMMIT');
    return result;
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}
```

### Hyperdrive no Worker (`pg`)
```ts
// Source: https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/
import { Client } from 'pg';

export async function openDb(env: { HYPERDRIVE: Hyperdrive }, ctx: ExecutionContext): Promise<DbClient> {
  const client = new Client({ connectionString: env.HYPERDRIVE.connectionString });
  await client.connect();
  ctx.waitUntil(closeLater(client)); // fecha ao fim da requisição; a conexão volta ao pool do Hyperdrive
  return { query: (text, values) => client.query(text, values) };
}
```

### Teste de isolamento (esqueleto)
```ts
// packages/db/test/isolation.integration.test.ts  (roda como audry_app, claims forjadas, sempre com ROLLBACK)
it('usuário da loja A não lê, altera nem apaga a loja B', async () => {
  const { userA, storeB } = await seedTwoStores(adminClient);   // seed como postgres
  await asUser(appPool, userA.id, async (tx) => {
    expect((await tx.query('SELECT id FROM public.stores WHERE id = $1', [storeB.id])).rowCount).toBe(0);
    expect((await tx.query("UPDATE public.stores SET name = 'x' WHERE id = $1", [storeB.id])).rowCount).toBe(0);
    expect((await tx.query('DELETE FROM public.stores WHERE id = $1', [storeB.id])).rowCount).toBe(0);
  });
});
```

### Workflow de CI (esqueleto; fixar actions por SHA, com a tag em comentário)
```yaml
# .github/workflows/ci.yml  (versões lidas via gh api em 2026-12-11)
on: { push: { branches: [development, main] }, pull_request: { branches: [development, main] } }
jobs:
  static:        # checkout@v7.0.1, pnpm/action-setup@v6.1.1, setup-node@v7.2.0 (node 26)
    steps: [ pnpm install --frozen-lockfile, 'pnpm lint (biome ci)', 'pnpm typecheck (tsc -b)', 'wrangler types --check', 'pnpm test' ]
  database:      # supabase/setup-cli@v3.2.0 com version: 3.6.0
    steps: [ 'supabase start -x <serviços não usados>', 'REQUIRE_DB_TESTS=1 pnpm --filter @audry/db test:integration', 'supabase stop' ]
  secrets:       # fetch-depth: 0; binário gitleaks 8.30.1 + sha256sum -c
    steps: [ 'gitleaks git --redact -v --config .gitleaks.toml' ]
  site:
    steps: [ 'pnpm --filter @audry/site build', 'node scripts/csp-lint.mjs apps/site/dist', 'lhci autorun (assert ≥ 0,9)' ]
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `config.toml` no `supabase init` | `config.jsonc` por padrão na CLI 3.4+ | CLI 3.4.0 (2026-11) | Decidir o formato; manter TOML por convenção do projeto |
| `supabase db push` mira o projeto ligado | Mira o **local**; `--remote` e `--yes` para o hospedado | CLI 3.0 | Ajustar scripts e CI |
| Cloudflare Pages para SPA | Workers Static Assets (recomendado em projetos novos) | 2025 em diante | Adendo na ADR-001 |
| `@cloudflare/workers-types` | `wrangler types` (tipos de runtime + `Env`) | Wrangler 3.x/4.x | Menos dependência |
| `@cloudflare/vitest-pool-workers` | `@cloudflare/vitest-plugin` (suporta Vitest 4.1 e 5) | 2026-08 | Não usar o pacote antigo |
| Vitest `workspace` | `test.projects` | Vitest 3.2 | Config na raiz |
| `z.object().strict()` | `z.strictObject()` | Zod 4 | Padrão do projeto passa a ser `strictObject` |
| JWT secret HS256 do Supabase | Chaves de assinatura assimétricas (ES256) + JWKS | 2025 | Validar sem segredo no Worker |
| Chaves `anon`/`service_role` (JWT) | `sb_publishable_…`/`sb_secret_…`; legadas descontinuadas no início de 2027 | 2026 | Usar a publishable no `apikey` do Worker |
| `typescript` 5.x/6.x JS | TypeScript 7 nativo (sem API JS até 7.1) | 2026-07 | Fixar 6.0.3 |
| `postgres.js` / `pg` direto no pooler | Hyperdrive em modo transação, `pg > 8.16.3` | 2025 | Sem `prepare:false`, cache desligado por nós |

**Deprecated/outdated:**
- `@cloudflare/vitest-pool-workers`: renomeado para `@cloudflare/vitest-plugin`.
- `gitleaks/gitleaks-action@v2`: Node 20 removido dos runners em 2026-09-16; usar o binário.
- `[inbucket]` no `config.toml`: virou `[local_smtp]` (a CLI 3 falha com o nome antigo).
- Anotações do projeto que dizem "Pages": ADR-001, `CLAUDE.md`, `REQUIREMENTS.md` FUND-05, skills `frontend` §0 ("hospedado no Cloudflare Pages") e `seguranca` §0 (`_headers` do Pages). Atualizar junto com o adendo.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | O PWA instalado do iPhone não recebe a sessão criada na folha do Safari após o OAuth (evidência anedótica); o link do e-mail abre no Safari, não no PWA | Padrão 12 | CONTA-01 no iPhone falha; precisa do fluxo de entrega (handoff) |
| A2 | Android (WebAPK + Custom Tab) devolve a sessão ao app | Padrão 12 | Mesmo problema também no Android |
| A3 | `_headers` dos Static Assets também se aplica à resposta de fallback do SPA (`index.html` em rotas como `/cadastro/1`) e com `run_worker_first` em array | Padrão 7 | Sem CSP nas rotas profundas; plano B: Worker serve tudo |
| A4 | Chrome e Firefox aceitam cookies `Secure` e `__Host-` em `http://localhost` (dev) | Padrão 3 | Login local não persiste; usar `wrangler dev --local-protocol https` ou subir sem prefixo só em `APP_ENV=local` |
| A5 | `auth.uid()` lê `request.jwt.claims`/`request.jwt.claim.sub` e funciona para o papel `audry_app` com `USAGE` no schema `auth` e `EXECUTE` na função | Padrão 5, Migration 1 | RLS devolve zero linhas para todos; o teste de isolamento acusa na CI |
| A6 | A conexão direta do Supabase funciona a partir do Hyperdrive (IPv6/IPv4); o fallback é o Supavisor em modo sessão | Padrão 5 | Hyperdrive não conecta; precisa do add-on IPv4 ou do pooler |
| A7 | A vinculação Google ↔ link mágico funciona nas duas ordens e trata o e-mail do Google como confirmado | Padrão 2 | Duas contas e duas lojas para a mesma pessoa; precisa de spike |
| A8 | O cookie de refresh pode usar `__Secure-` em vez de `__Host-` (desvio de CONTA-04) | Padrão 3 | Dono recusa; alternativa `__Host-` com `Path=/` (refresh viaja em toda requisição) |
| A9 | Comissões de referência 12% (Básico) e 23% (Entrega) | Padrão 13 | Pré-preenchimento errado; mitigado por edição e texto "Confira no seu contrato" |
| A10 | O stack local (`supabase start`) publica JWKS assimétrico (ES256) | Padrão 3 | Verificador local com HS256 só em `APP_ENV=local` |
| A11 | `[api] enabled = false` não impede `supabase start` | Padrão 11 | Manter a API local e só garantir que não há grants para `anon`/`authenticated` |
| A12 | `private.is_session_active` lendo `auth.sessions` é viável para `postgres` como dono da função | Padrão 3 | Sem a checagem, o access token vale até 15 min após o logout |
| A13 | `postgres` (e não `audry_migrator`) roda as migrations no `audry-dev` nesta fase | Open Question 6 | Desvio da tabela de papéis da skill `database`; criar `audry_migrator` antes de produção |
| A14 | Biome cobre as regras necessárias (inclui `noConsole`, `noExplicitAny`) e cobre `.astro` só em parte | Padrão 9 | Precisar de ESLint para algumas regras |
| A15 | Pequenos scripts do Astro só ficam inline se estiverem abaixo de `assetsInlineLimit` | Padrão 8 | O `csp-lint` pega; ajustar config |
| A16 | `INSERT … RETURNING` aplica a política de SELECT e quebra o onboarding sem UUID gerado no app | Pitfall 4 | Sem impacto se desnecessário; o teste de onboarding confirma |
| A17 | Hook `.git/hooks/pre-commit` escrito em Windows é executado pelo `_encadear` do dono | Padrão 10 | Hook não roda; precisa de `chmod`/ajuste |
| A18 | O Worker no plano grátis (10 ms de CPU) comporta login e onboarding; a ADR já prevê o plano pago no beta | Setup do dono | `1102`/exceeded CPU; assinar Workers Paid (US$ 5) antes do UAT |
| A19 | O consentimento do Google com escopos `openid email profile` não exige verificação do app para sair do modo "Teste" | Setup do dono | Só usuários de teste entram; ajustar tela de consentimento |
| A20 | `@testing-library/*`, `@types/*`, `@lhci/cli` e versões não consultadas são legítimos e compatíveis | Standard Stack | Checkpoint de dependências antes do `pnpm install` |
| A21 | Node 26 é o alvo (LTS "Lithium"); `packageManager` pnpm 12.29.0 troca a versão local 12.17.0 automaticamente | Standard Stack | Divergência local vs CI |
| A22 | A frequência exata do limite de e-mail do provedor embutido (2/h vs 30/h) varia por fonte | Pitfall 6 | UAT do link mágico trava antes do esperado |

## Open Questions

1. **Prefixo do cookie de refresh (CONTA-04 diz `__Host-`).**
   - What we know: `__Host-` exige `Path=/`; a skill pede refresh com `Path` restrito.
   - What's unclear: o dono aceita `__Secure-audry-rt` com `Path=/api/v1/auth/refresh`, ou prefere `__Host-` com `Path=/`?
   - Recommendation: `__Secure-` com `Path` restrito (cumpre a skill §2.2.6, que prevalece), e ajustar a redação de CONTA-04.

2. **O OAuth do Google no PWA do iPhone vai funcionar sem o fluxo de entrega?**
   - What we know: só evidência anedótica.
   - What's unclear: o comportamento real no iOS atual.
   - Recommendation: plano de spike com aparelho real logo após o primeiro deploy de dev; implementar o código de 6 dígitos desde já; deixar o handoff como plano condicional.

3. **SMTP embutido em dev (D-20): 2 e-mails/h por projeto e só para membros do time.**
   - What we know: o dono, como dono do projeto, recebe; qualquer outro endereço, não.
   - What's unclear: o teste de aceite do link mágico precisa de e-mails fora do time e de várias tentativas.
   - Recommendation: manter D-20 e **combinar com o dono** um SMTP gratuito de teste (por exemplo, o plano grátis de um provedor transacional) configurado no painel, ou aceitar a restrição no UAT (o limite de 5/h do Worker é testável por automação).

4. **Checar a sessão ativa a cada requisição (função `private.is_session_active`)?**
   - Recommendation: sim, para cumprir a skill §2.2.5 (logout e reuso fecham o acesso na hora); exige revisão extra da função `SECURITY DEFINER`. Se o dono preferir menos superfície, registrar o risco residual de até 15 min.

5. **Semântica do `valid_from_date` da primeira linha de plano.**
   - Recommendation: data do cadastro, com a fase 3 usando o primeiro registro para pedidos anteriores; alternativa: perguntar "desde quando" no cadastro (mais fricção).

6. **`audry_migrator` já nesta fase?**
   - Recommendation: adiar. Em dev, as migrations rodam da máquina do dono com o usuário do projeto; criar `audry_migrator` antes de produção e passar o `db push` para a CI.

7. **Campo "Digite o código" na tela de login (escopo pequeno extra).**
   - Recommendation: incluir (resolve o link mágico no PWA do iPhone e o problema dos leitores de e-mail).

8. **Promoção: remover = apagar, ou encerrar (`end_date`)?**
   - Recommendation: "Encerrar" como padrão e "Remover" para erros de digitação; confirmar com a fase 3.

9. **Nome da tabela de plano: `store_ifood_plan` (CONTEXT) ou `store_ifood_plans` (skill: plural sempre).**
   - Recommendation: plural; atualizar `modelo-de-dados.md`.

10. **Adendo da ADR-001 e redação de FUND-05.**
    - Recommendation: registrar o adendo "Workers Static Assets" antes de implementar o plano de infraestrutura; atualizar `CLAUDE.md`, `REQUIREMENTS.md` e as skills nos trechos que citam Pages (eles não são versionados por D-22, então só o dono atualiza).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | tudo | ✓ | v26.13.0 (LTS "Lithium") | — |
| pnpm | monorepo | ✓ | 12.17.0 (a última é 12.29.0) | `packageManager` fixa a versão |
| Git | tudo | ✓ | 2.56.1.windows.1 (com `core.hooksPath` global do dono) | — |
| gitleaks | FUND-03 | ✓ | 8.30.1 (winget) | `winget install Gitleaks.Gitleaks` |
| GitHub CLI (`gh`) | CI/PR (quando o dono pedir) | ✓ | 2.104.0 | — |
| Docker | `supabase start` | ✓ instalado, **daemon parado** nesta sessão | 29.9.3 | O dono abre o Docker Desktop antes de `pnpm db:start` |
| Supabase CLI | migrations, `start` | ✗ no PATH | — (3.6.0 por `pnpm add -D supabase`) | Não consegui executar o binário nesta sessão (`Permission denied`, restrição do ambiente de pesquisa, não diagnóstico da máquina do dono) |
| wrangler | dev/deploy | ✗ no PATH | — (devDependency do `apps/api`) | — |
| winget | instalar ferramentas | ✓ | v1.30.320 | — |
| Python | `memory_guard.py` | ✓ | 3.12.10 | — |
| Conta GitHub, Cloudflare, Supabase `audry-dev`, projeto Google Cloud | deploy dev | ✗ (dono cria) | — | Sem elas não há prova de CONTA-01 em aparelho |
| Aparelhos: Android (Chrome) e iPhone (Safari/PWA) | CONTA-01 | desconhecido | — | Checkpoint humano obrigatório |

**Missing dependencies with no fallback:** contas externas (D-11) e aparelhos para o teste de CONTA-01.
**Missing dependencies with fallback:** Docker (iniciar o Docker Desktop), Supabase CLI e wrangler (entram como devDependencies).

## Validation Architecture

> `workflow.nyquist_validation` está `true` em `.planning/config.json`.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (`test.projects` na raiz) + Testing Library (web) + `@lhci/cli` (site) |
| Config file | `vitest.config.ts` (raiz) e um `vitest.config.ts` por pacote (todos a criar, Wave 0) |
| Quick run command | `pnpm --filter @audry/api test` (ou o pacote tocado) |
| Full suite command | `pnpm test` (unit) e `pnpm test:db` (integração com `supabase start`, `REQUIRE_DB_TESTS=1` na CI) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FUND-01 | `pnpm test` executa os 4 projetos | integration | `pnpm test` + `tests/workspace/projects.test.ts` (verifica que `apps/web`, `apps/api`, `packages/auditoria`, `packages/db` têm projeto com ≥ 1 teste) | ❌ Wave 0 |
| FUND-02 | CI roda lint, typecheck, testes, gitleaks, banco + isolamento | manual + automated | `actionlint .github/workflows/*.yml` (opcional) e a execução verde na primeira PR; teste que lê `ci.yml` e exige os 5 jobs e os eventos `development`/`main` | ❌ Wave 0 |
| FUND-03 | Commit com segredo é bloqueado | integration | `pnpm test -- tests/hooks/gitleaks-hook.test.ts` (repo git temporário; segredo gerado em tempo de execução; pula se `gitleaks` ausente e falha na CI) + checkpoint humano de um commit real | ❌ Wave 0 |
| FUND-04 | Falta de variável derruba a API | unit | `pnpm --filter @audry/api test -- config` (uma variável ausente por vez → `500 CONFIG_INVALID`, nenhuma rota atende) | ❌ Wave 0 |
| FUND-05 | Headers e `no-store` em toda resposta `/api/*`; `_headers` e CSP do app | unit + static | `pnpm --filter @audry/api test -- security-headers` (200, 401, 404, 500, redirect) e `pnpm --filter @audry/web test -- headers-file`; smoke `curl -sI` no deploy de dev | ❌ Wave 0 |
| SITE-01 | Landing com seções e botão "Entrar" no canto superior direito levando ao login | unit (build) + manual | `pnpm --filter @audry/site test` (render do HTML: seções, `a[href$="/entrar"]` no cabeçalho) + checkpoint visual | ❌ Wave 0 |
| SITE-02 | Animações CSS com `prefers-reduced-motion`, sem inline | static | `pnpm --filter @audry/site test -- csp-lint animations` (CSS: `@keyframes`/`animation` só dentro de `no-preference`; HTML sem inline) | ❌ Wave 0 |
| SITE-03 | Planos, "15 dias grátis, sem cartão" e garantia vêm de `content/site.ts`; aprovação do dono | unit + manual | `pnpm --filter @audry/site test -- content` + `checkpoint:human-verify` dos textos (D-17) | ❌ Wave 0 |
| SITE-04 | SEO básico e Lighthouse ≥ 90 | static + e2e | `pnpm --filter @audry/site test -- seo` e `pnpm --filter @audry/site lhci` (assert performance e acessibilidade ≥ 0,9) | ❌ Wave 0 |
| CONTA-01 | Google até o passo 1 em ≤ 2 toques (Android, iPhone, PWA) | unit + **manual em aparelho** | `pnpm --filter @audry/api test -- google-start callback` (com `FakeAuthGateway`) e roteiro de UAT em Android e iPhone (Safari e PWA instalado) | ❌ Wave 0 |
| CONTA-02 | Link mágico 1 h, resposta genérica, 5/h por e-mail e IP | unit | `pnpm --filter @audry/api test -- magic-link` (mesmo corpo/status para e-mail novo e existente; 6ª tentativa `429` + `Retry-After`; chaves são hash) e teste que lê `supabase/config.toml` (`otp_expiry = 3600`) | ❌ Wave 0 |
| CONTA-03 | Mesmo e-mail por Google e link mágico = mesma conta e loja | integration + **spike manual** | teste de `upsertProfile` idempotente por `sub` em `packages/db`; roteiro manual em `audry-dev` (ambas as ordens) | ❌ Wave 0 |
| CONTA-04 | Cookies, CSRF, Origin, refresh com rotação, sem token no corpo | unit | `pnpm --filter @audry/api test -- session csrf origin refresh` (flags e `Path` de cada cookie; `alg: none`/HS256 rejeitados; `iss`/`aud` errados rejeitados; reuso de refresh limpa cookies; nenhuma resposta contém `access_token`) | ❌ Wave 0 |
| CONTA-05 | Logout invalida no servidor e limpa o cache | unit + web | `pnpm --filter @audry/api test -- logout` (chama `logout?scope=local`, limpa cookies) e `pnpm --filter @audry/web test -- logout` (cache do TanStack Query vazio) | ❌ Wave 0 |
| CONTA-06 | Onboarding cria perfil, loja e vínculo em uma transação | integration + unit | `pnpm test:db -- onboarding` (rollback total se falhar; segundo usuário não se vincula a loja existente) e `pnpm --filter @audry/contracts test` (≥ 1 canal, tipos válidos) | ❌ Wave 0 |
| CONTA-07 | Plano Básico/Entrega, comissão de referência do back-end, edição em "Minha loja" | unit + integration | `pnpm --filter @audry/api test -- ifood-plan reference` (valores vêm da API; nova linha no histórico) e `pnpm test:db -- store-ifood-plans` | ❌ Wave 0 |
| CONTA-08 | Promoções no cadastro e em "Minha loja" | unit + integration | `pnpm --filter @audry/api test -- campaigns` e `pnpm test:db -- store-campaigns` (cadeia loja → promoção → dias; FK composta impede cruzar lojas) | ❌ Wave 0 |
| CONTA-12 | RLS em 100% das tabelas; 404 em ID de outra loja; teste A→B | integration | `pnpm test:db -- isolation rls-catalog` (todas as tabelas de `public` com `relrowsecurity`; sem grant a `anon`/`authenticated`; `audry_app` sem `BYPASSRLS` nem superuser; nenhuma política `USING (true)`; ler/alterar/apagar/inserir/trocar `store_id` falham) e `pnpm --filter @audry/api test -- idor` (toda rota com `:storeId` responde `404`, gerada a partir de um registro de rotas) | ❌ Wave 0 |
| Manual 1, 2, 3 | Artigos do manual existem | static | `pnpm test -- tests/docs/manual-articles.test.ts` (`docs/manual/01-*.md`, `02-*.md`, `03-*.md`, prints em `docs/manual/img/`) + revisão humana dos prints fictícios | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `pnpm --filter <pacote tocado> test` (+ `pnpm lint` quando houver mudança de formato).
- **Per wave merge:** `pnpm test`, `pnpm typecheck`, `pnpm lint` e, se tocou em `supabase/` ou `packages/db`, `pnpm test:db`.
- **Phase gate:** CI completa verde na `development` **e** o roteiro de UAT em aparelho (Android, iPhone Safari, iPhone PWA instalado) antes de `/gsd-verify-work`; protocolo de revisão `seguranca` §9 executado e declarado.

### Wave 0 Gaps
- [ ] `vitest.config.ts` (raiz) e um por pacote; `tsconfig.base.json`; `biome.json`; `pnpm-workspace.yaml` com `allowBuilds`.
- [ ] `packages/db/test/helpers/` (`asUser`, `seedTwoStores`, cliente admin) e `tests/hooks/gitleaks-hook.test.ts`.
- [ ] `apps/api/test/fakes/` (`FakeAuthGateway`, `InMemoryRateLimitStore`, `FakeClock`, `FakeDbClient`).
- [ ] `scripts/csp-lint.mjs` e o teste do site.
- [ ] Framework: `pnpm add -D -w vitest@5.1.2 …` (comandos na seção Standard Stack).

## Security Domain

> `security_enforcement` está habilitado e `security_asvs_level` é 1 em `.planning/config.json`. A skill `seguranca` (mais restritiva) prevalece onde exigir mais que o nível 1.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes (sem senha própria: itens de senha N/A) | Google OAuth com PKCE e link mágico via Supabase Auth; resposta genérica; limite por e-mail e IP; código com tentativas limitadas |
| V3 Session Management | yes | Cookies `__Host-`/`__Secure-` `HttpOnly; Secure; SameSite=Strict`; access 900 s; refresh com rotação, reuse detection, `Path` restrito; logout no servidor; checagem de sessão ativa |
| V4 Access Control | yes | `storeId` checado na consulta + RLS `TO audry_app`; `404` em recurso alheio; deny by default; sem `service_role` na aplicação |
| V5 Input Validation | yes | `z.strictObject` em body, query, params e cookies relevantes; allowlist de campos; `next` só caminho interno |
| V6 Cryptography | yes | WebCrypto (HMAC-SHA-256, SHA-256); JWKS ES256 pelo `jose`; nada caseiro; CSPRNG para verifier e UUID |
| V7 Error Handling and Logging | yes | Handler global com `code` e `traceId`; log JSON com redação por allowlist; eventos de segurança registrados |
| V8 Data Protection | yes | PII mínima (e-mail e nome do dono, sem clientes finais); `Cache-Control: no-store` em `/api/*`; sem token em URL nem em Web Storage |
| V9 Communications | yes | HTTPS/HSTS; Hyperdrive com TLS; sem `rejectUnauthorized: false` |
| V13 API and Web Service | yes | Versionamento `/api/v1`, formato de erro uniforme, paginação (quando houver listas), sem CORS |
| V14 Configuration | yes | Config validada na inicialização; segredos só em `wrangler secret`/painel; gitleaks; `.env*` e `.dev.vars` no `.gitignore` |

### Known Threat Patterns for {Cloudflare Worker BFF + Supabase Auth + Postgres RLS + SPA}

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| IDOR/BOLA entre lojas | Information Disclosure / Tampering | `WHERE store_id` + RLS; `404`; teste A→B na CI |
| Auto-vínculo a uma loja pelo UUID | Elevation of Privilege | Índice único de dono + política `role = 'owner'` só para o próprio usuário |
| CSRF em mutações com cookie | Tampering | Origin exato + token HMAC ligado ao `session_id` + JSON-only |
| Login CSRF / fixação no OAuth | Spoofing | PKCE com verifier em cookie `HttpOnly` assinado; `state` do GoTrue |
| Open redirect em `next` | Spoofing | Só caminho relativo iniciado por `/` único; allowlist de redirecionamento exata no Supabase |
| Roubo de token por XSS | Information Disclosure | Tokens só em cookies `HttpOnly`; CSP sem `unsafe-inline`; React escapa por padrão; sem `dangerouslySetInnerHTML` (Biome) |
| Enumeração de e-mails | Information Disclosure | `202` genérico e envio em `waitUntil` |
| Força bruta do código de 6 dígitos | Spoofing | 5 tentativas por e-mail em 10 min no DO |
| Bomba de e-mail | Denial of Service | 5/h por e-mail e por IP + limite do GoTrue |
| Vazamento por cache entre usuários | Information Disclosure | Hyperdrive `--caching-disabled`; `no-store`; sem `Vary` esquecido |
| Segredo no repositório | Information Disclosure | gitleaks no pre-commit e na CI; segredos só em `wrangler secret`; `.dev.vars.example` fictício |
| Cookie tossing (futuro, com domínio próprio) | Tampering | `__Host-` no access; site raiz sem JS nem cookies; CSP estrita |
| Dependência maliciosa | Tampering | `pnpm` com `allowBuilds`, `minimumReleaseAge`, `trustPolicy`, lockfile versionado; checkpoint de dependências |
| Dados de clientes finais do iFood | Information Disclosure (LGPD) | Não armazenar (nada disso nesta fase) |
| `Server: cloudflare` visível | Information Disclosure (baixo) | Não removível na borda da Cloudflare; registrar como N/A com justificativa na revisão §9 |

## Setup do dono (contas, segredos e onde moram)

Passo a passo a ser entregue em `docs/` (o plano escreve; o dono executa; **valores nunca passam pelo chat nem pelo repositório**). MFA obrigatório em GitHub, Cloudflare, Supabase e Google Cloud.

| # | Ação do dono | Onde | Resultado esperado |
|---|-------------|------|--------------------|
| 1 | Criar o repositório **privado** no GitHub e ativar Actions (se for organização, o gitleaks continua pelo binário, sem licença) | GitHub | Remoto (o push só quando o dono pedir) |
| 2 | Criar a conta Cloudflare, definir o subdomínio `workers.dev`; Workers Paid (US$ 5) é recomendado antes do UAT (limite de 10 ms de CPU do plano grátis, A18) | Cloudflare | Conta e `CLOUDFLARE_ACCOUNT_ID` |
| 3 | Criar o projeto Supabase `audry-dev` em `sa-east-1`, senha forte do banco no cofre | Supabase | `<ref>` do projeto |
| 4 | No painel do Supabase: Data API **desligada**; migrar JWT para chaves assimétricas; JWT expiry 900; rotação de refresh ligada, reuso 10 s; provedores só Google e e-mail, anônimo desligado, confirmação de e-mail ligada; Site URL e redirecionamento **exatos**; template PT-BR; limites de taxa | Painel Supabase | Auth conforme a checklist de segurança §4 |
| 5 | Google Cloud: projeto, tela de consentimento (escopos `openid email profile`), cliente OAuth "Aplicativo da Web" com URI de redirecionamento `https://<ref>.supabase.co/auth/v1/callback` | Google Cloud | Client ID e Client Secret (colar **só** no painel do Supabase → Auth → Providers → Google) |
| 6 | Depois das migrations, definir a senha do papel `audry_app` (SQL Editor do Supabase: `ALTER ROLE audry_app WITH PASSWORD '<…>'`, operação, não estrutura) | Supabase | Senha só no cofre do dono |
| 7 | `wrangler hyperdrive create audry-dev --connection-string="<conexão direta com audry_app>" --caching-disabled` | máquina do dono | ID do Hyperdrive para o `wrangler.jsonc` |
| 8 | `wrangler secret put <NOME>` para cada segredo da tabela abaixo (`--env dev`) | máquina do dono | Segredos no Worker |
| 9 | Decidir o SMTP de dev (Open Question 3) | Supabase / provedor | E-mail de login entregue |
| 10 | Docker Desktop aberto antes de `pnpm db:start` | máquina do dono | Stack local |

**Nomes dos segredos e variáveis (nunca os valores):**

| Nome | Tipo | Onde vive | Para quê |
|------|------|-----------|----------|
| `SUPABASE_PUBLISHABLE_KEY` | segredo do Worker | `wrangler secret` (dev e produção); `.dev.vars` local | Header `apikey` das chamadas ao GoTrue (não vai ao navegador) |
| `CSRF_SIGNING_KEY` | segredo do Worker | `wrangler secret`; `.dev.vars` | HMAC do token CSRF |
| `COOKIE_SIGNING_KEY` | segredo do Worker | `wrangler secret`; `.dev.vars` | Assinatura do cookie `__Host-audry-flow` |
| `RATE_LIMIT_PEPPER` | segredo do Worker | `wrangler secret`; `.dev.vars` | HMAC do e-mail nas chaves do limitador |
| `SUPABASE_URL` | variável (não secreta) | `wrangler.jsonc` `vars` por ambiente | Base do GoTrue e do JWKS |
| `APP_ENV` (`local`/`dev`/`production`), `APP_ORIGIN`, `ALLOWED_ORIGINS` | variáveis | `wrangler.jsonc` `vars` | Origem do callback e allowlist do CSRF/Origin |
| Binding `HYPERDRIVE` | binding | Configuração do Hyperdrive (a senha do `audry_app` mora **aqui**) | Postgres |
| `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` | variável local | shell/`.dev.vars`/`localConnectionString` | Banco local do `supabase start` |
| Binding `AUTH_THROTTLE` | binding (Durable Object) | `wrangler.jsonc` | Limites de envio |
| Google Client ID e Client Secret | credencial | **Somente** painel do Supabase (Auth → Providers) | Login Google |
| Senha do banco (`postgres`) e do `audry_app` | credencial | Cofre de senhas do dono; Hyperdrive (audry_app) | Migrations e Worker |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` | opcionais | Secrets do GitHub Actions **somente se** houver deploy automático de migrations | Fora do escopo da CI de PR |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | opcionais | Secrets do GitHub Actions **somente se** houver `deploy-dev.yml` | Deploy automático do Worker |
| `GITLEAKS_LICENSE` | **não usar** | — | Só existiria para a action, que não usaremos |
| `PUBLIC_APP_URL`, `PUBLIC_SITE_URL`, `PUBLIC_SITE_ENV` | variáveis de build | Ambiente do build do `apps/site` | Link "Entrar", sitemap, `noindex` em dev |

**Memória do projeto a registrar após validar** (CLAUDE.md §2): `tool-quirks` (Hyperdrive sem cache por causa da RLS; `__Host-` e `Path`; cookie PKCE em Lax; `hono/csrf` só formulário; CLI Supabase 3: `--remote --yes`, `config.jsonc`, `[local_smtp]`; `core.hooksPath` global); `decisoes-arquitetura` (AuthGateway REST em vez de `@supabase/ssr`; Workers Static Assets no lugar de Pages; DO para limites); `infra-deploy` (nomes dos segredos acima); `banco-dados` (políticas `TO audry_app`, UUID gerado no app).

## Sugestão de decomposição (para o planner)

Ordem e dependências, em linha com o "Claude's Discretion" do CONTEXT:

1. **Wave 0 (Fundação):** monorepo, `pnpm-workspace.yaml`, Biome, TS 6.0.3 + referências, Vitest `projects`, scripts, hook de pré-commit e `.gitleaks.toml`, `.nvmrc`, `.env.example`/`.dev.vars.example`, esqueletos de `packages/auditoria` e `packages/contracts`, `packages/brand-tokens`; **checkpoint de dependências**.
2. **Wave 1 (Banco e RLS, depende da 0):** `supabase init` (CLI 3.6, `config.toml`), migrations 1 a 4, `seed.sql`, `packages/db` (`DbClient`, `withUserTx`, repositórios), testes de isolamento e do catálogo de RLS, job `database` da CI.
3. **Wave 2 (API núcleo, depende da 0; paralela à 1):** config Zod, handler de erros, logger, headers, Origin/CSRF, `AuthGateway`, cookies, verificador JWT, `RateLimitStore` + DO, rotas de auth. Spike do JWKS local.
4. **Wave 3 (Onboarding e loja, depende de 1 e 2):** `POST /onboarding`, rotas de loja/plano/promoções/referência, teste de IDOR por registro de rotas.
5. **Wave 3 (Front, paralela à rota 4 após o contrato):** casca do app, tema, `api-client`, login, `/entrar/confirmar`, cadastro em 3 passos, Início vazio, "Minha loja", `messages.ts`, `HelpLink`, manifest e ícones.
6. **Wave 4 (Landing):** `apps/site`, conteúdo, animações, SEO, `csp-lint`, Lighthouse; **checkpoint do dono para os textos (D-17)**.
7. **Wave 5 (Deploy de dev e aceite):** adendo da ADR-001, passo a passo do dono, deploy do Worker e do site, smoke de headers, **UAT em aparelhos (Android, iPhone Safari e PWA)**, spike de vinculação Google ↔ e-mail, artigos 1, 2 e 3 do manual, protocolo de revisão `seguranca` §9.

## Sources

### Primary (MEDIUM, documentação oficial lida nesta sessão)
- supabase.com/docs/guides/auth (server-side `creating-a-client`, `advanced-guide`, `auth-email-passwordless`, `auth-identity-linking`, `identities`, `signing-keys`, `jwts`, `jwt-fields`, `sessions`, `rate-limits`, `rate-limits/ip-forwarding`), `…/api/api-keys`, `…/api/securing-your-api`, `…/database/postgres/row-level-security`, `…/local-development/cli/{getting-started,config,config-formats,migrating-to-v3,config-as-code}`
- developers.cloudflare.com: Hyperdrive (`local-development`, `how-hyperdrive-works`, `query-caching`, `pricing`, exemplo Supabase, `postgres-js`), Workers (`static-assets/binding`, `static-assets/headers`, `static-assets/migration-guides/migrate-from-pages`, `runtime-apis/bindings/rate-limit`, `languages/typescript`), Durable Objects (`platform/pricing`)
- hono.dev (`middleware/builtin/{csrf,jwk,secure-headers}`, `helpers/cookie`), vitest.dev (`guide/projects`, `guide/migration`), docs.astro.build (`reference/configuration-reference`, `guides/deploy/cloudflare`), pnpm.io (`settings`, `settings/build`, `settings/dependency-resolution`, `workspaces`), developer.mozilla.org (`Set-Cookie`, CSP `style-src`), github.com/gitleaks/gitleaks-action, biomejs.dev/linter/rules, saipos.com/integracoes/ifood/planos-ifood
- Código lido de pacotes baixados com `npm pack` (somente leitura): `@supabase/ssr@0.12.7` e `@supabase/auth-js@2.120.0`; `@fontsource-variable/plus-jakarta-sans@5.3.1`
- Registro npm e `gsd-tools query package-legitimacy check`, 2026-12-11; `gh api` para releases de actions e do gitleaks; `gitleaks git --help` local

### Secondary (LOW a MEDIUM, WebSearch não confirmado por fonte oficial)
- Supabase changelog 29370 (provedor de e-mail padrão só para o time), discussão supabase/discussions/19695 (GUCs `request.jwt.claim*`), Hono v5.0.0 (assinatura de cookies), TypeScript 7.0 (sem API JS), Supabase CLI `config.jsonc`
- Comissões do iFood: Saipos (jun/2025), Bling (fev/2026), Remessa Online, Serasa

### Tertiary (LOW, validar)
- Comportamento do PWA do iPhone com OAuth: Apple Developer Forums, Auth0 community, PR wynteam #663, Progressier
- Relato de comunidade sobre erro 2015 do Hyperdrive com Supabase direto

## Metadata

**Confidence breakdown:**
- Standard stack: MEDIUM. Versões e peers verificados no registro; Context7 indisponível, documentação lida direto; legitimidade `SUS` por `too-new` explicada.
- Architecture: MEDIUM. BFF, cookies, RLS e Static Assets sustentados por documentação oficial; `auth.uid()` com `audry_app`, `_headers` no fallback do SPA e JWKS local ficam para spike/teste.
- Pitfalls: MEDIUM. A maioria vem de documentação; os do iPhone PWA e do `RETURNING` são LOW.
- iPhone PWA (CONTA-01): LOW, só aparelho real resolve.

**Research date:** 2026-12-11
**Valid until:** 2026-12-18 para versões e CLI (ecossistema muito ativo: Hono 5, Vitest 5, TS 7, Supabase CLI 3 e Astro 7 saíram há poucos meses); 30 dias para as decisões de arquitetura.
