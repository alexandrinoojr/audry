---
phase: 01-funda-o-conta-e-loja
plan: 07
subsystem: site
tags: [astro, css-animations, prefers-reduced-motion, csp, open-graph, lighthouse, landing-copy]
status: complete

# Dependency graph
requires:
  - phase: 01-04
    provides: "apps/site estático, siteContent, MockupFigure/StatusBadge, tokens café, csp-lint e test:dist"
provides:
  - "Animações A1 (valor achado sobe até R$ 1.558), A2 (Contestado vira Recuperado) e A3 (barras de lucro por canal) em HTML/CSS, com estado final no HTML"
  - "apps/site/public/site.js (1.792 bytes, // @ts-check, só textContent): IntersectionObserver marca data-play uma vez e conta o número em 1.200 ms"
  - "apps/site/src/styles/animations.css: todo @keyframes e toda animation sob @media (prefers-reduced-motion: no-preference), sem infinite, ≤ 3 s"
  - "Mockups PhoneFrame, FoundAmountMockup, RecoveredMockup, ProfitMockup"
  - "apps/site/public/og.png 1200×630 (og-card.html com tokens café, R$ 1.558 e a frase do h1)"
  - "scripts/render-png.mjs + scripts/lib/find-browser.mjs (findChromiumBrowser: CHROME_PATH, Edge/Chrome no Windows, google-chrome/chromium no Linux), reaproveitados nas plans 01-09 e 01-14"
  - "apps/site/lighthouserc.json: desempenho e acessibilidade ≥ 0,9 (mediana de 3 execuções)"
  - "Textos de venda aprovados pelo dono (D-17), com o posicionamento ampliado para a operação de delivery inteira"
affects: [01-05 (CI: build do site + csp-lint + test:dist + lhci), 01-09 (driver de navegador usa find-browser), 01-14 (ícones do PWA usam render-png), 01-15 (publicação da landing), phase 9 (SITE-05: animações viram as telas reais)]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Estado final por padrão: o HTML já traz o número final e os dois selos; a animação só toca com data-play e sem movimento reduzido"
    - "Movimento só por transform/opacity sob prefers-reduced-motion: no-preference; larguras de barra continuam por classe (nunca style=)"
    - "Script próprio externo (<script is:inline src=/site.js defer>), sem inline, conferido pelo csp-lint no dist"
    - "Imagem OG gerada de HTML com navegador headless (render-png), sem dependência nova"

key-files:
  created:
    - apps/site/src/components/mockups/PhoneFrame.astro
    - apps/site/src/components/mockups/FoundAmountMockup.astro
    - apps/site/src/components/mockups/RecoveredMockup.astro
    - apps/site/src/components/mockups/ProfitMockup.astro
    - apps/site/src/styles/animations.css
    - apps/site/public/site.js
    - apps/site/public/og.png
    - apps/site/og/og-card.html
    - apps/site/lighthouserc.json
    - apps/site/test/animations.test.ts
    - apps/site/test/site-script.test.ts
    - apps/site/test/og-card.test.ts
    - scripts/render-png.mjs
    - scripts/lib/find-browser.mjs
    - tests/scripts/render-png.test.ts
  modified:
    - apps/site/src/components/HeroSection.astro
    - apps/site/src/components/FindingsSection.astro
    - apps/site/src/components/RecoverySection.astro
    - apps/site/src/components/ProfitSection.astro
    - apps/site/src/components/MockupFigure.astro
    - apps/site/src/components/StatusBadge.astro
    - apps/site/src/layouts/BaseLayout.astro
    - apps/site/src/styles/site.css
    - apps/site/src/content/site.ts
    - apps/site/test/site-content.test.ts
    - apps/site/test-dist/landing-structure.test.ts

key-decisions:
  - "Posicionamento ampliado (dono, 2026-12-11): a landing fala do dinheiro que a operação de delivery perde em iFood, WhatsApp e balcão, prato por prato, e não só do repasse do iFood. O h1, a garantia, o selo Mais escolhido e o og.png ficam como estão"
  - "Garantia mantida exatamente como está, por decisão do dono (ele quer o texto agressivo)"
  - "Teto da meta description subiu de 155 (UI-SPEC) para 160 caracteres e o FAQ passou de 6 a 8 para 6 a 9 itens, porque o dono aprovou palavra por palavra uma descrição de 158 caracteres e uma 9ª pergunta"

requirements-completed: [SITE-02, SITE-03, SITE-04]

