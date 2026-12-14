---
schema_version: 1
open_count: 0
waived_count: 0
fixed_count: 9
total_count: 9
last_updated: 2026-12-14T00:59:28.698Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 01 | unrun-verify | packages/db/vitest.integration.config.ts |  | 01-03: pnpm db:start e pnpm test:db (isolamento, catalogo RLS, onboarding, perfil, sessao) nao rodaram: Docker Desktop parado na execucao; rodar com o Docker aberto antes de fechar a fase | fixed |  | 2026-12-11T14:48:07.267Z | 2026-12-11T15:20:27.980Z |
| 2 | 01 | stub | apps/web/src/app/router.tsx | 7 | SignedInPlaceholder na rota / autenticada; trocado pelo cadastro (01-11) e pela casca do app (01-14) | fixed |  | 2026-12-11T19:53:04.122Z | 2026-12-12T12:13:09.833Z |
| 3 | 01 | stub | apps/web/src/features/home/components/StoreSummaryCard.tsx |  | Editar minha loja aponta para /minha-loja, tela que so nasce na plan 01-14 (ate la o router nao tem a rota) | fixed |  | 2026-12-11T20:18:08.847Z | 2026-12-12T12:13:10.714Z |
| 4 | 01 | stub | apps/web/src/features/session/onboarding-step-path.ts |  | nextStep plan leva a / ate a tela /cadastro/2 nascer na plan 01-12 | fixed |  | 2026-12-11T20:18:09.721Z | 2026-12-11T20:46:15.158Z |
| 5 | 01 | stub | apps/web/src/features/session/onboarding-step-path.ts |  | STEP_PATHS.promotions leva a / ate a tela /cadastro/3 nascer na plan 01-13 (Faco depois e Continuar caem na Inicio) | fixed |  | 2026-12-11T20:46:08.366Z | 2026-12-12T11:36:56.608Z |
| 6 | 01 | stub | apps/web/src/features/home/components/StoreSummaryCard.tsx |  | Informar plano aponta para /minha-loja#plano, tela da plan 01-14 | fixed |  | 2026-12-11T20:46:09.201Z | 2026-12-12T12:13:11.601Z |
| 7 | 01 | deviation | apps/web/src/features/onboarding/containers/OnboardingStoreStep.tsx |  | Voltar ao passo 1 com loja criada mostra os dados salvos, mas editar e enviar cai no 409 e segue sem salvar (nao ha rota de editar loja na fase 1) | fixed |  | 2026-12-11T20:46:10.328Z | 2026-12-12T12:13:12.373Z |
| 8 | 01 | unrun-verify | apps/web/src/components/ui/WeekdayChips.tsx |  | 01-13 human-check: em 320 px abrir /cadastro/3, Adicionar promocao e conferir que os chips quebram linha sem rolagem lateral (48x48) e que a lista de 4 promocoes rola com a pagina; fica para a verificacao da fase | fixed |  | 2026-12-12T11:36:57.284Z | 2026-12-14T00:59:28.050Z |
| 9 | 01 | unrun-verify | apps/web/src/components/ui/AppShell.tsx |  | 01-14 human-check: em 320, 768 e 1280 px conferir TabBar fixa sem cobrir o conteudo, SideMenu espresso a partir de 768, avatar do Google, Sair da conta e Minha loja (Dados da loja, plano, promocoes) sem rolagem lateral; fica para a verificacao da fase | fixed |  | 2026-12-12T12:13:12.962Z | 2026-12-14T00:59:28.698Z |

