---
phase: 01-funda-o-conta-e-loja
plan: 10
subsystem: docs, site
status: complete
tags: [manual, astro, content-collections, adr, requirements, ops]
requires:
  - phase: 01-07
    provides: apps/site (Astro, BaseLayout, SiteHeader, CSP lint, test:dist)
provides:
  - docs/manual/01-primeiros-passos.md, 02-plano-do-ifood.md, 03-promocoes.md
  - /ajuda/SLUG pages in apps/site (collection 'manual' over docs/manual)
  - ADR-001 addendum "app e API no mesmo Worker"
  - docs/operacao/ambiente-de-dev.md (owner setup guide, names only)
affects: [01-11, 01-12, 01-13, 01-15, 01-16]
tech-stack:
  added: []
  patterns:
    - "Astro content layer glob loader reading docs/manual from the repo root (base '../../docs/manual', pattern NN-*.md, id = file name)"
    - "Article title and SEO description parsed from the Markdown (no frontmatter; strict empty schema)"
key-files:
  created:
    - docs/manual/01-primeiros-passos.md
    - docs/manual/02-plano-do-ifood.md
    - docs/manual/03-promocoes.md
    - tests/docs/manual-articles.test.ts
    - apps/site/src/content.config.ts
    - apps/site/src/layouts/ArticleLayout.astro
    - apps/site/src/pages/ajuda/[slug].astro
    - apps/site/src/lib/manual-article.ts
    - apps/site/src/styles/article.css
    - apps/site/test/manual-article.test.ts
    - apps/site/test-dist/help-pages.test.ts
    - docs/operacao/ambiente-de-dev.md
  modified:
    - docs/manual/README.md
    - apps/site/astro.config.mjs
    - apps/site/src/components/SiteHeader.astro
    - apps/site/src/styles/site.css
    - docs/decisoes/ADR-001-banco-e-hospedagem.md
    - docs/funcionalidades/modelo-de-dados.md
    - .planning/REQUIREMENTS.md
    - .planning/ROADMAP.md
key-decisions:
  - "Manual articles have no frontmatter: the page reads the title from the first '# ' and the description from the first paragraph; the collection schema is a strict empty object"
  - "Help pages reuse the landing header; its section anchors become '/#secao' outside the landing (SiteHeader sectionLinkBase prop)"
  - "Articles never link to each other by relative .md path (it would 404 on the site); they cite the other article by name"
  - "CONTA-04 wording: __Host- on the access cookie, __Secure- with restricted Path on the refresh cookie; CSRF is a session-bound HMAC header, not a cookie"
metrics:
  duration: ~45min
  completed: 2026-12-11
estimate:
  tokens: 75000
  tasks: 3
actuals:
  tokens: 21000   # chars/4 over the files this plan created or changed
  tasks: 3
  commits: 12     # measured; 6 are this plan's, the other 6 are from 01-05, 01-08 and 01-09 in parallel
plan_head_before: 5909977070f3d6ecdeefe74232258e756f9ac483
plan_head_after: 7537c1a
requirements-completed: []   # FUND-05 was already complete (wording updated); CONTA-04/07/08 not proven by this plan
---

# Phase 1 Plan 10: Manual 1-3, páginas /ajuda, adendo da ADR-001 e guia de setup do dono Summary

**Os artigos 1 a 3 do manual existem em `docs/manual/` na linguagem do dono e saem no site em `/ajuda/01-primeiros-passos`, `/ajuda/02-plano-do-ifood` e `/ajuda/03-promocoes` (coleção Astro sobre `docs/manual`, CSP limpa); a ADR-001 ganhou o adendo "app e API no mesmo Worker"; FUND-05, CONTA-04 e o critério 2 da ROADMAP dizem o que foi decidido; o modelo de dados usa `store_ifood_plans` e `store_campaign_weekdays`; e o dono tem um guia de setup do dev só com nomes de segredos.**

## Performance

- **Duration:** ~45 min de trabalho (com uma pausa por limite de uso no meio)
- **Tasks:** 3/3
- **Files:** 20 (12 criados, 8 alterados)

## Accomplishments