# Metrics
duration: ~40min (12:36 a 13:15, incluindo a espera pela aprovação do dono)
completed: 2026-12-11
actuals:
  tokens: 16300   # chars/4 sobre o diff realizado da plan (65.177 caracteres)
  tasks: 3
  commits: 4      # commits da plan: 2b8ef59, ac0bb27, e03eaed, 152cca7
plan_head_before: 2edf83d4df809d89b4cc6a518e9ba5b354582798
plan_head_after: 152cca7
---

# Phase 1 Plan 07: Animações da landing, OG e aprovação dos textos Summary

**Animações A1, A2 e A3 em CSS puro com estado final no HTML, `site.js` de 1.792 bytes que conta R$ 1.558, imagem Open Graph 1200×630 gerada por Edge headless, Lighthouse 100/100 em desempenho e acessibilidade, e textos de venda aprovados pelo dono com o posicionamento ampliado para a operação de delivery inteira.**

## Performance

- **Duração:** ~40 min de relógio (inclui a espera pela aprovação do dono)
- **Início:** 2026-12-11T12:36-03:00 (base 2edf83d)
- **Fim:** 2026-12-11T13:15-03:00
- **Tarefas:** 3 (tracer A1, A2+A3 e OG/Lighthouse, aprovação do dono)
- **Arquivos:** 27 alterados (15 criados, 11 modificados, mais o og.png)

## Realizações

- **A1 (tracer):** "A Audry achou" com R$ 1.558 já no HTML (`data-value="1558"`); no hero toca ao carregar e na seção Achados toca quando entra na tela. As três linhas entram com 200 ms de intervalo depois da contagem de 1.200 ms.
- **A2:** o achado "Cobraram mais que o seu plano, R$ 612" troca "Contestado" por "Recuperado" depois de 1,2 s. Os dois selos estão no HTML, e o estado final é "Recuperado".
- **A3:** as barras de lucro por canal crescem com `transform` (800 ms, escalonadas). As larguras continuam por classe, e o prejuízo do X-Bacon no iFood aparece em destaque.
- **Contrato de movimento:** todo `@keyframes` está sob `prefers-reduced-motion: no-preference`, sem `infinite` e com no máximo 3 s. Sem JS, sem `IntersectionObserver` ou com movimento reduzido, nada se mexe e o estado final fica visível. Testes: `animations.test.ts` (lê o CSS) e `site-script.test.ts` (jsdom com `FakeIntersectionObserver` nomeado).
- **OG e Lighthouse:** `og.png` 1200×630 com tokens café; `render-png.mjs` usa um perfil temporário e falha com mensagem clara se não houver navegador; `lighthouserc.json` exige ≥ 0,9.
- **Aprovação do dono (D-17):** os textos foram aprovados em 2026-12-11 com 4 trocas, aplicadas palavra por palavra (veja abaixo).

## Commits das tarefas

1. **Tarefa 1 (tracer): A1 no hero e em Achados**: `2b8ef59` (feat)
2. **Tarefa 2a: A2 e A3**: `ac0bb27` (feat)
3. **Tarefa 2b: imagem OG, render-png e orçamento do Lighthouse**: `e03eaed` (feat)
4. **Tarefa 3: aprovação do dono, com as 4 trocas de texto**: `152cca7` (feat)

**Metadados da plan:** commit `docs(01-07): complete landing animations plan`

Observação sobre a contagem: `git rev-list --count 2edf83d..152cca7` dá 11, porque os commits das plans 01-06 e 01-08, feitas em paralelo no mesmo branch, estão no meio. Os 4 acima são os únicos commits desta plan (`git log 2edf83d..HEAD -- apps/site scripts/render-png.mjs scripts/lib tests/scripts/render-png.test.ts`).

## Aprovação do dono (D-17), 2026-12-11

O dono aprovou os textos de venda. Ficam como estão: o h1 ("Descubra quanto o iFood ficou devendo à sua loja."), o texto da garantia (ele quer o tom agressivo), o selo "Mais escolhido" e o `og.png`. Ele pediu para ampliar o posicionamento além do iFood, para os gargalos da operação de delivery como um todo (WhatsApp, balcão, pratos), e aprovou exatamente estas 4 trocas em `apps/site/src/content/site.ts`:

1. **Texto de apoio do hero:** "A Audry confere cada repasse do iFood, acha o que foi cobrado a mais e mostra como pedir de volta. E junta iFood, WhatsApp e balcão para mostrar onde a sua operação está perdendo dinheiro."
2. **Seção de lucro:** título "Onde a sua operação perde dinheiro, prato por prato e canal por canal." e texto "Junte iFood, WhatsApp e balcão e veja o que sobra depois de comissão, taxa, ingrediente e embalagem. A Audry mostra quais pratos e canais estão segurando o seu lucro."
3. **Nova pergunta no FAQ** (logo depois de "Preciso de computador ou de planilha?"): "Vendo pouco pelo iFood. A Audry serve para mim?" Resposta: "Serve. No iFood, a Audry acha o dinheiro cobrado a mais. No WhatsApp e no balcão, ela mostra quanto sobra em cada venda e aponta onde a sua operação de delivery está perdendo dinheiro."
4. **Meta description (SEO e Open Graph):** "A Audry confere os repasses do iFood, acha o que foi cobrado a mais e mostra onde a sua operação de delivery perde dinheiro. Teste 15 dias grátis, sem cartão."

Verificação depois das trocas: `pnpm --filter @audry/site build` ok; `node scripts/csp-lint.mjs apps/site/dist` saiu com 0; `test:dist` 10/10; `pnpm test` 44 arquivos, 382 passaram e 1 foi pulado; `biome ci apps/site` e `tsc` do site limpos; `lhci` (CHROME_PATH = Edge) com desempenho 1,0 e acessibilidade 1,0 nas 3 execuções.

## Desvios do plano

### Corrigidos automaticamente

**1. [Regra 1: teste versus decisão do dono] Limites do UI-SPEC ajustados às trocas aprovadas**
- **Encontrado na:** Tarefa 3
- **Problema:** a meta description aprovada tem 158 caracteres (o UI-SPEC e os testes pediam ≤ 155), e a nova pergunta leva o FAQ a 9 itens (o UI-SPEC e os testes pediam de 6 a 8). O dono mandou aplicar o texto palavra por palavra.
- **Correção:** o texto foi mantido exatamente como aprovado. Em `site-content.test.ts` e `landing-structure.test.ts`, o teto passou para 160 caracteres e 9 itens, com um comentário citando a aprovação de 2026-12-11. Na prática, 158 caracteres continuam dentro do que os buscadores mostram. O `01-UI-SPEC.md` não foi editado, então para quem lê o UI-SPEC esta SUMMARY é a referência da mudança.
- **Arquivos:** apps/site/test/site-content.test.ts, apps/site/test-dist/landing-structure.test.ts
- **Commit:** 152cca7

**2. [Correção de rastreio] SITE-01 voltou para Pendente**
- O REQUIREMENTS.md marcava SITE-01 como completo, mas o requisito inclui o botão "Entrar" levando ao login com Google ou link mágico, e essa tela ainda não existe (plans seguintes da fase). O gsd-tools não tem comando para desmarcar um requisito só (`requirements` só aceita `mark-complete`, `ready-ids` e `revert-phase`, que reverteria a fase toda). Por isso o REQUIREMENTS.md foi editado à mão, no mínimo necessário: a caixa `[x]` virou `[ ]` e a linha de rastreio passou de Complete para Pending.

## Problemas encontrados

- `pnpm lint` (biome ci na raiz) falha só em `apps/api/test/rate-limit.test.ts` e `apps/api/test/sliding-window.test.ts`, de formatação. São arquivos em andamento da plan 01-08 (executor paralelo), fora do escopo desta plan. `biome ci apps/site` passa limpo.
- A categoria SEO do Lighthouse local dá 0,69 só porque `is-crawlable` falha. É o esperado: o build sem URL de produção gera `noindex` de propósito (build-env da 01-04). Essa categoria não entra nas asserções; o build de produção não leva `noindex`.

## Exemplos fictícios conhecidos

Todos os mockups usam a loja fictícia "Hamburgueria do Bairro" com a legenda "Exemplo com dados fictícios" (SITE-02 pede isso). A plan SITE-05 (fase 9) troca esses mockups pelas telas reais. Não há stub que impeça o objetivo da plan.

## Prontidão para a próxima fase

- A landing está completa, com textos aprovados, e pode ser publicada na 01-15.
- SITE-01 só fecha quando a tela de login atrás de "Entrar" existir.
- `find-browser.mjs` e `render-png.mjs` estão prontos para a 01-09 (driver de navegador) e a 01-14 (ícones do PWA).

## Self-Check: PASSED
