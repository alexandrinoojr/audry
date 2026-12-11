---
schema_version: 1
open_count: 0
waived_count: 0
fixed_count: 1
total_count: 1
last_updated: 2026-12-11T15:20:27.980Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 01 | unrun-verify | packages/db/vitest.integration.config.ts |  | 01-03: pnpm db:start e pnpm test:db (isolamento, catalogo RLS, onboarding, perfil, sessao) nao rodaram: Docker Desktop parado na execucao; rodar com o Docker aberto antes de fechar a fase | fixed |  | 2026-12-11T14:48:07.267Z | 2026-12-11T15:20:27.980Z |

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
  }
]
````
