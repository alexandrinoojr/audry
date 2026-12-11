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

| Req ID | Behavior | Test Type | Automated Command | Task ID | Threat Ref | File Exists | Status |
|--------|----------|-----------|-------------------|---------|------------|-------------|--------|
| FUND-01 | `pnpm test` executa os 4 projetos | integration | `pnpm test` + `tests/workspace/projects.test.ts` | 01-01-T1, 01-02-T1, 01-05-T1 | T-01-01, T-01-02 | ❌ W0 | ⬜ pending |
| FUND-02 | CI com lint, typecheck, testes, gitleaks, banco + isolamento | static + manual | `pnpm test -- tests/workspace/ci-workflow.test.ts` + primeira execução verde | 01-05-T2 | T-01-14, T-01-15 | ❌ W0 | ⬜ pending |
| FUND-03 | Commit com segredo bloqueado | integration | `pnpm test -- tests/hooks/gitleaks-hook.test.ts` + roteiro `FUND-03` | 01-02-T3, 01-16-T2 | T-01-06 | ❌ W0 | ⬜ pending |
| FUND-04 | Variável ausente derruba a API | unit | `pnpm --filter @audry/api test -- config` | 01-02-T2 | T-01-03, T-01-04 | ❌ W0 | ⬜ pending |
| FUND-05 | Headers e `no-store` em `/api/*`; CSP do app; Worker único | unit + smoke | `pnpm --filter @audry/api test -- security-headers` + `pnpm smoke:local` + `node scripts/smoke-remote.mjs --from-config` | 01-02-T1, 01-10-T3, 01-15-T1, 01-15-T3 | T-01-05, T-01-54 | ❌ W0 | ⬜ pending |
| SITE-01 | Seções e "Entrar" no canto superior direito | unit (build) + manual | `pnpm --filter @audry/site test` e `test:dist` | 01-04-T1, 01-04-T2 | T-01-12 | ❌ W0 | ⬜ pending |
| SITE-02 | Animações CSS com `prefers-reduced-motion`, sem inline | static | `pnpm --filter @audry/site test` + `node scripts/csp-lint.mjs apps/site/dist` | 01-07-T1, 01-07-T2 | T-01-23, T-01-24 | ❌ W0 | ⬜ pending |
| SITE-03 | Planos e textos em arquivo de conteúdo, aprovados pelo dono | unit + manual | `pnpm --filter @audry/site test` + checkpoint D-17 | 01-04-T3, 01-07-T3 | T-01-12 | ❌ W0 | ⬜ pending |
| SITE-04 | SEO básico e Lighthouse ≥ 90 | static + e2e | `pnpm --filter @audry/site test:dist` e `pnpm --filter @audry/site lhci` | 01-04-T3, 01-07-T2 | T-01-13 | ❌ W0 | ⬜ pending |
| CONTA-01 | Google e código do e-mail até o passo 1 | unit + smoke + manual em aparelho | `pnpm --filter @audry/api test -- oauth` + `pnpm smoke:local --flow web-login` + roteiro `CONTA-01-*` | 01-08-T2, 01-09-T1, 01-09-T2, 01-11-T1, 01-14-T3, 01-16-T2 | T-01-25, T-01-26, T-01-32 | ❌ W0 | ⬜ pending |
| CONTA-02 | Link mágico 1 h, resposta genérica, 5/h | unit + smoke | `pnpm --filter @audry/api test -- magic-link` + `pnpm smoke:local --flow auth` | 01-03-T3, 01-06-T1, 01-08-T1, 01-08-T3, 01-09-T2 | T-01-21, T-01-27, T-01-28, T-01-29, T-01-30, T-01-34 | ❌ W0 | ⬜ pending |
| CONTA-03 | Google + link mágico = mesma conta | integration + manual | `pnpm test:db` (perfil idempotente) + roteiro `CONTA-03` em `audry-dev` | 01-03-T2, 01-16-T2 | T-01-08 | ❌ W0 | ⬜ pending |
| CONTA-04 | Cookies, CSRF, Origin, refresh com rotação | unit + smoke | `pnpm --filter @audry/api test` (session, csrf, origin, refresh) + `pnpm smoke:local --flow auth` | 01-06-T1, 01-06-T2, 01-06-T3, 01-10-T3 | T-01-16, T-01-17, T-01-18, T-01-19, T-01-20, T-01-22, T-01-31 | ❌ W0 | ⬜ pending |
| CONTA-05 | Logout no servidor e cache limpo | unit + web + manual | `pnpm --filter @audry/api test -- logout` e `pnpm --filter @audry/web test -- logout app-shell` | 01-06-T2, 01-09-T3, 01-14-T2, 01-16-T2 | T-01-19, T-01-49 | ❌ W0 | ⬜ pending |
| CONTA-06 | Onboarding em uma transação, 3 passos | integration + smoke | `pnpm test:db` (onboarding) + `pnpm smoke:local --flow onboarding` | 01-03-T2, 01-11-T1, 01-11-T3, 01-13-T1 | T-01-11, T-01-38, T-01-39 | ❌ W0 | ⬜ pending |
| CONTA-07 | Plano do iFood com comissão de referência e histórico | unit + integration + smoke | `pnpm --filter @audry/api test -- plan-validity ifood-plan-routes` + `pnpm test:db` + `pnpm smoke:local --flow plan` | 01-12-T1, 01-12-T2, 01-12-T3, 01-14-T2 | T-01-41, T-01-42, T-01-43 | ❌ W0 | ⬜ pending |
| CONTA-08 | Promoções no cadastro e em "Minha loja" | unit + integration + smoke | `pnpm --filter @audry/api test -- campaign-routes end-campaign` + `pnpm test:db` + `pnpm smoke:local --flow onboarding` | 01-13-T1, 01-13-T2, 01-13-T3, 01-14-T2 | T-01-44, T-01-45, T-01-46 | ❌ W0 | ⬜ pending |
| CONTA-12 | RLS em 100% das tabelas; 404 em ID alheio; teste A→B | integration + smoke | `pnpm test:db` (isolation, rls-catalog) + `pnpm --filter @audry/api test -- idor-route-registry` + `pnpm smoke:local --flow idor` | 01-03-T1, 01-03-T2, 01-11-T2, 01-12-T2, 01-13-T2, 01-14-T1 | T-01-07, T-01-09, T-01-10, T-01-37, T-01-47, T-01-48 | ❌ W0 | ⬜ pending |
| Manual 1–3 | Artigos 1, 2 e 3 existem, com prints fictícios | static + smoke | `pnpm test -- tests/docs` + `pnpm smoke:local --flow manual-prints` | 01-10-T1, 01-10-T2, 01-16-T1 | T-01-35, T-01-36, T-01-56 | ❌ W0 | ⬜ pending |
| Deploy dev | App, API e site no ar no `audry-dev` (D-11) | smoke remoto + checkpoint | `node scripts/smoke-remote.mjs --from-config` | 01-15-T1, 01-15-T2, 01-15-T3 | T-01-51, T-01-52, T-01-53, T-01-55 | ❌ W0 | ⬜ pending |
| Revisão §9 | Protocolo da skill `seguranca` sobre o diff da fase | manual + portões | `pnpm test && pnpm test:db && pnpm lint && pnpm typecheck && pnpm check:secrets` | 01-16-T3 | T-01-57, T-01-58 | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky* — Task ID no formato `01-PP-TN` (plano e tarefa); ameaças conforme o `<threat_model>` de cada plano.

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
