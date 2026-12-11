# Audry

## What This Is

Audry é a auditora de bolso do dono de delivery: um SaaS (web + PWA) que confere os repasses do iFood, acha o dinheiro cobrado a mais, guia o dono a pedir esse dinheiro de volta no Portal do Parceiro e mostra quanto sobra de verdade em cada prato e em cada canal (iFood, WhatsApp e balcão). É feito para donos de marmitaria, hamburgueria, açaí e lanchonete, que usam quase só o celular e não têm tempo nem paciência para planilha.

## Core Value

Mostrar ao dono, com provas, o dinheiro que o iFood ficou devendo ("A Audry achou R$ X") a partir do relatório que ele já tem, sem nunca pedir a senha do Portal.

## Business Context

- **Customer**: dono de restaurante pequeno de delivery no iFood (1 loja no MVP), que paga e usa sozinho, pelo celular.
- **Revenue model**: assinatura mensal ou anual (Grátis limitado, Essencial R$ 59, Pro R$ 99, loja adicional R$ 39), com teste grátis de 15 dias sem cartão.
- **Success metric**: valor achado e recuperado por loja por mês, maior que a mensalidade (base da garantia).
- **Strategy notes**: `docs/produto/audry-produto.md`, `docs/pesquisa/relatorio-dores-e-validacao.md`.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Landing page de vendas completa (site estático separado) com animações das telas, preços e botão "Entrar"
- [ ] Login sem senha (Google e link mágico) feito pelo Worker como BFF, com sessão em cookie HttpOnly
- [ ] Cadastro da loja em 3 passos (loja, plano do iFood, promoções) e edição em "Minha loja"
- [ ] Isolamento total entre lojas (RLS em 100% das tabelas + teste automatizado na CI)
- [ ] Importação idempotente do relatório de conciliação do iFood (upload CSV/XLSX, depois e-mail encaminhado)
- [ ] Seis regras de achado puras em `packages/auditoria`, com o total "A Audry achou R$ X"
- [ ] Recuperação guiada em 3 passos, planilha de provas e conciliação automática do crédito recuperado
- [ ] Lucro de verdade por prato e por canal, semáforo e simulador de preço (funciona offline)
- [ ] PWA instalável (Android e iPhone), offline sem cache de dados da loja, Share Target no Android
- [ ] Teste grátis de 15 dias, planos e cobrança recorrente (gateway decidido no ADR-002)
- [ ] Manual do usuário com 15 artigos e "?" em cada tela, publicados antes do primeiro cliente pagante
- [ ] Avisos por push, WhatsApp e e-mail (logo após o MVP)

### Out of Scope

- Login com Apple, por WhatsApp (OTP) ou com senha — o Google e o link mágico cobrem o público; senha aumenta a superfície de ataque
- Robôs que entram no Portal do Parceiro ou contestação automática no Portal — proibido pelos termos do iFood e pela skill `seguranca`; a API não permite contestar
- Pedir, guardar ou usar a senha do Portal do dono — regra global da organização
- Guardar dados pessoais de clientes finais do iFood (nome, telefone, endereço) — LGPD e minimização; as provas usam só número do pedido, data e valor
- Publicar na Play Store (TWA) ou App Store (Capacitor) — o PWA basta até haver demanda
- Detecção de achados por aprendizado de máquina — as regras determinísticas são explicáveis e testáveis
- Auditoria de 99Food, Keeta e taxas de maquininha — depois do MVP, por upload
- Vários usuários por loja (funcionário, contador) — `store_members` já prevê, mas a tela fica para depois
- Atualizar preço no cardápio do iFood — só com a Catalog API, mais tarde
- Cobrança de 20% do valor recuperado — fora do MVP

## Context

- **Documentação fonte da verdade:** `docs/produto/` (visão e verificação da API do iFood), `docs/funcionalidades/` (11 blocos com regras, telas, execução por camada e critérios de aceite; `modelo-de-dados.md` transversal), `docs/decisoes/ADR-001-banco-e-hospedagem.md` (stack e adendo BFF), `docs/seguranca/seguranca-supabase.md` (checklist obrigatório), `docs/design/identidade-visual.md` (tema café).
- **Protótipo de telas:** https://claude.ai/artifact/XmkGhtXGHfgWmqT1R1yjt3 (celular e web). A tela de entrada (Google + link mágico) ainda não está no protótipo.
- **API do iFood:** o módulo Financeiro exige homologação (chamado, reunião, questionário e vídeo); sem ela a API responde 403. O MVP começa pelo upload do relatório de conciliação, que traz as mesmas colunas, e a homologação corre em paralelo. Campos mapeados em `docs/produto/audry-produto.md`, seção 4; tudo precisa ser confirmado no sandbox.
- **Lacunas de dados conhecidas:** a API não informa o plano contratado (o dono informa) nem quem ativou cada desconto (o dono marca as campanhas); itens do pedido só daqui para frente pela API Order. O prazo de contestação do iFood ainda não foi confirmado.
- **Skills obrigatórias:** `frontend`, `backend`, `database` e `seguranca` em `.claude/skills/` (seção 0 de cada uma é a adaptação ao Audry). Em conflito, vale a mais restritiva; a `seguranca` prevalece. Toda entrega passa pelo protocolo de revisão da seção 9 da `seguranca`.
- **Memória viva:** `.ai/memory/` (consultar antes de agir; gravar só via `python .ai/scripts/memory_guard.py`).
- **Repositório:** `CLAUDE.md` e `.claude/` não são versionados (gitignore global do dono, decisão mantida); só `docs/`, `.gitignore`, `.planning/` e o código.

