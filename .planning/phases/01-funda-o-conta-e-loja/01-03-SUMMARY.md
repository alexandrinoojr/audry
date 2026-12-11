---
phase: 01-funda-o-conta-e-loja
plan: 03
subsystem: database
tags: [supabase, postgres, rls, audry_app, migrations, pg, vitest, auth-config, email-templates]
status: complete
verification: passed   # pnpm test:db 31/31 após a correção pós-execução 2509160 (ver o fim do arquivo)

# Dependency graph
requires:
  - phase: 01-02
    provides: lockfile e toolchain, .gitleaks.toml com allowlist de seed.sql e local-database-urls.ts, scripts db:start/test:db no package.json
provides:
  - Supabase local em TOML (Data API desligada, auto_expose_new_tables false, Auth em pt-BR) validado por `supabase config validate`
  - Migrations 1 a 4 (papel audry_app, schema private, profiles/stores/store_members, is_store_member + políticas TO audry_app, is_session_active)
  - "packages/db: DbClient, createPgDbClient, withUserTx, upsertProfile, lockProfile, insertStore, insertOwnerMembership, findOwnedStoreId, findStoreForMember, createStoreWithOwner, StoreAlreadyExistsError, InvalidUuidError/assertUuid, isSessionActive, tipos MenuType/StoreChannels/StoreRecord"
  - Helpers de teste (RecordingDbClient, openAdminClient/openAppClient, asUser com ROLLBACK, createTestUser/deleteTestUsers/seedTwoStores, require-database globalSetup)
  - Testes de integração escritos (isolamento A→B, catálogo de RLS, onboarding, perfil, sessão) e config `pnpm test:db`
  - scripts/db-start.mjs (sobe db, gotrue, kong, mailpit)
affects: [01-05 (CI com supabase start e pnpm test:db), 01-06 (auth BFF usa isSessionActive e as URLs de redirect), 01-12/01-13 (tabelas novas entram no rls-catalog), toda rota com dados de loja]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Toda consulta de loja passa por withUserTx(db, userId, work): BEGIN, set_config das duas GUCs de claims (locais à transação), COMMIT/ROLLBACK"
    - "Políticas por operação, sempre TO audry_app; ENABLE sem FORCE RLS; sem política de DELETE nesta fase"
    - "INSERT em stores sem cláusula de retorno e UUID gerado no app; vínculo de dono antes da leitura"
    - "Onboarding: upsertProfile -> lockProfile FOR UPDATE -> checa loja existente -> insere (serializa chamadas simultâneas)"
    - "Integração: asUser roda como audry_app e força ROLLBACK no fim; seed/limpeza só pelo admin (postgres)"
    - "rls-catalog genérico: qualquer tabela nova de public é checada sem editar o teste"

key-files:
  created:
    - supabase/config.toml
    - supabase/.gitignore
    - supabase/seed.sql
    - supabase/templates/magic_link.html
    - supabase/templates/confirmation.html
    - supabase/migrations/20261211130000_roles_and_private_schema.sql
    - supabase/migrations/20261211130100_profiles_stores_members.sql
    - supabase/migrations/20261211130200_store_access_policies.sql
    - supabase/migrations/20261211130300_session_status_function.sql
    - scripts/db-start.mjs
    - packages/db/tsconfig.json
    - packages/db/vitest.config.ts
    - packages/db/vitest.integration.config.ts
    - packages/db/src/db-client.ts
    - packages/db/src/pg-db-client.ts
    - packages/db/src/with-user-tx.ts
    - packages/db/src/errors.ts
    - packages/db/src/profiles-repository.ts
    - packages/db/src/stores-repository.ts
    - packages/db/src/onboarding-repository.ts
    - packages/db/src/session-status-repository.ts
    - packages/db/test/fakes/recording-db-client.ts
    - packages/db/test/helpers/local-database-urls.ts
    - packages/db/test/helpers/admin-client.ts
    - packages/db/test/helpers/as-user.ts
    - packages/db/test/helpers/seed-two-stores.ts
    - packages/db/test/helpers/require-database.ts
    - packages/db/test/with-user-tx.test.ts
    - packages/db/test/onboarding-repository.test.ts
    - packages/db/test/session-status-repository.test.ts
    - packages/db/test/database-helpers.test.ts
    - packages/db/test/isolation.integration.test.ts
    - packages/db/test/rls-catalog.integration.test.ts
    - packages/db/test/onboarding.integration.test.ts
    - packages/db/test/profiles.integration.test.ts
    - packages/db/test/session-status.integration.test.ts
    - tests/supabase/auth-config.test.ts
    - tests/scripts/db-start.test.ts
  modified: []