- **Tarefa 1 (tracer):** artigo 1 + coleção `manual` (`glob` em `../../docs/manual`, `NN-*.md`, README fora), `ArticleLayout` sobre a `BaseLayout` (CSP, canonical, "Entrar"), `pages/ajuda/[slug].astro`, `markdown.syntaxHighlight: false` e `passthroughImageService()`. Gate do tracer: `build` + `csp-lint` + `test:dist` verdes antes de expandir.
- **Tarefa 2:** artigos 2 (Básico x Entrega, onde olhar no Portal, comissão de referência "confira no contrato", "Não sei meu plano", editar em Minha loja, "Vale desde" sem apagar histórico) e 3 (4 tipos, R$ ou %, datas e dias opcionais, "Encerrar promoção" x "Remover promoção", "Não ativei nenhuma promoção"); README com a lista; testes ampliados para os 3.
- **Tarefa 3:** adendo da ADR-001 com (a) a (h) e as outras decisões da fase (nomes no plural, pnpm 12.17.0, compilador WASM do Astro no Windows, posicionamento do dono); linhas "Cloudflare Pages" marcadas "(substituído pelo adendo de 11/12/2026)"; FUND-05, CONTA-04 e critério 2 reescritos; `modelo-de-dados.md` com os nomes no plural; `docs/operacao/ambiente-de-dev.md`.
- Verificação: `pnpm test` 55 arquivos, 522 passando (1 pulado, herdado); `pnpm --filter @audry/site build`, `node scripts/csp-lint.mjs apps/site/dist` (4 HTML limpos) e `test:dist` (23 testes) verdes; `tsc` do site verde; `pnpm check:secrets` sem vazamento (68 commits).

## Task Commits

1. **Tarefa 1 (tracer):** `7ad0ee6` (docs(manual): add getting started article), `a999705` (feat(site): publish manual articles under /ajuda)
2. **Tarefa 2:** `6f49712` (docs(manual): add iFood plan and promotions articles)
3. **Tarefa 3:** `243040a` (docs(adr)), `8addc77` (docs: requirements, roadmap e modelo de dados), `7537c1a` (docs(ops))

Os outros 6 commits do intervalo (`dd59c97`, `9fdad1a`, `ec6145f`, `ca09b1d`, `81e4905`, `f088d0a`) são das plans 01-05, 01-08 e 01-09, feitos em paralelo.

## Decisions Made

- Artigo sem frontmatter: título do primeiro `# ` e descrição do primeiro parágrafo (`src/lib/manual-article.ts`), schema `z.strictObject({})`.
- O slug é o nome do arquivo (`generateId` com `articleSlugFromPath`), igual ao que o `help-articles.ts` do app vai usar.
- Estilo do corpo do artigo por elemento em `.manual-article` (arquivo `article.css` importado pelo `site.css`, com `@apply` dos tokens), porque o HTML do Markdown não tem classes e o projeto proíbe valores arbitrários.
- O teste estrutural lê os títulos da tabela do bloco 11 (fonte da verdade) em vez de repeti-los; o teste do `dist` lê os títulos dos próprios `.md`.
- Enquanto não há domínio próprio, o teste só aceita links relativos nos artigos (lista de hosts permitidos vazia, com comentário para incluir app e site depois).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Teste para função nova] Funções de leitura do artigo em módulo próprio com teste**
- **Found during:** Tarefa 1
- **Issue:** título e descrição precisam ser lidos do Markdown (o schema do Astro não vê o corpo). Lógica no `.astro` ficaria sem teste (CLAUDE.md: toda função nova tem teste).
- **Fix:** `apps/site/src/lib/manual-article.ts` (`readArticleTitle`, `readArticleDescription`, `articleSlugFromPath`) + `apps/site/test/manual-article.test.ts` (8 testes). Arquivos fora do `files_modified`.
- **Commit:** `a999705`

**2. [Rule 1 - Link quebrado] Âncoras do cabeçalho nas páginas /ajuda**
- **Found during:** Tarefa 1
- **Issue:** o `SiteHeader` da landing tem âncoras `#como-funciona`, `#planos` e `#perguntas`, que não existem nas páginas de artigo.
- **Fix:** prop opcional `sectionLinkBase` (`''` na landing, `'/'` nos artigos), sem mudar a landing; o `help-pages.test.ts` confere `/#secao`. `SiteHeader.astro` fora do `files_modified`.
- **Commit:** `a999705`

**3. [Rule 3 - Estilo] `article.css` + uma linha de `@import` no `site.css`**
- **Issue:** sem plugin de tipografia (nenhum pacote novo, T-01-SC) e sem valores arbitrários, o corpo do artigo precisava de estilo por elemento.
- **Fix:** `apps/site/src/styles/article.css` com `@apply` dos tokens, importado pelo `site.css` como o `animations.css`.
- **Commit:** `a999705`