## Constraints

- **Tech stack**: TypeScript `strict`; React + Vite + `vite-plugin-pwa` + Tailwind (só tokens do tema café) + TanStack Query no Cloudflare Pages; API e jobs em Cloudflare Workers com Hono e Zod `.strict()`; Supabase Postgres (`sa-east-1`) via Hyperdrive com o papel `audry_app` sem `BYPASSRLS`; Supabase Auth e Storage; Vitest; pnpm workspaces — aprovado na ADR-001.
- **Arquitetura**: monorepo `apps/web`, `apps/api`, `packages/auditoria`, `packages/db`, `supabase/`; regras de achado e cálculos puros em `packages/auditoria`; acesso a dados só por `packages/db`, sempre com `storeId` — ADR-001 e skill `backend`.
- **Segurança**: front-end nunca usa `supabase-js` nem guarda token; sessão em cookies `__Host-` `HttpOnly; Secure; SameSite=Strict`; CSRF double submit + Origin; API no mesmo domínio (`app.<dominio>/api/*`), sem CORS; `Cache-Control: no-store` em `/api/*`; Data API do `public` desligada; `service_role` fora da aplicação; gitleaks no pre-commit e na CI — adendo BFF da ADR-001 e skill `seguranca`.
- **Dados**: dinheiro em `bigint` `<algo>_amount_cents`; percentuais `numeric(7,4)` `<algo>_rate`; `timestamptz` UTC; `store_id` + RLS por `private.is_store_member()` em toda tabela de loja; sem trigger de regra de negócio; sem view com soma; migrations só em `supabase/migrations/` — skill `database`.
- **Código**: funções de 4 a 20 linhas, arquivos < 500 linhas, tipos explícitos (sem `any`), early return, teste para toda função nova, dependências injetadas, bibliotecas de terceiros atrás de interface própria — `CLAUDE.md`.
- **Idioma**: interface e documentação em português do Brasil; código, nomes e commits em inglês.
- **Definição de pronto**: testes passando (`pnpm test`) + revisão de segurança (skill `seguranca`, seção 9) + artigo do manual (`docs/manual/`) criado ou atualizado.
- **Budget**: ~R$ 0 até o beta; até ~R$ 200/mês até 300 lojas (Supabase Pro + Workers Paid de US$ 5, que entra cedo pelo limite de CPU).
- **Contas externas**: o time de desenvolvimento não cria contas nem projetos no Supabase, Cloudflare ou Google; o dono cria e configura os segredos fora do chat.
- **Git**: `main` = produção; trabalho na branch `development`; Conventional Commits pequenos e padronizados para facilitar a revisão.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Supabase Postgres multitenant (pool) com `store_id` + RLS | Dados relacionais e financeiros; isolamento dentro do banco; custo baixo | — Pending |
| Worker como BFF do Supabase Auth, sessão em cookie HttpOnly, banco via Hyperdrive com `audry_app` | `supabase-js` no navegador grava token no `localStorage`, proibido pela skill `seguranca` | — Pending |
| Perfil e loja criados pela rota `POST /api/v1/onboarding`, sem trigger | Skill `database`: regra de negócio fora do banco | — Pending |
| Totais do painel calculados em `packages/auditoria`, não em view | Regra pura e testável; sem regra de negócio no banco | — Pending |
| MVP começa pelo upload do relatório; API do iFood só após homologação | A API Financeira responde 403 sem homologação; o relatório traz as mesmas colunas | — Pending |
| Roadmap em fatias verticais na ordem do README de funcionalidades | Cada fase entrega valor de ponta a ponta e é testável sozinha | — Pending |
| `main` para produção, `development` para o dia a dia, Conventional Commits | Pedido do dono para facilitar a revisão | — Pending |
| Landing de vendas completa já na fase 1, em `apps/site` estático, com animações HTML/CSS no lugar de prints reais | Pedido do dono: vender o app desde o início e criar familiaridade com as telas | — Pending |
| Gateway de pagamento (Asaas, Mercado Pago ou Stripe) | A decidir no ADR-002, antes da fase de assinatura | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-11 after phase 1 discussion*
