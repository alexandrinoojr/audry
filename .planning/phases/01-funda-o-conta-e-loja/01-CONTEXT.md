# Phase 1: Fundação + Conta e loja - Context

**Gathered:** 2026-12-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Esta fase entrega a base do produto e a primeira fatia de ponta a ponta:
- monorepo pnpm (`apps/web`, `apps/api`, `apps/site`, `packages/auditoria`, `packages/db`, `supabase/`), com `pnpm test` (Vitest), lint, typecheck, gitleaks e CI no GitHub Actions;
- primeiras migrations (`profiles`, `stores`, `store_members`, `store_ifood_plan`, `store_campaigns`), com RLS em 100% das tabelas e teste automatizado de isolamento entre lojas;
- login com Google e link mágico feito pelo Worker como BFF (PKCE, cookies `__Host-` HttpOnly e CSRF) e a rota de onboarding;
- landing page de vendas completa em `apps/site`, com o botão "Entrar";
- cadastro da loja em 3 passos e "Minha loja" no PWA, com o tema café;
- artigos 1, 2 e 3 do manual;
- deploy no ambiente de dev.

Requisitos: FUND-01..05, SITE-01..04, CONTA-01..08, CONTA-12.

Ficam fora desta fase (já mapeados em outras fases):
- envio do print do "Meu plano" (CONTA-09, fase 2);
- plano estimado (CONTA-10, fase 3);
- exclusão de conta (CONTA-11, fase 9);
- PWA completo, com instalação, offline e atalhos (fase 6);
- troca das animações da landing pelas telas reais (SITE-05, fase 9).

</domain>

<decisions>
## Implementation Decisions

### Cadastro em 3 passos (onboarding)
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

### Plano do iFood
- **D-06:** Escolhido o plano (Básico ou Entrega), o campo da comissão vem preenchido com o **valor de referência** público, editável, com a frase "Confira no seu contrato".
  - Os valores de referência ficam numa configuração do back-end, fácil de atualizar, e nunca fixos no front.
  - O front só exibe o que a API devolve.
- **D-07:** O passo pede **só a comissão** (`commission_rate numeric(7,4)`), sem a taxa de pagamento online. A taxa real vem dos lançamentos (fase 2) e entra no lucro (fase 5).
- **D-08:** O botão "Não sei meu plano" marca "plano a confirmar", abre o artigo 2 do manual ("onde achar seu plano no Portal") e deixa o dono seguir o cadastro. Na fase 2 o botão passa a aceitar o print.
- **D-09:** `store_ifood_plan` guarda **histórico**, com uma linha por plano e a data em que passou a valer (`valid_from_date`). Mudar de plano cria uma linha nova e não sobrescreve a anterior.
  - Motivo: a regra 2 da fase 3 compara cada pedido com o plano vigente na data do pedido. — **Reversibility:** one-way — trocar por "só o plano atual" depois perderia o histórico e exigiria migration.

### Ambientes e infraestrutura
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

### Entrada, landing e pós-cadastro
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

### Git e entregas
- **D-21:** O trabalho é feito na branch `development`; a `main` é produção. Os commits seguem Conventional Commits, pequenos e padronizados (`feat:`, `fix:`, `test:`, `chore:`, `docs:`, com escopo quando ajudar), para facilitar a revisão.
- **D-22:** `CLAUDE.md` e `.claude/` não são versionados (gitignore global do dono, decisão mantida). O `.gitignore` do projeto não deve reabri-los.

### Claude's Discretion
- O framework do `apps/site` (Astro é a sugestão) e se ele compartilha os tokens do tema café com `apps/web` por um pacote (ex.: `packages/brand-tokens`) ou por um arquivo CSS gerado.
- Os nomes exatos das rotas de configuração da loja, desde que sigam `/api/v1/...`, a anti-IDOR e o CSRF.
- A ferramenta de lint e format (ESLint + Prettier ou Biome), desde que rode na CI.
- A organização das plans e waves da fase, que é grande. O planner pode dividir em plans paralelos, por exemplo: fundação e CI → banco e RLS → auth BFF → onboarding e telas → landing → deploy de dev.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Regras do projeto e skills (obrigatórias)
- `CLAUDE.md` — regras de código (funções de 4 a 20 linhas, tipos explícitos, testes, injeção de dependência), mapa do repositório e memória viva
- `.claude/skills/seguranca/SKILL.md` — §0 (superfícies do Audry, headers, CSP, segredos), §2 (sessão), §9 (protocolo de revisão obrigatório antes de dar como pronto). Prevalece em conflito
- `.claude/skills/backend/SKILL.md` — §0 (Hono, Zod `.strict()`, BFF, CSRF, rate limiting, config por `env`, estrutura `modules/<modulo>/{http,application,domain,infra}`)
- `.claude/skills/database/SKILL.md` — §0 (migrations, `store_id`, `private.is_store_member`, papéis `audry_app`/`audry_migrator`, dinheiro e percentuais)
- `.claude/skills/frontend/SKILL.md` — §0 (tokens café, Tailwind sem valores arbitrários, TanStack Query, `api-client.ts`, estrutura de pastas, mensagens em `messages.ts`)
- `.ai/memory/org/arquitetura.md` — regras globais (somente leitura)

