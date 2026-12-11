---
phase: 01-funda-o-conta-e-loja
plan: 04
subsystem: site
tags: [astro, tailwind, brand-tokens, landing, csp, seo, vitest, pnpm-wasm32]
status: complete

# Dependency graph
requires:
  - phase: 01-02
    provides: lockfile e toolchain (astro, @astrojs/sitemap, tailwindcss, @tailwindcss/vite, jsdom aprovados), Biome, gitleaks no pre-commit
provides:
  - "packages/brand-tokens: tokens.css (@theme static, namespaces zerados, cores da skill frontend, --color-error-text/--color-error-border, spacing fechado + 11, text-*, radius md..2xl, container md/xl/3xl/5xl, shadow-overlay, pb-safe), colorValues, mascot-light.svg, mascot-dark.svg"
  - "apps/site: parseSiteBuildEnv (falha fechado), edgeFiles/buildHeadersFile/buildRobotsFile, siteContent (todos os textos, planos, FAQ e exemplos fictícios), BaseLayout, 13 seções + Logo, ButtonLink, SiteSection, SiteIcon, MockupFigure, StatusBadge"
  - "apps/site/src/lib: formatWholeReais, formatReaisWithCents, formatSignedReais, sumCents, barWidthClass, SITE_ICON_PATHS"
  - "scripts/csp-lint.mjs (findCspProblems, lintDist, runCspLint) e script test:dist do site"
  - "pnpm-workspace.yaml: supportedArchitectures (cpu current + wasm32) e ignoredOptionalDependencies para os outros fallbacks wasm32"
affects: [01-05 (CI roda build do site + csp-lint + test:dist), 01-07 (animações A1-A3, site.js, og.png, Lighthouse e aprovação do texto pelo dono), apps/web (usa os mesmos tokens)]

# Tech tracking
tech-stack:
  added:
    - "@astrojs/compiler-binding-wasm32-wasi@0.6.0 e runtime WASM (@napi-rs/wasm-runtime@1.3.0, @emnapi/core|runtime@2.0.0-beta.3, @emnapi/wasi-threads@2.2.0, @tybys/wasm-util@0.10.5), aprovados pelo dono"
  patterns:
    - "Todo texto e preço da landing vem de apps/site/src/content/site.ts (as const satisfies SiteContent)"
    - "Exemplos desenhados: MockupFigure com desenho aria-hidden, resumo sr-only e legenda 'Exemplo com dados fictícios'; o estado final é o HTML padrão"
    - "Larguras de barra por classe em quintos (barWidthClass), nunca style="
    - "_headers e robots.txt gerados no astro:build:done por ambiente; dev/local com noindex e Disallow"
    - "test-dist roda em jsdom com o caminho do dist resolvido no config (SITE_DIST_INDEX)"

key-files:
  created:
    - packages/brand-tokens/src/tokens.css
    - packages/brand-tokens/src/color-values.ts
    - packages/brand-tokens/assets/mascot-light.svg
    - packages/brand-tokens/assets/mascot-dark.svg
    - packages/brand-tokens/test/tokens.test.ts
    - apps/site/astro.config.mjs
    - apps/site/vitest.dist.config.ts
    - apps/site/src/build-env.ts
    - apps/site/integrations/edge-files.ts
    - apps/site/src/content/site.ts
    - apps/site/src/layouts/BaseLayout.astro
    - apps/site/src/pages/index.astro
    - apps/site/src/styles/site.css
    - apps/site/src/components/ (Logo, ButtonLink, SiteSection, SiteIcon, MockupFigure, StatusBadge, SiteHeader, HeroSection, PainSection, HowItWorksSection, FindingsSection, RecoverySection, ProfitSection, MobileAppSection, PlansSection, GuaranteeSection, FaqSection, FinalCallSection, SiteFooter)
    - apps/site/src/lib/ (format-money.ts, money-math.ts, bar-width.ts, site-icons.ts)
    - apps/site/test/ (site-content, build-env, edge-files, format-money, money-math, bar-width)
    - apps/site/test-dist/landing-structure.test.ts
    - scripts/csp-lint.mjs
    - tests/scripts/csp-lint.test.ts
  modified:
    - apps/site/package.json
    - biome.json
    - pnpm-workspace.yaml
    - pnpm-lock.yaml