key-decisions:
  - "insertStore recebe o storeId como parâmetro separado (insertStore(tx, storeId, input)); o UUID vem de crypto.randomUUID() no caso de uso"
  - "[api] auto_expose_new_tables = false além de [api] enabled = false (defesa em profundidade oferecida pela CLI 3.6)"
  - "[auth.email] enable_signup removido: obsoleto na CLI 3.6 (config validate avisa); o cadastro por e-mail segue por [auth] enable_signup = true e [auth.email] enabled = true"
  - "rls-catalog também confere service_role, search_path vazio em toda função SECURITY DEFINER de public/private e que anon/authenticated/service_role não executam funções de private"
  - "Requisitos CONTA-12/06/03/02 NÃO marcados como completos: a prova é o pnpm test:db, que não rodou"

patterns-established:
  - "Fake nomeado RecordingDbClient (replyWith/failOn/statementKinds) para testar SQL sem banco"
  - "Integração separada do pnpm test: vitest.integration.config.ts com globalSetup que falha com 'Banco local fora do ar: rode pnpm db:start'"

requirements-completed: []

# Metrics
duration: ~14min (14:36Z to 14:50Z)
completed: 2026-12-11
commits: 5
plan_head_before: 26b8e5f4b37a7f447053d2816d17856d1739e318
plan_head_after: 277123374c983af682c3bf498a4c551a00fcf27c

actuals:
  tokens: 25800   # chars/4 over git diff 26b8e5f..2771233 (38 files, 2334 insertions)
  tasks: 3
  commits: 5
---

# Phase 1 Plan 03: Loja isolada (schema, RLS TO audry_app, packages/db) Summary

**Perfil, loja e vínculo de dono no Postgres do Supabase sob RLS com políticas só para `audry_app` e claims por `withUserTx`, onboarding transacional e serializado de uma loja por conta, checagem de sessão ativa no banco e Auth local em pt-BR com link e código de 6 dígitos. Tudo escrito, tipado, lintado e com testes unitários verdes; os testes contra o Postgres (a prova de CONTA-12) ainda não rodaram porque o Docker Desktop estava parado.**

## Performance

- **Duration:** ~14 min
- **Started:** 2026-12-11T14:36:04Z
- **Completed:** 2026-12-11T14:50Z
- **Tasks:** 3/3 (código e commits); verificação de integração pendente
- **Files:** 38 criados

## Accomplishments