````json
[
  {
    "id": 1,
    "kind": "unrun-verify",
    "phase": "01",
    "file": "packages/db/vitest.integration.config.ts",
    "line": null,
    "description": "01-03: pnpm db:start e pnpm test:db (isolamento, catalogo RLS, onboarding, perfil, sessao) nao rodaram: Docker Desktop parado na execucao; rodar com o Docker aberto antes de fechar a fase",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-11T14:48:07.267Z",
    "resolved_at": "2026-12-11T15:20:27.980Z",
    "milestone": null
  },
  {
    "id": 2,
    "kind": "stub",
    "phase": "01",
    "file": "apps/web/src/app/router.tsx",
    "line": 7,
    "description": "SignedInPlaceholder na rota / autenticada; trocado pelo cadastro (01-11) e pela casca do app (01-14)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-11T19:53:04.122Z",
    "resolved_at": "2026-12-12T12:13:09.833Z",
    "milestone": null
  },
  {
    "id": 3,
    "kind": "stub",
    "phase": "01",
    "file": "apps/web/src/features/home/components/StoreSummaryCard.tsx",
    "line": null,
    "description": "Editar minha loja aponta para /minha-loja, tela que so nasce na plan 01-14 (ate la o router nao tem a rota)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-11T20:18:08.847Z",
    "resolved_at": "2026-12-12T12:13:10.714Z",
    "milestone": null
  },
  {
    "id": 4,
    "kind": "stub",
    "phase": "01",
    "file": "apps/web/src/features/session/onboarding-step-path.ts",
    "line": null,
    "description": "nextStep plan leva a / ate a tela /cadastro/2 nascer na plan 01-12",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-11T20:18:09.721Z",
    "resolved_at": "2026-12-11T20:46:15.158Z",
    "milestone": null
  },
  {
    "id": 5,
    "kind": "stub",
    "phase": "01",
    "file": "apps/web/src/features/session/onboarding-step-path.ts",
    "line": null,
    "description": "STEP_PATHS.promotions leva a / ate a tela /cadastro/3 nascer na plan 01-13 (Faco depois e Continuar caem na Inicio)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-11T20:46:08.366Z",
    "resolved_at": "2026-12-12T11:36:56.608Z",
    "milestone": null
  },
  {
    "id": 6,
    "kind": "stub",
    "phase": "01",
    "file": "apps/web/src/features/home/components/StoreSummaryCard.tsx",
    "line": null,
    "description": "Informar plano aponta para /minha-loja#plano, tela da plan 01-14",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-11T20:46:09.201Z",
    "resolved_at": "2026-12-12T12:13:11.601Z",
    "milestone": null
  },
  {
    "id": 7,
    "kind": "deviation",
    "phase": "01",
    "file": "apps/web/src/features/onboarding/containers/OnboardingStoreStep.tsx",
    "line": null,
    "description": "Voltar ao passo 1 com loja criada mostra os dados salvos, mas editar e enviar cai no 409 e segue sem salvar (nao ha rota de editar loja na fase 1)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-11T20:46:10.328Z",
    "resolved_at": "2026-12-12T12:13:12.373Z",
    "milestone": null
  },
  {
    "id": 8,
    "kind": "unrun-verify",
    "phase": "01",
    "file": "apps/web/src/components/ui/WeekdayChips.tsx",
    "line": null,
    "description": "01-13 human-check: em 320 px abrir /cadastro/3, Adicionar promocao e conferir que os chips quebram linha sem rolagem lateral (48x48) e que a lista de 4 promocoes rola com a pagina; fica para a verificacao da fase",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-12T11:36:57.284Z",
    "resolved_at": "2026-12-14T00:59:28.050Z",
    "milestone": null
  },
  {
    "id": 9,
    "kind": "unrun-verify",
    "phase": "01",
    "file": "apps/web/src/components/ui/AppShell.tsx",
    "line": null,
    "description": "01-14 human-check: em 320, 768 e 1280 px conferir TabBar fixa sem cobrir o conteudo, SideMenu espresso a partir de 768, avatar do Google, Sair da conta e Minha loja (Dados da loja, plano, promocoes) sem rolagem lateral; fica para a verificacao da fase",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-12T12:13:12.962Z",
    "resolved_at": "2026-12-14T00:59:28.698Z",
    "milestone": null
  }
]
````