**4. [Rule 1 - Fato] Redação de CONTA-04 sem "CSRF em cookie `__Host-`"**
- **Issue:** o plano pedia "(`__Host-` no acesso e no CSRF; ...)", mas o CSRF implementado (01-06) é um HMAC ligado à sessão enviado em header, sem cookie. Escrever "no CSRF" seria falso.
- **Fix:** CONTA-04 e o critério 2 dizem "(`__Host-` no acesso; `__Secure-` com `Path` restrito no refresh)"; a ADR explica o CSRF.
- **Commit:** `8addc77`

**5. [Processo] ROADMAP.md com alterações de outro executor**
- O `ROADMAP.md` já tinha mudanças não commitadas de outra plan (progresso da 01-05/01-08). Só a linha do critério 2 foi para o índice (blob montado a partir do HEAD), sem levar as mudanças alheias.

## Notas para o dono e para as próximas plans

- **Valores de terceiros (marcar como referência):** a diferença Básico (entrega da loja, comissão menor) x Entrega (entregadores do iFood, comissão maior) vem de fontes de terceiros (RESEARCH Pattern 13: Saipos, Bling). O artigo **não** cita percentuais: a comissão aparece "preenchida com um valor de referência" vindo da API.
- **Caminho no Portal não confirmado:** o artigo 2 diz "abra o menu e procure a área com os dados do seu contrato, chamada **Meu plano** ou parecida". Confirmar o caminho exato com um Portal real antes de publicar os prints (plan 01-16).
- **Textos que dependem das telas ainda em construção:** "Mudou de plano? Informe desde quando" e "Vale desde" (UI-SPEC E, marcado como recomendação) e o comportamento do "Não sei meu plano" abrindo o artigo em nova aba. Se a 01-12/01-13 mudar algum texto, o artigo muda junto (o teste confere alguns trechos).
- **Prints:** nenhum marcador de imagem vazio; os prints entram na 01-16. O teste já exige texto alternativo e arquivo existente para qualquer imagem nova.

## Deferred Issues

- `pnpm lint` da raiz falha só em arquivos de outra plan em andamento (01-09): `apps/web/test/api-client.test.ts` (formatação) e `scripts/lib/cdp-browser.mjs` (não rastreado, formatação). `pnpm exec biome ci apps/site tests/docs` (arquivos desta plan) passa.

## Requisitos

- **FUND-05:** já estava completo; esta plan só atualizou a redação (app servido pelo Worker).
- **CONTA-04 (não marcado):** redação atualizada; a prova continua pendente da decisão do dono sobre o reuso de refresh (deferred-items da 01-06) e da parte do navegador.
- **CONTA-07 e CONTA-08 (não marcados):** os artigos 2 e 3 estão publicados, mas as telas e rotas do plano e das promoções são das plans 01-12/01-13.

## Revisão de segurança (skill `seguranca` §9)

- **Escopo:** páginas estáticas `/ajuda` geradas de Markdown do próprio repositório; documentação.
- **T-01-35 (dados pessoais e segredos):** artigos só com dados fictícios (Hamburgueria do Bairro); o teste proíbe e-mail fora de `example.com`, CPF, CNPJ, telefone e link externo. O guia de setup só tem nomes; `pnpm check:secrets` limpo.
- **T-01-36 (XSS/CSP):** Markdown do repositório; realce de código desligado; `csp-lint` limpo nos 4 HTML; o `_headers` com CSP `'self'` cobre `/*`, inclusive `/ajuda/*`.
- **T-01-SC:** nenhum pacote novo (`glob` e `passthroughImageService` vêm do `astro` aprovado).
- **Riscos remanescentes:** nenhum novo.

## Manual do usuário

Artigos 1, 2 e 3 criados (é a entrega desta plan).

## Self-Check: PASSED

- Arquivos: os 12 criados existem (`docs/manual/01..03`, `tests/docs/manual-articles.test.ts`, `content.config.ts`, `ArticleLayout.astro`, `pages/ajuda/[slug].astro`, `manual-article.ts`, `article.css`, `test/manual-article.test.ts`, `test-dist/help-pages.test.ts`, `docs/operacao/ambiente-de-dev.md`).
- Commits: `7ad0ee6`, `a999705`, `6f49712`, `243040a`, `8addc77`, `7537c1a` estão no histórico de `HEAD`.