- `supabase init` + `config convert --to toml` (o `config.jsonc.bak` e o `README.md` gerados foram apagados). `supabase/config.toml` passa no `pnpm exec supabase config validate` (`valid: true`, sem warnings).
- Migrations 1 a 4 conforme a RESEARCH: `audry_app` `NOSUPERUSER NOBYPASSRLS` com timeouts, schema `private` fechado, `ALTER DEFAULT PRIVILEGES ... REVOKE` para as chaves do Supabase, três tabelas com nomes de constraint explícitos e comentário em toda coluna `NULL`, `uq_store_members_store_id_owner`, `private.is_store_member` e `private.is_session_active` `SECURITY DEFINER` com `search_path = ''`, `REVOKE ALL FROM PUBLIC` e `EXECUTE` só para `audry_app`; 8 políticas por operação `TO audry_app`; nenhuma de `DELETE`.
- `packages/db` com SQL 100% parametrizado; `grep -c RETURNING packages/db/src/stores-repository.ts` = 0.
- `pnpm test`: 19 arquivos, 164 testes passando (+1 pulado no Windows, herdado da 01-02); `pnpm --filter @audry/db test` roda `with-user-tx.test.ts` e os outros 3 unitários sem banco; `pnpm lint` verde; `@audry/db` passa no `tsc`.
- `tests/supabase/auth-config.test.ts` (27 testes) confere `jwt_expiry = 900`, rotação com reuso de 10 s, `otp_expiry = 3600`, `otp_length = 6`, confirmações ligadas, anônimo desligado, lista exata de redirect, Google desligado no local, `email_sent = 100`, Data API desligada e os dois templates (link para `/entrar/confirmar?token_hash={{ .TokenHash }}&amp;type=email`, `{{ .Token }}`, textos em pt-BR, sem imagem nem URL de terceiros).

## Task Commits

1. **Tarefa 1 (tracer): loja A não enxerga a loja B** - `9b1d989` (feat: roles, schema, RLS, packages/db), `029d259` (test: isolamento + helpers)
2. **Tarefa 2: catálogo de RLS, onboarding atômico, perfil idempotente** - `45e2ac3` (test)
3. **Tarefa 3: sessão ativa e Auth local em pt-BR** - `41aae8f` (feat db), `2771233` (feat auth)

## Verificação pendente (Docker Desktop parado)

- Pré-condição da Tarefa 1 não atendida: `docker info` sem daemon (Docker Desktop instalado, distro WSL `docker-desktop` em `Stopped`). Seguindo a orientação do orquestrador ("registre e continue com o que dá para verificar"), o executor não abriu o Docker, não criou nada remoto e seguiu.
- `pnpm db:start` saiu com 1 e "Abra o Docker Desktop e rode de novo." (comportamento esperado do script). `pnpm test:db` saiu com 1 e "Banco local fora do ar: rode pnpm db:start" (globalSetup funcionando).
- **Não provado ainda:** isolamento A→B (CONTA-12), catálogo de RLS, atomicidade e concorrência do onboarding (D-05, CONTA-06), idempotência do perfil (CONTA-03), `is_session_active`, `supabase db reset` aplicando as 4 migrations, `[api] enabled = false` aceito pelo `start`, suposições A5 e A12, e os SQLSTATE esperados (42501, 23505, 23514).
- **Gate do tracer:** a regra pede parar quando o `<verify>` do tracer falha; o orquestrador mandou continuar sem Docker. As Tarefas 2 e 3 foram construídas sobre a mesma base ainda não provada. Antes de fechar a fase: abrir o Docker, `pnpm db:start`, `pnpm exec supabase db reset`, `pnpm test:db`. Registrado em `deferred-items.md` e em `.planning/WINDOWS.md` (`unrun-verify`).
- Por isso os requisitos CONTA-12, CONTA-06, CONTA-03 e CONTA-02 **não** foram marcados como completos no `REQUIREMENTS.md`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Config] `[auth.email] enable_signup` obsoleto na CLI 3.6**
- **Found during:** Tarefa 3
- **Issue:** `supabase config validate` avisou `deprecated_key` (sai na v4; usar `auth.email.enabled`).
- **Fix:** chave removida; o cadastro continua por `[auth] enable_signup = true` e `[auth.email] enabled = true` (comentário no arquivo). O teste de config confere `[auth] enable_signup`.
- **Commit:** `2771233`

**2. [Rule 2 - Segurança] `auto_expose_new_tables = false` e checagens extras no catálogo**
- **Issue:** a CLI 3.6 oferece desligar a exposição automática de tabelas novas às chaves do Supabase; o plano só pedia `[api] enabled = false`.
- **Fix:** `auto_expose_new_tables = false`; `rls-catalog` também confere `service_role`, `search_path` vazio nas funções `SECURITY DEFINER` e `EXECUTE` de `private` negado às chaves do Supabase.
- **Commits:** `9b1d989`, `45e2ac3`