key-decisions:
  - "Fallback WASM do compilador do Astro no Windows (Smart App Control bloqueia o binding nativo): só os 6 pacotes aprovados pelo dono; os outros fallbacks wasm32 ficam em ignoredOptionalDependencies"
  - "@tailwindcss/oxide-wasm32-wasi também entra em ignoredOptionalDependencies (o oxide nativo carrega; sem isso o cpu wasm32 puxava emnapi 1.x)"
  - "A landing tem 10 h2 (seções 3 a 12 do UI-SPEC), não 9 como o plano dizia; o teste de dist confere os 10 em ordem"
  - "Fundos alternam leite/cafe-com-leite a partir do hero; a garantia (soft fixo) leva borda em cima e embaixo para se separar dos planos (também soft)"

requirements-completed: [SITE-01, SITE-03, SITE-04]

# Metrics
duration: ~35min (sessão de continuação; a Tarefa 1 parte 1 foi feita antes)
completed: 2026-12-11
actuals:
  tokens: 23000
  tasks: 3
  commits: 8
plan_head_before: b2d852a99ecbcdaec53fc7bc29b71fd06e929d22
plan_head_after: d2462ac1b4bc9c8b5ae736b407e6c2b13b54cbf0
---

# Phase 1 Plan 04: Landing estática e tokens do tema café Summary

**Landing em Astro estático com as 13 seções do UI-SPEC. Textos, planos (R$ 0/59/99) e exemplos fictícios vêm de `site.ts`. A CSP não tem `unsafe-inline` e o `csp-lint` passa no `dist`. `_headers` e `robots.txt` saem por ambiente, e o tema café fica em `packages/brand-tokens` como fonte única do Tailwind 4.**

## Performance

- **Duration:** ~35 min nesta continuação
- **Completed:** 2026-12-11
- **Tasks:** 3/3
- **Files:** 56 alterados (somando brand-tokens, site, scripts, testes, workspace e lockfile)

## Accomplishments

- `packages/brand-tokens`: tokens do tema café com namespaces zerados. Nada fora da escala gera classe. A cor de erro está isolada em `--color-error-text` e `--color-error-border`. O pacote também traz o mascote em SVG e um teste de contraste WCAG.
- `apps/site`: cabeçalho com "Entrar" (`<a>` para `APP_URL/entrar`, 44 px, canto direito em todas as larguras), hero, dor, como funciona, achados, recuperação, lucro, app no celular, planos, garantia, FAQ (`details/summary` nativos, 48 px), chamada final e rodapé.
- SEO: título com 55 caracteres, descrição com até 155, canonical, Open Graph (`og:image` aponta para `/og.png`, que é criado na 01-07) e sitemap.
- Também foram conferidos no Edge headless (puppeteer-core do lhci, servidor de preview local):
  - Nenhuma largura (320, 768 e 1280 px) tem rolagem horizontal.
  - "Entrar" fica no topo à direita.
  - No celular, o Essencial aparece primeiro. Em `lg`, os planos viram 3 colunas.
  - O `summary` do FAQ tem 48 px de altura mínima e chega a 72 px quando o texto quebra linha em 320 px.

## Task Commits

1. **Tarefa 1, parte 1 (sessão anterior):** `0e8ccbc` feat(brand): add coffee theme tokens and mascot
2. **Desbloqueio da Tarefa 1 (aprovado pelo dono):** `12ec043` chore(repo): install wasm32 fallback for astro compiler on windows
3. **Tarefa 1, parte 2:** `eccfeec` feat(site): scaffold static landing with plans from content file
4. **Tarefa 2:** `902a840` feat(site): add landing sections with fictitious data
5. **Tarefa 3:** `d2462ac` test(site): cover content, build env and edge files

O contador do ledger mede 8 commits desde `b2d852a`. Três deles não são desta plan: `2509160`, `60623fa` e `7616fe0` (correção e docs do banco, feitos por outro agente ao mesmo tempo).

## Verification

- `pnpm --filter @audry/site build && node scripts/csp-lint.mjs apps/site/dist && pnpm --filter @audry/site test:dist`: verde (10/10 no dist).
- `pnpm test`: 27 arquivos, 238 passaram e 1 foi pulado (o teste de chmod só roda fora do Windows, pulo já existente).
- `pnpm test csp-lint apps/site`: 38/38.
- `pnpm lint`: verde.
- `pnpm typecheck`: site, brand-tokens, web, api, contracts e db passam. `packages/auditoria` ainda falha com TS5058 porque não tem `tsconfig.json`. Isso já estava registrado em `deferred-items.md` e pertence à plan 01-05.
- O conjunto de pacotes wasm32/emnapi/napi-rs/tybys em `node_modules/.pnpm`, depois da reinstalação limpa, é exatamente o aprovado: compiler-binding-wasm32-wasi 0.6.0, napi-rs/wasm-runtime 1.3.0 (uma cópia), emnapi core e runtime 2.0.0-beta.3, wasi-threads 2.2.0 e tybys/wasm-util 0.10.5. `xxhash-wasm` também aparece, mas é JS puro e já estava no lockfile.

