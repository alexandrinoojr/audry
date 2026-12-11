---
phase: "1"
slug: "funda-o-conta-e-loja"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-11"
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Fonte: `01-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (`test.projects` na raiz) + Testing Library (web) + `@lhci/cli` (site) |
| **Config file** | none — Wave 0 installs (`vitest.config.ts` na raiz e um por pacote) |
| **Quick run command** | `pnpm --filter <pacote tocado> test` |
| **Full suite command** | `pnpm test` (unit) e `pnpm test:db` (integração com `supabase start`; `REQUIRE_DB_TESTS=1` na CI) |
| **Estimated runtime** | ~60 seconds (unit) · ~120 seconds (db) |

---

## Sampling Rate

- **After every task commit:** Run `pnpm --filter <pacote tocado> test` (+ `pnpm lint` se mudou formato)
- **After every plan wave:** Run `pnpm test && pnpm typecheck && pnpm lint` (+ `pnpm test:db` se tocou `supabase/` ou `packages/db`)
- **Before `/gsd-verify-work`:** CI completa verde na `development`, roteiro de UAT em aparelho (Android, iPhone Safari, iPhone PWA) e protocolo `seguranca` §9 declarado
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Req ID | Behavior | Test Type | Automated Command | File Exists | Status |
|--------|----------|-----------|-------------------|-------------|--------|
| FUND-01 | `pnpm test` executa os 4 projetos | integration | `pnpm test` + `tests/workspace/projects.test.ts` | ❌ W0 | ⬜ pending |
| FUND-02 | CI com lint, typecheck, testes, gitleaks, banco + isolamento | static + manual | teste que lê `.github/workflows/ci.yml` (5 jobs, eventos `development`/`main`) + primeira execução verde | ❌ W0 | ⬜ pending |
| FUND-03 | Commit com segredo bloqueado | integration | `pnpm test -- tests/hooks/gitleaks-hook.test.ts` + checkpoint humano | ❌ W0 | ⬜ pending |
| FUND-04 | Variável ausente derruba a API | unit | `pnpm --filter @audry/api test -- config` | ❌ W0 | ⬜ pending |
| FUND-05 | Headers e `no-store` em `/api/*`; CSP do app | unit + static | `pnpm --filter @audry/api test -- security-headers` e `pnpm --filter @audry/web test -- headers-file` | ❌ W0 | ⬜ pending |
| SITE-01 | Seções e "Entrar" no canto superior direito | unit (build) + manual | `pnpm --filter @audry/site test` | ❌ W0 | ⬜ pending |
| SITE-02 | Animações CSS com `prefers-reduced-motion`, sem inline | static | `pnpm --filter @audry/site test -- csp-lint animations` | ❌ W0 | ⬜ pending |
| SITE-03 | Planos e textos em arquivo de conteúdo, aprovados pelo dono | unit + manual | `pnpm --filter @audry/site test -- content` + `checkpoint:human-verify` (D-17) | ❌ W0 | ⬜ pending |
| SITE-04 | SEO básico e Lighthouse ≥ 90 | static + e2e | `pnpm --filter @audry/site test -- seo` e `pnpm --filter @audry/site lhci` | ❌ W0 | ⬜ pending |
| CONTA-01 | Google até o passo 1 em ≤ 2 toques | unit + manual em aparelho | `pnpm --filter @audry/api test -- google-start callback` + UAT Android/iPhone/PWA | ❌ W0 | ⬜ pending |
| CONTA-02 | Link mágico 1 h, resposta genérica, 5/h | unit | `pnpm --filter @audry/api test -- magic-link` | ❌ W0 | ⬜ pending |
| CONTA-03 | Google + link mágico = mesma conta | integration + spike manual | `pnpm test:db -- profiles` + roteiro em `audry-dev` | ❌ W0 | ⬜ pending |
| CONTA-04 | Cookies, CSRF, Origin, refresh com rotação | unit | `pnpm --filter @audry/api test -- session csrf origin refresh` | ❌ W0 | ⬜ pending |
| CONTA-05 | Logout no servidor e cache limpo | unit + web | `pnpm --filter @audry/api test -- logout` e `pnpm --filter @audry/web test -- logout` | ❌ W0 | ⬜ pending |
| CONTA-06 | Onboarding em uma transação | integration + unit | `pnpm test:db -- onboarding` | ❌ W0 | ⬜ pending |
| CONTA-07 | Plano do iFood com comissão de referência e histórico | unit + integration | `pnpm --filter @audry/api test -- ifood-plan` e `pnpm test:db -- store-ifood-plans` | ❌ W0 | ⬜ pending |
| CONTA-08 | Promoções no cadastro e em "Minha loja" | unit + integration | `pnpm --filter @audry/api test -- campaigns` e `pnpm test:db -- store-campaigns` | ❌ W0 | ⬜ pending |
| CONTA-12 | RLS em 100% das tabelas; 404 em ID alheio; teste A→B | integration | `pnpm test:db -- isolation rls-catalog` e `pnpm --filter @audry/api test -- idor` | ❌ W0 | ⬜ pending |
| Manual 1–3 | Artigos 1, 2 e 3 existem | static | `pnpm test -- tests/docs/manual-articles.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky* — o planner mapeia cada linha para o Task ID (`1-NN-NN`) e a ameaça (`T-1-NN`).

---

## Wave 0 Requirements

- [ ] `vitest.config.ts` (raiz e por pacote), `tsconfig.base.json`, `biome.json`, `pnpm-workspace.yaml`
- [ ] `packages/db/test/helpers/` (`asUser`, `seedTwoStores`, cliente admin) e `tests/hooks/gitleaks-hook.test.ts`
- [ ] `apps/api/test/fakes/` (`FakeAuthGateway`, `InMemoryRateLimitStore`, `FakeClock`, `FakeDbClient`)
- [ ] `scripts/csp-lint.mjs` e o teste do site
- [ ] Instalação do Vitest e dependências (após o checkpoint de dependências)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Login Google e retorno ao app em aparelho real | CONTA-01 | Comportamento do PWA no iPhone só se prova no aparelho | Android Chrome, iPhone Safari e iPhone PWA instalado: entrar com Google e chegar ao passo 1 em ≤ 2 toques |
| Mesma conta por Google e link mágico | CONTA-03 | Vinculação de identidade depende do projeto `audry-dev` | Entrar pelos dois métodos, nas duas ordens, e conferir a mesma loja |
| Commit com segredo bloqueado na máquina do dono | FUND-03 | Hook global do dono (`core.hooksPath`) | Tentar commitar um segredo de teste e ver o bloqueio |
| Textos da landing aprovados | SITE-03 | Aprovação do dono (D-17) | Revisar `content/site.ts` no checkpoint |
| Prints fictícios do manual | Manual 1–3 | Revisão visual | Conferir que nenhum print tem dado real |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