**3. [Rule 2 - Testes] Teste para toda função nova (CLAUDE.md)**
- Arquivos fora da lista do plano: `packages/db/test/database-helpers.test.ts` (URLs locais, `parseDatabaseAddress`, `canReach`), `packages/db/test/onboarding-repository.test.ts` (ordem do SQL, UUID do app, sem `RETURNING`, `StoreAlreadyExistsError` com `ROLLBACK`), `packages/db/test/session-status-repository.test.ts`, `tests/scripts/db-start.test.ts`. Também `errors.ts` ganhou `InvalidUuidError`/`assertUuid` (compartilhado por `withUserTx` e `isSessionActive`).

**4. [Rule 1 - Robustez] `withUserTx` não mascara o erro original se o `ROLLBACK` falhar**
- Conexão caída faz o `ROLLBACK` lançar; o erro relançado é sempre o do trabalho. Teste cobre.

**5. [Nota] Arquivos gerados pela CLI removidos**
- `supabase/config.jsonc.bak` (do `convert`) e `supabase/README.md` (do `init`, fora do plano). `supabase/.temp/` já é ignorado pelo `supabase/.gitignore`.

**6. [Nota] Assinatura de `insertStore`**
- O plano escreve `insertStore(tx, input)`; ficou `insertStore(tx, storeId, input)` para deixar explícito que o UUID vem do chamador.

---

**Total deviations:** 4 auto-fixes, 2 notas. **Impact:** nenhuma política afrouxada; nenhum pacote novo (T-01-SC).

## TDD Gate Compliance

- Tarefas 2 e 3 têm `tdd="true"`, mas o plano é `type: execute`: a implementação de `withUserTx`, dos repositórios e do onboarding nasceu na Tarefa 1 (tracer), então os testes unitários da Tarefa 2 passaram de primeira (sem RED que falhe). Na Tarefa 3, migration, repositório e testes entraram juntos. Os testes de integração, que são a parte comportamental, não puderam rodar (ver acima).

## Deferred Issues

Ver `.planning/phases/01-funda-o-conta-e-loja/deferred-items.md`:
- Rodar `pnpm db:start` + `pnpm test:db` com o Docker aberto (bloqueia a prova de CONTA-12).
- Filtro depois de `--` é ignorado (pnpm 12 + Vitest 5): `pnpm test:db -- isolation` roda tudo; use `pnpm test:db isolation`.
- `pnpm typecheck` da raiz ainda falha em `packages/auditoria` (01-05) e `packages/brand-tokens` (01-04); `@audry/db` agora passa.

## Security Review (skill seguranca, §9)

- **Escopo:** banco (papéis, RLS, funções `SECURITY DEFINER`), acesso a dados (`packages/db`), config do Auth local, templates de e-mail, script local.
- **SQL:** todo valor via `$n`; as únicas concatenações são operadores `||` dentro do SQL dos testes de catálogo, sobre colunas do catálogo. `userId` e `sessionId` validados como UUID antes do banco; claims vão como parâmetro, nunca no texto.
- **RLS/BOLA (T-01-07, T-01-08):** políticas só `TO audry_app`; `findStoreForMember` filtra por membro além da RLS; auto-vínculo barrado por índice + política. Sem `DELETE` concedido. **Prova automatizada pendente (Docker).**
- **SECURITY DEFINER (T-01-09):** duas funções, ambas com `search_path = ''`, nomes qualificados, `REVOKE ALL FROM PUBLIC`, `EXECUTE` só `audry_app`; `is_session_active` comentada como aprovada pelo dono e sujeita a revisão a cada mudança; só devolve booleano.
- **Chaves do Supabase (T-01-10):** Data API desligada, `auto_expose_new_tables = false`, `REVOKE` explícito e por padrão de `anon`, `authenticated`, `service_role`.
- **Segredos:** só a senha fictícia `audry_local_dev` (em `seed.sql` e `local-database-urls.ts`, ambos na allowlist por caminho) e `postgres:postgres` padrão local; gitleaks rodou em todos os 5 commits sem achados. `db-start` imprime `supabase status` (chaves locais padrão do CLI, só no terminal).
- **E-mail:** sem imagem nem URL de terceiros; o link abre uma tela que exige toque (Pitfall 5); código de 6 dígitos como alternativa.
- **Riscos remanescentes:** (alto até rodar) RLS e funções não testadas contra o Postgres; (baixo) o auto-vínculo como dono devolve 23505, que revela que a loja alheia já tem dono (o UUID já precisaria ser conhecido).