### Produto e bloco
- `docs/funcionalidades/01-conta-e-loja.md` — regras, telas, execução por camada e critérios de aceite do bloco 01 (inclui a atenção sobre o OAuth no PWA do iPhone)
- `docs/funcionalidades/08-pwa.md` — manifesto e tema (cor `#7A5135`, fundo `#FBF7F2`) para a casca do app desta fase
- `docs/funcionalidades/11-manual-do-usuario.md` — artigos 1, 2 e 3; prints com dados fictícios
- `docs/funcionalidades/modelo-de-dados.md` — mapa de tabelas e convenções
- `docs/funcionalidades/07-assinatura-e-planos.md` — preços e garantia exibidos na landing
- `docs/produto/audry-produto.md` — visão, módulos e linguagem para a landing
- `docs/pesquisa/relatorio-dores-e-validacao.md` — dores reais, base para os textos de venda

### Arquitetura e segurança
- `docs/decisoes/ADR-001-banco-e-hospedagem.md` — stack, modelo multitenant e o **adendo BFF** (Hyperdrive, `audry_app` sem `BYPASSRLS`, Data API desligada)
- `docs/seguranca/seguranca-supabase.md` — checklist obrigatório (chaves, RLS, Auth, Storage, operação)

### Design
- `docs/design/identidade-visual.md` — tokens do tema café, tipografia Plus Jakarta Sans e princípios de tela
- Protótipo: https://claude.ai/artifact/XmkGhtXGHfgWmqT1R1yjt3 — telas `Conectar` e `Web 0` (cadastro) e referência visual para as animações da landing

### Planejamento
- `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md` (FUND, SITE, CONTA), `.planning/ROADMAP.md` (Phase 1)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Ainda não existe código de aplicação: o repositório só tem `docs/`, `.gitignore` e `.planning/`. Tudo nesta fase é novo.
- `docs/manual/README.md` já define o formato dos artigos (um por arquivo, imagens em `docs/manual/img/`).

### Established Patterns
- As convenções vêm das skills (seção 0) e do `CLAUDE.md`, e não de código existente.
- O `.gitignore` já ignora `node_modules/`, `dist/`, `.wrangler/`, `.env*` (exceto `.env.example`) e `.dev.vars`.

### Integration Points
- O Supabase Auth (Google e OTP por e-mail) é acessado só pelo Worker. O front fala só com `/api/v1`.
- O Postgres é acessado só por `packages/db`, via Hyperdrive no Worker e via Supabase local em dev e na CI.
- O ambiente de dev fica em `*.workers.dev` até existir domínio.

</code_context>

<specifics>
## Specific Ideas

- Landing: botão "Entrar" no canto superior direito; "prints interativos" = animações em HTML/CSS mostrando como o sistema funciona (o saldo positivo aparecendo, o valor achado subindo), e não uma demo.
- A landing é para **vender de fato** o app e criar familiaridade com as telas antes do cadastro.
- Linguagem do dono, nunca do sistema ("Repasse veio menor", e não "Divergência de settlement").
- Uma pergunta e um botão principal por tela; o número vem antes do texto; toda estimativa leva "estimado" e "Está certo?".

</specifics>

<deferred>
## Deferred Ideas

- Troca das animações da landing pelas telas reais do app: SITE-05, fase 9.
- Domínio próprio (`app.<dominio>` e domínio raiz) e SMTP próprio de produção: antes do lançamento.
- O valor da comissão de referência de cada plano do iFood precisa ser confirmado com uma fonte oficial antes da produção.

</deferred>

---

*Phase: 01-fundacao-conta-e-loja*
*Context gathered: 2026-12-11*
