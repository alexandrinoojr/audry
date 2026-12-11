# Deferred items — fase 01

## Da plan 01-02

- **`pnpm typecheck` da raiz falha em `packages/db`, `packages/auditoria`, `packages/brand-tokens` (e `apps/site`)** com `TS5058: tsconfig.json não existe`. Esses pacotes só têm `package.json` (plan 01-01); o `tsconfig.json` deles nasce nas plans 01-03 (db), 01-04 (brand-tokens, site) e 01-05 (auditoria). Os pacotes da 01-02 (`@audry/api`, `@audry/web`, `@audry/contracts`) passam no `tsc`. O critério "`pnpm typecheck` sai com 0" fica verde quando essas plans criarem os tsconfigs. Não foram criados tsconfigs vazios aqui porque `tsc` sem arquivos de entrada também falha (TS18003) e as plans seguintes já são donas desses arquivos.
- **Job de CI do teste do hook (plan 01-05):** com `CI` definido, `tests/hooks/gitleaks-hook.test.ts` exige `gitleaks` no `PATH`. O plano da CI baixa o binário para o diretório de trabalho (`./gitleaks`); a 01-05 precisa pôr esse binário no `PATH` (ou rodar o teste depois de movê-lo para `/usr/local/bin`).
- **Wrangler 4.172.1 versus 4.173.1:** o plano cita 4.173.1, mas o `apps/api/package.json` aprovado na 01-01 fixa 4.172.1, que foi o usado. Sem impacto observado.