## Decisions Made

Ver `key-decisions` no frontmatter.

## Deviations from Plan

### Aprovadas pelo dono

- Ficam mantidas as aprovações das plans anteriores: pnpm@12.17.0, wrangler 4.172.1, jsdom 31.1.0 e `trustPolicyExclude` só para `chromium-bidi@157.0.8090-0`.
- **Fallback WASM do Astro.** Commit `12ec043`. O Smart App Control bloqueia `@astrojs/compiler-binding-win32-x64-msvc`. O dono aprovou exatamente 6 pacotes. Foram acrescentados ao `pnpm-workspace.yaml` o `supportedArchitectures` e o `ignoredOptionalDependencies`, com comentário explicando o motivo. Depois disso, `node_modules` foi apagado e reinstalado do zero.

### Auto-fixed Issues

**1. [Rule 2 - Supply chain] `@tailwindcss/oxide-wasm32-wasi` também ignorado**
- **Found during:** desbloqueio da Tarefa 1
- **Issue:** com `cpu: wasm32`, o fallback wasm do oxide do Tailwind também seria instalado, levando junto o emnapi 1.x (fora dos 6 aprovados).
- **Fix:** o pacote entrou em `ignoredOptionalDependencies`. Isso só reduz o que é instalado. O oxide nativo carrega e o build passa.
- **Commit:** `12ec043`

**2. [Rule 1 - Bug] `test:dist` não achava o `dist` em jsdom**
- **Found during:** verificação da Tarefa 1
- **Issue:** no ambiente jsdom, `import.meta.url` não é `file://`. O teste procurava `/dist/index.html` e falhava mesmo com o build pronto.
- **Fix:** o caminho agora é resolvido em `vitest.dist.config.ts` (que roda em Node) e chega ao teste por `test.env.SITE_DIST_INDEX`. Registrado em `tool-quirks`.
- **Commit:** `eccfeec`

**3. [Rule 1 - Spec] 10 h2, não 9**
- O UI-SPEC lista 10 seções com h2 (da 3 à 12). O plano dizia 9. O teste confere os 10 títulos exatos, em ordem.

**4. [Rule 2 - CLAUDE.md] Testes para as funções novas**
- `formatReaisWithCents`, `formatSignedReais`, `sumCents` e `barWidthClass` ganharam testes próprios, além dos 4 arquivos que o plano pedia.

### TDD (Tarefa 3)

O código testado (build-env, edge-files, csp-lint e site.ts) já existia desde as Tarefas 1 e 2. Por isso os testes passaram na primeira execução e a fase RED não pôde ser observada. Nenhum teste revelou falha no código.

## Known Stubs

- **Mascote** (`packages/brand-tokens/assets/mascot-*.svg`, também usado como favicon): desenho provisório até o dono enviar a arte final.
- **Cor de erro** (`--color-error-text` e `--color-error-border` apontam para o cereja): decisão 11 do dono ainda pendente. A troca é feita em um lugar só.
- **`og:image` → `/og.png`**: o arquivo ainda não existe e é criado na plan 01-07, conforme o plano.
- **Textos de venda** em `site.ts`: rascunho para o dono aprovar na 01-07 (D-17).

Nenhum desses itens impede o objetivo desta plan: estrutura, planos vindos de `site.ts`, SEO básico e CSP.

## Deferred Issues

- `pnpm typecheck` da raiz falha só em `packages/auditoria` (sem `tsconfig.json`). Pertence à 01-05 e já está em `deferred-items.md`.
- Verificação humana da Tarefa 2 (preview em 320, 768 e 1280 px) fica para o fim da fase. Uma checagem automática equivalente em headless já passou (ver Accomplishments).
- O manual (`docs/manual/`) não foi alterado: a landing é página pública e não é tela do app. Lighthouse, `og.png` e animações ficam com a 01-07.

## Threat Flags

Nenhuma superfície nova além do threat model: a landing é estática, sem endpoint, formulário ou script.

## Self-Check: PASSED