## Manual do usuário

N/A nesta plan: não há tela nem fluxo novo para o dono. O texto do e-mail de login será citado no artigo de login (plans de UI).

## Next Phase Readiness

- 01-05 (CI) deve rodar `supabase start -x` com a mesma lista do `scripts/db-start.mjs` (`EXCLUDED_SERVICES`) e `pnpm test:db`; `DATABASE_ADMIN_URL`/`DATABASE_APP_URL` sobrescrevem as URLs locais se preciso.
- 01-06 (auth BFF) usa `isSessionActive(db, session_id)` por requisição e as redirect URLs `http://localhost:8787|5173/api/v1/auth/callback`.
- Tabelas novas (01-12, 01-13) entram sozinhas no `rls-catalog`.

## Self-Check: PASSED

- Os 38 arquivos de `key-files.created` existem.
- Commits `9b1d989`, `029d259`, `45e2ac3`, `41aae8f`, `2771233` são ancestrais de HEAD; `git rev-list --count 26b8e5f..HEAD` = 5.
- `pnpm test` (164 passando), `pnpm lint`, `pnpm --filter @audry/db typecheck`, `supabase config validate` verdes. `pnpm db:start`/`pnpm test:db`: não executáveis sem Docker (registrado acima, não é falha do código verificada).

---
*Phase: 01-funda-o-conta-e-loja*
*Completed: 2026-12-11*

## Post-execution fix (verificação do banco)

Com o Supabase local de pé, `pnpm exec supabase db reset` aplicou as 4 migrations e o primeiro `pnpm test:db` deu 22/29: os 7 testes que passam por `findStoreForMember` (isolamento x3, onboarding x4) falharam com `permission denied for schema auth`.

- **Causa:** a suposição A5 estava errada. O schema `auth` é do `supabase_admin` e o `postgres` só tem `USAGE` nele, sem `GRANT OPTION`; por isso o `GRANT USAGE ON SCHEMA auth TO audry_app` da migration 1 é um no-op (só um `WARNING`). As políticas nunca quebraram: o `CREATE POLICY` grava o OID de `auth.uid()` e, na execução, só se checa `EXECUTE`, que é de `PUBLIC`. Quebrava só o SQL avulso do repositório, que nomeava `auth.uid()` e é resolvido como `audry_app`.
- **Correção (`2509160`):** `findStoreForMember` filtra por `private.is_store_member(s.id)`, o mesmo predicado, já concedido a `audry_app`. Nenhum privilégio novo, nenhuma função nova, nenhuma migration. Regra: SQL do app nunca nomeia `auth.*`.
- **Fronteira testada:** o `rls-catalog` ganhou o bloco "fronteira de audry_app com o schema auth" (sem `USAGE` em `auth`, sem privilégio em tabela de `auth`, e `auth.users` / `auth.uid()` em SQL avulso dão 42501).
- **Resultado:** `pnpm test:db` 31/31 (A12, SQLSTATE 42501/23505/23514 e `[api] enabled = false` confirmados), `pnpm test` 200 passando (1 skip), `pnpm lint` e `@audry/db typecheck` verdes. Revertendo a correção, os 7 testes voltam a falhar.
- Requisitos CONTA-12, CONTA-06, CONTA-03 e CONTA-02 marcados como completos; bloqueio do STATE, item `unrun-verify` do WINDOWS e item de `deferred-items.md` resolvidos.
