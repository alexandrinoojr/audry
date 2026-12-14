# Phase 2: Importação do relatório - Research

**Researched:** 2026-12-14
**Domain:** Upload seguro, parsing de CSV/XLSX financeiro em Cloudflare Workers (fila + cron), idempotência de lançamentos, armazenamento de arquivos brutos com retenção de 90 dias
**Confidence:** MEDIUM (limites de plano da Cloudflare e a evidência sobre a chave de idempotência são fortes; o layout real do relatório do Portal, a CPU do consumidor de fila no Workers Free e a viabilidade de cada caminho de armazenamento dependem de uma amostra real e de dois spikes curtos, ambos listados)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Build the parser and normalization from the **official iFood developer documentation** (Financial module: reconciliation / sales / financial events) now. Column mapping lives in ONE isolated module (e.g. `packages/ifood-import` column map) so a different real header only changes the mapping, not the pipeline. — **Reversibility:** reversible — mapping is isolated by design.
- **D-02:** `developer.ifood.com.br` is behind a Cloudflare anti-bot check that agents cannot pass. The researcher must ask the owner to open the docs in the app's built-in browser and pass the check, then read the Financial pages there; never bypass the check. If still unreadable, fall back to the sources already listed in `docs/produto/audry-produto.md` §4 and flag every unconfirmed column as an assumption.
- **D-03:** Before the phase closes, the owner exports one **real closed month** from the Portal into a private folder (gitignored and covered by gitleaks BEFORE the owner saves it, e.g. `dados-privados/`). An anonymized copy (store name replaced, order IDs shuffled, any customer data removed, amounts kept) becomes the test fixture; the original never leaves the owner's machine. The owner supplies the Portal totals for that month (sales, fees, transfer) and an automated test asserts Audry reaches exactly those totals (IMPT-02). The phase does not close on documentation alone.
- **D-04:** Hosted dev stays on **Workers Free** (owner decision). Production will use Workers Paid. Consequence accepted by the owner: on hosted dev a full real month (especially XLSX) may exceed the 10 ms CPU limit; the "1 real month in < 60 s with matching totals" criterion is proven on the **local stack** (no CPU limit). Add a mandatory pre-production item: "Workers Paid active and real import proven on the hosted environment". — **Reversibility:** reversible — plan change in the Cloudflare dashboard, no code change if D-05 holds.
- **D-05:** Architecture must not depend on the plan tier: browser uploads directly to private Supabase Storage via a short-lived signed upload URL issued by the API (file never streams through the API; front-end still never uses supabase-js), API enqueues, a queue consumer parses and writes. Split work into small chunks per queue message so small CSVs can work even on Free; retries on transient errors; the owner can close the app mid-import.
- **D-06:** Identical file (same hash) → no-op with "Esse relatório já foi importado". Different file of the same period → **merge, newest file wins**: new key → insert; same key + same values → skip; same key + different values → update to the newest file's value and record the change in the import's audit record ("3 lançamentos atualizados"). Nothing is deleted because it is missing from the new file. Key = order id + entry type + date (IMPT-03). Result text shows new / updated / already-present counts. — **Reversibility:** costly.
- **D-07:** A dedicated screen **"Enviar relatório"**: tap-to-choose on mobile and drag-and-drop on desktop; "Como exportar no Portal" short steps with images; upload progress bar; "Lendo seu relatório…" state; result screen; below it the list **"Relatórios enviados"** (month, order count, upload date, status: pronto / lendo / recusado with the reason).
- **D-08:** The **Início** screen also gets a button that leads to "Enviar relatório" (prominent card while no report exists).
- **D-09:** Error copy from the spec: unknown format → "Esse não parece o relatório de conciliação. Veja como exportar."; plus file over 20 MB and file that is neither CSV nor XLSX.
- **D-10:** Owner side: in Minha loja (and where "Plano a confirmar" appears), "Envie um print da tela Meu plano"; the image goes through the same signed-upload path to private Storage; after upload the owner sees "Recebemos seu print. Vamos ler e atualizar seu plano." The store stays "Plano a confirmar" until the plan is recorded.
- **D-11:** Team side: **no in-app team screen** (owner chose option b). The team (today, the owner) reads pending prints in the Supabase dashboard and records the plan there. Deliver a runbook in `docs/operacao/` with: how to find pending prints, count-only/ID-only SQL (no PII in queries or outputs), and the exact SQL to record the plan in `store_ifood_plans` and mark the print as read. Prints follow the 90-day raw-file deletion. Record as a known operational risk: manual step, no reader audit trail, uses dashboard admin access — revisit with an in-app admin screen (+ MFA) before scale.

### Claude's Discretion

- CSV/XLSX parsing library choice (behind a project-owned interface; any new package goes through the owner package gate), streaming/chunking strategy, CSV-injection-safe handling.
- Table design for `imports`, orders and ledger entries (cents `bigint`, `store_id` + RLS via `private.is_store_member()`, no business triggers), the 90-day deletion job (Cron Trigger), audit record shape.
- Import state model and polling vs. refetch on the client (TanStack Query).
- Manual article 4 (how to export the conciliation report) and article 2 update (sending the "Meu plano" print); screenshots with fictitious data.

### Deferred Ideas (OUT OF SCOPE)

- In-app team/admin screen to read "Meu plano" prints, with reader audit and MFA — before scaling beyond the owner's own reading.
- Workers Paid + real import proven on hosted environment — mandatory before production (D-04).
- Fora da fase: e-mail encaminhado (IMPT-06, Fase 7), sync pela API/OAuth do iFood, Web Share Target (Fase 6), achados (Fase 3), 99Food/Keeta.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| IMPT-01 | Upload CSV/XLSX até 20 MB, arrastar ou escolher, barra de progresso, instruções com imagens | Caminho de upload (seção "Pergunta aberta 1"), XHR com `upload.onprogress` mesma origem, validação por tamanho/extensão/magic bytes, `RawFileStore` |
| IMPT-02 | Mês real anonimizado em < 60 s e totais batem com o Portal | Estimativas de tempo e chunking, fórmulas de totais, fixture + `expected-totals.json`, prova no stack local (D-04) |
| IMPT-03 | Reimportar não muda total (chave + hash do arquivo) | Evidência de que a chave literal (pedido+tipo+data) colide; chave `entry_key` recomendada; upsert idempotente em lote |
| IMPT-04 | Formato desconhecido recusado com a frase do produto | Reconhecimento por cabeçalho no `column-map`, limites de zip/XML, estados `rejected` |
| IMPT-05 | Estado "Lendo seu relatório…" e resultado "Importei N pedidos de {mês}" | Máquina de estados, contagens em `imports`, refetch com TanStack Query |
| IMPT-07 | Brutos apagados após 90 dias | Cron diário + funções `SECURITY DEFINER` de expurgo + lifecycle (R2) ou DeleteObjects (S3) |
| IMPT-08 | Registro de auditoria por importação (origem, status, contagens) | Colunas de auditoria em `imports`, sem DELETE, contadores inserido/atualizado/igual |
| CONTA-09 | Print do "Meu plano" pelo mesmo caminho de upload | Tabela `plan_screenshots`, validação de imagem, runbook com SQL testado |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

Extraídas de `CLAUDE.md` (raiz) e `.claude/CLAUDE.md`; valem como decisões travadas. As skills `seguranca` (prevalece), `backend`, `database` e `frontend` (seção 0 de cada) também valem.

- **Stack:** TypeScript `strict`; React + Vite + Tailwind (só tokens do tema café) + TanStack Query; Hono + Zod `.strict()` (Zod 4: `z.strictObject`); Supabase Postgres via Hyperdrive com `audry_app` sem `BYPASSRLS`; Vitest; pnpm workspaces.
- **Arquitetura:** `apps/web`, `apps/api`, `packages/auditoria`, `packages/db`, `supabase/`; regras e cálculos puros em pacotes sem I/O; acesso a dados só por `packages/db`, sempre com `storeId`. O parser vai em pacote puro novo (`packages/ifood-import`, sugerido pelo bloco 02).
- **Segurança:** front nunca usa `supabase-js` nem guarda token; cookies `__Host-`; CSRF + Origin; mesma origem; `Cache-Control: no-store` em `/api/*`; `service_role` fora da aplicação; gitleaks no pre-commit e na CI. Uploads (seguranca §4.6): tamanho, extensão em allowlist e magic bytes coerentes; nome aleatório gerado no servidor; objeto privado; nunca servir como executável; controle anti-IDOR igual ao dos outros recursos. URL assinada ≤ 15 min.
- **Dados:** dinheiro `bigint` `<algo>_amount_cents`; percentuais `numeric(7,4)` `<algo>_rate`; `timestamptz` UTC; datas sem hora `_date`; `store_id` + RLS por `private.is_store_member()`; sem trigger de regra de negócio; sem view com soma; migrations só em `supabase/migrations/` (`AAAAMMDDHHMMSS_descricao.sql`); constraints e índices com nome (`pk_`, `fk_`, `uq_`, `ck_`, `idx_`); índice em toda FK; tabelas no plural; `uuid DEFAULT gen_random_uuid()`.
- **Código:** funções de 4 a 20 linhas, arquivos < 500 linhas, tipos explícitos, early return, máx. 2 níveis de indentação, teste para toda função nova, dependências injetadas, terceiros atrás de interface própria, fakes nomeados nos testes, logs JSON, mensagens de exceção com o valor ofensivo e o formato esperado.
- **Idioma:** interface e documentação em pt-BR; código e commits em inglês. Textos de UI em `apps/web/src/lib/messages.ts`.
- **Pronto =** `pnpm test` verde + revisão de segurança (skill `seguranca` §9) + artigo do manual (artigo 4 novo; artigo 2 atualizado).
- **Memória viva:** busquei `Storage`, `Queue`, `R2`, `upload`, `Workers Free` em `.ai/memory/`: só há a entrada sobre o Relatório de Conciliação (integracao-ifood) e decisões do BFF. Nada contradiz esta pesquisa. Candidatos a registro depois de validados: chave de idempotência (`regras-negocio`), limites de Free (`infra-deploy`).
- **Contas externas:** o time não cria contas nem projetos (R2, bucket, fila, S3 keys são passos do dono).
- **Git:** branch `development`, Conventional Commits pequenos. **GSD:** edições só dentro de fluxo GSD.

## Summary

O bloco tem quatro riscos reais, nesta ordem: (1) **onde moram os arquivos brutos**: o desenho da D-05 (navegador → URL assinada do Supabase, consumidor lê depois) esbarra em duas restrições que o próprio projeto impôs: a CSP `connect-src 'self'` e a regra "sem `service_role`". Nenhum consumidor de fila nem cron consegue ler ou apagar objetos privados do Supabase Storage sem uma credencial privilegiada (chave S3, que ignora RLS e vale para todos os buckets, ou a secret key). O R2 ligado ao mesmo Worker resolve as duas coisas sem segredo, mas é mudança na ADR-001 e exige cartão na conta Cloudflare. (2) **a chave de idempotência literal do IMPT-03 (pedido + tipo + data) colide**: um mesmo pedido tem várias linhas com o mesmo tipo de lançamento (`Cobrança`: "Comissão do iFood" e "Taxa de transação") e a mesma data. Dois integradores públicos que leram o arquivo real tratam isso explicitamente, e um deles mantém linhas idênticas separadas por "número de ocorrência". A chave precisa incluir fato gerador, descrição e um índice de ocorrência determinístico. (3) **XLSX no Workers**: SheetJS no npm (0.18.5) tem dois CVEs de severidade alta e as versões corrigidas só existem no CDN da SheetJS; ExcelJS é pesado e dependente de Node. O caminho enxuto é `fflate` (zip, zero dependência) mais um leitor próprio, estreito e com limites, do subconjunto SpreadsheetML. (4) **CPU do plano Free**: 10 ms por invocação torna XLSX real inviável no dev hospedado (já aceito na D-04) e deixa só CSV pequeno em pedaços de poucas centenas de linhas; a documentação não diz qual limite de CPU vale para consumidores de fila no Free, então isso vira um spike de 30 minutos antes de fixar o tamanho do pedaço.

O desenho recomendado: `imports` com máquina de estados e cursor; um `RawFileStore` (interface nossa) com adaptador do caminho escolhido; consumidor de fila que processa um pedaço por mensagem e reenfileira o próximo (cursor = deslocamento em bytes no CSV, índice de linha no XLSX); gravação em lote por `INSERT ... ON CONFLICT` com `unnest`, atômica com o avanço do cursor; consumidor roda sob RLS com `withUserTx(userId)` onde `userId` vem da mensagem validada (sem sessão e sem `service_role`); cron diário com duas funções `SECURITY DEFINER` estreitas para listar e marcar expurgo, e exclusão do objeto pelo mesmo adaptador. A estimativa para um mês real (~1.500 pedidos, 10 a 30 mil linhas) no stack local é de 3 a 10 s de relógio, bem abaixo dos 60 s (valores [ASSUMED] até o spike).

**Primary recommendation:** Construir tudo atrás de `RawFileStore`; levar ao dono, antes da Wave 1, a escolha do armazenamento (recomendação: **R2 com upload pelo Worker**; alternativa que não muda a ADR: **Supabase Storage por chave S3 no servidor, também com upload pelo Worker**); trocar a chave de idempotência por `entry_key` com ocorrência; usar `fflate` (gate do dono) + leitor próprio de XLSX e tokenizador próprio de CSV com retomada por deslocamento.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Escolher/arrastar arquivo, barra de progresso, estados, lista | Browser / Client | — | UI pura; XHR mesma origem para o progresso; nenhum token no navegador |
| Validar sessão, CSRF, Origin, limites e emitir `importId` | API / Backend (Worker) | Database (RLS) | `protectedMutation`; loja alheia → 404 pela RLS |
| Receber os bytes e gravar o objeto privado | API / Backend (Worker) | Storage (R2 ou Supabase) | Passa pelo Worker para manter `connect-src 'self'` e validar antes de aceitar |
| Reconhecer formato, ler em pedaços, normalizar | API / Backend (consumidor de fila) | Pacote puro `packages/ifood-import` | CPU e I/O fora da requisição; regras puras e testáveis |
| Idempotência e merge (D-06) | Database / Storage | API (consumidor) | `UNIQUE (store_id, entry_key)` + `ON CONFLICT`; contagens gravadas na mesma transação |
| Estado e resultado da importação | Database | API (leitura sob RLS) | `imports` é o registro de auditoria (IMPT-08) |
| Expurgo de 90 dias | API / Backend (Cron Trigger) | Database (funções definer) + Storage | Cron lista expirados, apaga o objeto, marca `raw_deleted_at` |
| Leitura do print "Meu plano" | Operação (dono, painel) | Database | D-11: sem tela interna; runbook com SQL |
| Artigos do manual 4 e 2 | CDN / Static (`docs/manual` → site) | — | Markdown + prints fictícios |

## Standard Stack

### Core (já no repositório, versões lidas em `apps/api/package.json` e `package.json` nesta sessão)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| hono | 5.0.1 | rotas `/api/v1/stores/:storeId/imports...` | já é o framework da API; `bodyLimit` embutido para o teto de 20 MB [CITED: hono.dev/docs/middleware/builtin/body-limit] |
| zod | 4.6.7 (catalog) | contratos `.strict()` e mensagens de fila | regra do projeto |
| pg | 8.23.1 (catalog) | gravação em lote via Hyperdrive | já usado por `packages/db` |
| wrangler | 4.172.1 | filas, cron, R2 e `wrangler dev` locais | já fixado |
| vitest | 5.1.2 | testes unitários e de integração | `pnpm test` e `pnpm test:db` |

### Novos (todos passam pelo portão de pacotes do dono, T-01-SC)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `fflate` | 0.8.3 (recomendada) ou 0.8.4 | descompressão de zip (XLSX) com `filter` por entrada e limite de tamanho | **única** dependência nova de runtime recomendada para o parsing |
| `aws4fetch` | 1.0.20 | assinatura SigV4 para falar com o S3 do Supabase | **só** se o dono escolher o caminho Supabase+S3; alternativa: ~60 linhas próprias com `crypto.subtle` |

**Sem pacote novo:** tokenizador de CSV (próprio, ~80 linhas, retomada por deslocamento), leitor de SpreadsheetML (próprio, estreito), conversão de dinheiro, datas e chave de idempotência (puros em `packages/ifood-import`).

**Installation (NÃO executar agora; depende do portão do dono):**
```bash
pnpm --filter @audry/ifood-import add --save-exact fflate@0.8.3
# somente se o caminho for Supabase Storage por S3:
pnpm --filter @audry/api add --save-exact aws4fetch@1.0.20
```

**Version verification (rodado nesta sessão, 2026-12-14):**
- `npm view fflate`: `0.8.4`, MIT, zero dependências, publicada em 2026-12-07; `0.8.3` em 2026-05-16; `0.8.2` em 2024-02-07; mesmo publicador nas três (`101arrowz`), sem *attestations* de proveniência em 0.8.3 e 0.8.4. [VERIFIED: npm registry]
- `npm view aws4fetch`: `1.0.20`, MIT, 2024-08-28, zero dependências. [VERIFIED: npm registry]
- `npm view xlsx`: último no npm = `0.18.5` (2022-03-24). [VERIFIED: npm registry]

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `fflate` + leitor próprio | SheetJS `xlsx` 0.18.5 (npm) | **Recusar.** `GHSA-4r6h-8v6p-xvw6` (prototype pollution, severidade alta, afeta `<0.19.3`) e `GHSA-5pgg-2g8v-p4x9` (ReDoS, alta, afeta `<0.20.2`) [VERIFIED: registry.npmjs.org advisories bulk, 2026-12-14]. As versões corrigidas só saem do CDN da SheetJS, não do npm [CITED: cdn.sheetjs.com/advisories/CVE-2024-22363.html via WebSearch]; instalar por URL fura o `minimumReleaseAge`/`trustPolicy` do projeto. Também carrega o arquivo inteiro na memória (limite de 128 MB) |
| idem | `exceljs` 4.4.0 | **Recusar.** 21,8 MB desempacotado, última versão em 2024-12, depende de APIs do Node (streams, zip); ruim no Workers |
| idem | `read-excel-file` 9.3.27 | Não recomendar agora: verdicto `SUS` (`too-new`, publica quase todo dia), depende de `fflate`, `saxen`, `worker-f`, `unzipper-esm` (esta última orientada a Node). Mais superfície do que o leitor próprio |
| leitor próprio de XML | `fast-xml-parser` 5.12.1 | DOM completo na memória (planilha de dezenas de MB estoura 128 MB) e 6 dependências |
| idem | `sax` 1.6.1 (BlueOak, zero dependência, eventos) | Plano B aceitável se o leitor próprio se mostrar frágil na amostra real; ~5 a 10x mais lento que um scanner dedicado (estimativa [ASSUMED]) |
| tokenizador próprio de CSV | `papaparse` 5.7.1 (MIT, 0 deps, 29 M/sem) | Plano B: `step` + `meta.cursor` dá retomada, porém o cursor é em caracteres e não em bytes; para ler por faixa de bytes no storage é preciso converter. `d3-dsv` 3.0.2 (ISC) é só texto, sem retomada. `csv-parse` 7.0.3 puxa streams do Node |

## Package Legitimacy Audit

Rodado com `gsd-tools query package-legitimacy check --ecosystem npm ...` em 2026-12-14. Nenhum `postinstall` em nenhum candidato (`postinstall: null` em todas as respostas).

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| fflate | npm | 0.8.4 de 2026-12-07; pacote antigo (0.8.0 em 2023-05) | ~183 M/sem | github.com/101arrowz/fflate | SUS (`too-new`: a versão mais recente tem 7 dias) | **Flagged.** O planner insere `checkpoint:human-verify` antes de instalar; recomendar fixar `0.8.3` (7 meses) em vez de `0.8.4`. Nota: houve um intervalo de 27 meses sem versões (0.8.2 → 0.8.3) e dois lançamentos recentes sem *attestations*; o dono confere o changelog no GitHub antes de aprovar |
| aws4fetch | npm | 2024-08 | ~18,8 M/sem | github.com/mhart/aws4fetch | OK | Aprovado condicionalmente (só no caminho Supabase+S3) |
| papaparse | npm | 5.7.1 de 2026-11-11 | ~29 M/sem | github.com/mholt/PapaParse | OK | Não usado (plano B do CSV) |
| csv-parse | npm | 7.0.3 de 2026-09-25 | ~30,7 M/sem | github.com/adaltas/node-csv | OK | Não usado |
| d3-dsv | npm | 3.0.2 | ~40 M/sem | github.com/d3/d3-dsv | OK | Não usado |
| fast-xml-parser | npm | 5.12.1 de 2026-11-13 | ~120 M/sem | github.com/NaturalIntelligence/fast-xml-parser | OK | Não usado (DOM em memória) |
| sax | npm | 1.6.1 de 2026-07-24 | ~145 M/sem | github.com/isaacs/sax-js | OK | Plano B do XML |
| read-excel-file | npm | 9.3.27 de 2026-12-13 | ~7,1 M/sem | gitlab.com/catamphetamine/read-excel-file | SUS (`too-new`) | Não usado |
| xlsx (SheetJS) | npm | 0.18.5 de 2022-03 | ~14,4 M/sem | github.com/SheetJS/sheetjs | OK no seam, **mas com 2 advisories de severidade alta** | **REJEITADO** por CVE (o seam não olha vulnerabilidade) |
| exceljs | npm | 4.4.0 de 2024-12 | — | github.com/exceljs/exceljs | não checado no seam | Rejeitado por peso e dependência de Node |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** `fflate` (recomendada, com checkpoint), `read-excel-file` (não usada)

*Nomes de pacote vieram de pesquisa técnica e do registro; `fflate` e `aws4fetch` ficam `[ASSUMED]` até o dono aprovar no portão (registro e seam não bastam para `[VERIFIED]`).*

## Descobertas que mudam o plano (leia primeiro)

| # | Descoberta | Impacto | Fonte |
|---|-----------|---------|-------|
| 1 | Consumidor de fila e cron **não têm sessão** nem JWT do dono. No Supabase Storage, ler/apagar objeto privado sem o JWT do usuário exige credencial que ignora RLS: "S3 access keys provide full access to all S3 operations across all buckets and bypass RLS policies. These are meant to be used only on the server." | Ou entra um segredo privilegiado no Worker (chave S3), ou o armazenamento muda para R2 (binding, sem segredo) | [CITED: supabase.com/docs/guides/storage/s3/authentication] |
| 2 | Apagar objeto do Storage por SQL deixa o arquivo órfão: "Deleting objects via a SQL query will not remove the object from the bucket and will result in the object being orphaned." Logo, expurgo de 90 dias não pode ser um `DELETE` em `storage.objects` | Retenção real exige API/S3 com credencial, ou R2 | [CITED: supabase.com/docs/guides/storage/management/delete-objects] |
| 3 | Upload direto do navegador para `*.supabase.co` exige alargar a CSP, hoje `connect-src 'self'` (teste `headers-file.test.ts` trava o valor exato). O `_headers` é estático por build e o host muda por ambiente (local `http://127.0.0.1:54321`, dev e prod com `ref` diferentes) | Alargar = geração do `_headers` por ambiente ou curinga `https://*.supabase.co` (permite exfiltração para qualquer projeto Supabase). Muda a seção 0 da skill `seguranca` | [VERIFIED: apps/web/public/_headers; apps/web/test/headers-file.test.ts] |
| 4 | A chave `pedido + tipo + data` **colide**: no mesmo pedido há linhas `Cobrança` "Comissão do iFood" e `Cobrança` "Taxa de transação", mesmo fato (`Venda`) e mesma data de criação. Um integrador que leu o arquivo real: "Um pedido tem várias linhas... Linhas idênticas são movimentos distintos... o motor as mantém separadas pelo número de ocorrência" | A chave do IMPT-03/D-06 precisa de fato gerador, descrição e ocorrência. Precisa de aprovação do dono (D-06 cita a chave) | [CITED: github.com/trabalhosgestornocode-hash/Central-Crescer-Com-Delivery, `ifoodConciliacao.js`]; [CITED: github.com/sougni-dev-br/pateo-da-luz PR 200 `ifood-conciliacao-import.test.ts`] |
| 5 | Existem **duas formas** do relatório: a do Portal (XLSX, colunas em maiúsculas segundo o blog; minúsculas nos integradores) e a da API `reconciliation` (CSV `.gz` com `;`, datas ISO 8601, campos em minúsculas). O parser precisa aceitar as duas via `column-map` | Normalizar cabeçalho (sem acento, minúsculo, `_`) e detectar separador e estilo decimal por arquivo | [CITED: blog-parceiros.ifood.com.br/relatorio-de-conciliacao/]; [CITED: developer.ifood.com.br/pt-BR/docs/guides/modules/financial/api-reconciliation via trecho de busca; página não lida diretamente (403)] |
| 6 | `valor_transacao` é o valor do título (transferência bancária) e se repete em todas as linhas do título; somar distintos **por título**, não por valor (dois títulos de mesmo valor na mesma semana colapsariam num `Set` de números, como faz o PR 200) | Totais de repasse por `title_ref` + valor | [CITED: PR 200 `acumularSemana`]; [CITED: blog-parceiros: "VALOR_TRANSACAO: total bank transaction (title) amount"] |
| 7 | Datas de faturamento e criação do pedido vêm como instante UTC (`2026-10-06T12:00:00Z`); débitos de anúncio vêm sem fuso (`...T21:00:00`); apuração e repasse são datas puras. Dia operacional = fuso `America/Sao_Paulo` | `reference_date` calculada em São Paulo (já existe `apps/api/src/shared/time/sao-paulo-date.ts`) | [CITED: `ifoodConciliacao.js` comentário "04/12"] |
| 8 | Docs de Queues: "Free plan supported"; mensagem 128 KB; retenção fixa de 24 h no Free; 10.000 operações/dia no Free (3 operações por mensagem). A página não diz qual limite de CPU vale para o consumidor no Free (a linha "Consumer CPU time: configurable to 5 minutes" aparece sem coluna por plano; a nota 5 remete aos limites gerais, 10 ms no Free) | Tratar 10 ms como teto no Free até medir (spike S1) | [CITED: developers.cloudflare.com/queues/platform/limits, /pricing; developers.cloudflare.com/workers/platform/limits] |
| 9 | O Worker recebe corpo de até 100 MB no Free (o limite depende do plano da zona, não do Workers); R2 `put` aceita `ReadableStream` com comprimento conhecido (corpo com `Content-Length` serve) e confere `sha256` informado | Passar o upload pelo Worker não esbarra no tamanho; CPU de repasse de stream não está documentada (spike S1) | [CITED: developers.cloudflare.com/workers/platform/limits; developers.cloudflare.com/r2/api/workers/workers-api-reference] |
| 10 | Estimativa da ADR-001 (300 lojas ≈ 1 GB/ano) parece errada por ~10x: 3 MB/loja/mês × 300 × 12 ≈ 10,8 GB/ano só de lançamentos | Informativo: custo do Supabase Pro acima de 8 GB incluídos; não bloqueia a fase, mas vale reler a ADR antes do beta | [VERIFIED: docs/decisoes/ADR-001-banco-e-hospedagem.md "uma loja com ~1.500 pedidos/mês ocupa ~2 a 4 MB/mês ... 300 lojas ocupam ~1 GB/ano"] |

## Pergunta aberta 1: onde ficam os arquivos brutos (decisão do dono)

Restrições fixas: sem `service_role` na aplicação; front sem `supabase-js`; CSP `connect-src 'self'`; consumidor e cron sem sessão de usuário; budget ~R$ 0 até o beta; Workers Free no dev.

| Critério | A. D-05 literal: navegador → URL assinada do Supabase | B. Supabase Storage atrás do Worker (upload pelo Worker, chave S3 no servidor) | C. R2 no mesmo Worker (upload pelo Worker, binding) |
|---|---|---|---|
| Muda a ADR-001? | Não | Não | **Sim** (linha "Arquivos") |
| Muda D-05? | — | Sim: o arquivo passa pelo Worker | Sim: idem, e troca o fornecedor |
| CSP | **Precisa alargar** `connect-src` (por ambiente ou curinga) | Fica `'self'` | Fica `'self'` |
| Segredo novo no Worker | Chave S3 (ou secret key) para o consumidor e o cron | Chave S3 (`Access Key ID` + `Secret`), ignora RLS, vale para todos os buckets | **Nenhum** (binding) |
| Leitura pelo consumidor | URL assinada de leitura dentro da mensagem (bearer na fila) ou chave S3 | S3 `GetObject` com `Range` [CITED: supabase.com/docs/guides/storage/s3/compatibility] | `bucket.get(key, { range })` |
| Expurgo de 90 dias | Chave S3 + `DeleteObjects` (nunca SQL) | idem | Cron `delete` explícito **mais** regra de *lifecycle* como rede de segurança ("Objects will typically be removed from a bucket within 24 hours" do vencimento) [CITED: developers.cloudflare.com/r2/buckets/object-lifecycles] |
| Anti-sobrescrita | Política de INSERT sem upsert | `If-None-Match` em PutObject **não documentado** [CITED: supabase.com/docs/guides/storage/s3/compatibility]; usar chave com UUID novo | `put` com `onlyIf` (condicional) e `sha256` conferido pelo R2 |
| Hash do arquivo | O consumidor calcula (`crypto.DigestStream`) | idem | R2 confere o `sha256` enviado no `put` |
| Pacotes novos | `aws4fetch` | `aws4fetch` (ou SigV4 próprio) | nenhum |
| Região (LGPD) | São Paulo | São Paulo | **Sem América do Sul**: dicas `wnam, enam, weur, eeur, apac, oc`; jurisdições `eu`, `fedramp`, `us` [CITED: developers.cloudflare.com/r2/buckets/data-location] |
| Custo / conta | R$ 0 (Free: 1 GB de storage e arquivo ≤ 50 MB) [CITED: supabase.com/docs/guides/storage/uploads/file-limits] | idem | Free 10 GB-mês, 1 M Class A, 10 M Class B/mês, egress grátis [CITED: developers.cloudflare.com/r2/pricing]; **exige assinatura R2 com checkout** ("Complete the checkout flow to add an R2 subscription") [CITED: developers.cloudflare.com/r2/get-started]; cartão provavelmente obrigatório [CITED: billing FAQ via WebSearch; não confirmado na página do R2] |
| Leitura do print "Meu plano" (D-11) | Painel do Supabase | Painel do Supabase | **Painel da Cloudflare** (R2 → bucket → objeto); pré-visualização de imagem [ASSUMED] |
| Retomada de upload instável | TUS disponível | Não (reinicia do zero; teto de 20 MB torna aceitável) | Não (idem) |
| Risco técnico a medir | CSP + chave S3 | SigV4 com `UNSIGNED-PAYLOAD` e corpo em stream no Supabase [ASSUMED]; `FixedLengthStream` para repassar com `Content-Length` | CPU do repasse do corpo no Free (spike S1) |

**Por que não A:** quebra duas regras do próprio projeto (CSP estrita e "nada privilegiado na aplicação") e, mesmo assim, não resolve o consumidor e o cron. A D-05 supunha que a URL assinada bastava, mas ela só cobre o **envio** pelo navegador.

**Recomendação (confiança MEDIUM):** **C (R2) se o dono aceitar três coisas**: (a) emendar a ADR-001 (arquivos brutos no R2; o Supabase segue como banco e login); (b) cadastrar cartão na Cloudflare para assinar o R2 (a assinatura do Workers Paid de US$ 5 já pede cartão antes da produção); (c) os brutos ficarem em região fora do Brasil (DPA da Cloudflare; relatório traz CNPJ e IDs de pedido, não dado de consumidor; o print do plano pode trazer dado do dono; citar na política de privacidade, AJUD-05). **Se o dono não aceitar, B**, que não muda a ADR e é a menor mudança em relação à D-05 (só o arquivo passar pelo Worker).

Em qualquer escolha: (1) **tudo atrás de `RawFileStore`**, um adaptador por caminho; o resto do código não sabe qual é; (2) **o upload passa pelo Worker** (a D-05 muda neste ponto, aprovação do dono); (3) chave do objeto gerada no servidor: `reports/{storeId}/{importId}.{ext}` e `prints/{storeId}/{printId}.{ext}`, nunca exposta ao cliente (o cliente só conhece `importId`); (4) bucket privado, sem política pública e, no caso B, **sem nenhuma política em `storage.objects`** (Storage nega tudo sem política; só o servidor, com a chave S3, acessa).

```ts
// Interface nossa (skill backend: terceiros atrás de interface). Exemplo de uso no consumidor:
// const bytes = await store.readRange(key, { offset: cursor, length: CHUNK_BYTES });
export interface RawFileStore {
  /** Grava uma vez; falha se a chave já existir. `sha256Hex` é conferido pelo armazenamento quando suportado. */
  put(key: string, body: ReadableStream<Uint8Array>, meta: PutMeta): Promise<PutResult>;
  readRange(key: string, range: { offset: number; length: number }): Promise<Uint8Array | null>;
  readStream(key: string): Promise<ReadableStream<Uint8Array> | null>;
  head(key: string): Promise<{ sizeBytes: number } | null>;
  /** Até 1000 chaves por chamada; chave ausente não é erro. */
  deleteMany(keys: readonly string[]): Promise<void>;
}
```

**Consumidor e cron sem `service_role` (a pergunta central):**
- *Banco:* o consumidor chama `withUserTx(db, userId, ...)`, de `packages/db/src/with-user-tx.ts` (o arquivo define as claims com `SET_USER_CLAIMS_SQL = "SELECT set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)"`). O `userId` vem da mensagem da fila (produzida só pelo nosso Worker, validada com Zod) e é conferido contra `imports.created_by`. Se o usuário perdeu o vínculo, a RLS nega e o job falha fechado. Nenhuma política nova de RLS para "job".
- *Cron de expurgo:* precisa ver linhas de **todas** as lojas. Recomendo duas funções `SECURITY DEFINER` estreitas em `private` (`claim_expired_raw_files(limit)` devolve só `kind, id, storage_key`; `mark_raw_files_deleted(kind, ids[])`), `SET search_path = ''`, `REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE TO audry_app`. A skill `database` aceita sem revisão extra só `private.is_store_member`; estas duas **precisam da revisão/aprovação do dono** (decisão aberta 4). Alternativa mais pesada: papel `audry_jobs` com segunda string do Hyperdrive.
- *Objeto:* adaptador C usa binding; adaptador B usa a chave S3 como `wrangler secret` (nome sugerido `RAW_FILES_S3_ACCESS_KEY_ID` e `RAW_FILES_S3_SECRET_ACCESS_KEY`; valores só pelo dono).

## Standard Stack para parsing

### CSV (tokenizador próprio, em `packages/ifood-import`)
- Entrada: bytes decodificados (UTF-8 com `TextDecoder('utf-8', { fatal: true })`; se falhar, `windows-1252`) [ASSUMED: suporte do Workers a `windows-1252`; testar no spike].
- Remove BOM; separador detectado na linha de cabeçalho entre `;` `,` `\t` (o CSV da API usa `;` [CITED: developer.ifood.com.br api-reconciliation via trecho]); aspas duplas, `""` escapado, quebra de linha dentro de aspas, `\r\n`.
- Assinatura de retomada: `readCsvChunk(text, startOffset, maxRows) => { rows, nextOffset | null }` onde `offset` é em **bytes** do arquivo (decodificar a faixa lida a partir de uma fronteira de linha conhecida). O pedaço lido termina na última quebra de linha fora de aspas; o resto é relido no próximo pedaço.
- Limites: linha ≤ 64 KB, ≤ 100 colunas, ≤ 100.000 linhas (o PR 200 usa o mesmo teto `MAX_LINHAS_POR_ARQUIVO = 100_000`).

### XLSX (`fflate` + leitor próprio estreito)
- Abrir o zip com `unzipSync(bytes, { filter })` ou `Unzip` em *streaming*. O `filter` recebe `file.name` e `file.originalSize` (README: `return file.name != 'massiveImage.bmp' && file.originalSize <= 10_000_000;`) [CITED: README do fflate 0.8.4 via `npm view fflate readme`]. Descomprimir **só** `[Content_Types].xml`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels`, `xl/sharedStrings.xml`, `xl/styles.xml` e a planilha escolhida.
- Limites (zip bomb): ≤ 100 entradas, cada entrada ≤ 200 MB descomprimida, razão total ≤ 100:1, abortar se `[Content_Types].xml` indicar macro (`vbaProject`) ou se aparecer `<!DOCTYPE`/`<!ENTITY` em qualquer XML (o leitor só decodifica as 5 entidades predefinidas e `&#NN;`; nunca expande entidade definida pelo arquivo).
- Escolha da aba: nome normalizado "relatorio de conciliacao"; senão a primeira aba cuja linha de cabeçalho reconhece o `column-map`; linhas de título antes do cabeçalho são ignoradas (o PR 200 procura "a primeira linha que traz todas as colunas obrigatórias").
- Células: `t="s"` (shared string), `t="inlineStr"`, `t="str"`, `t="n"`/ausente (número), `t="b"`; **fórmulas nunca são avaliadas** (lê só o `<v>` em cache). Datas numéricas exigem `styles.xml` (`numFmtId` 14 a 22, 45 a 47 e formatos custom com `y`/`m`/`d`) e a época 1899-12-30; no relatório do Portal as datas chegam como **texto ISO** [CITED: PR 200, fixtures usam `"2026-10-06T12:00:00Z"`], então o caminho numérico é só defesa.
- Dinheiro: o `<v>` é texto decimal com ponto (às vezes 17 dígitos, ex. `12.339999999999998`). Converter **do texto** para centavos com aritmética decimal (`BigInt`), nunca `parseFloat(v) * 100`.
- Memória (128 MB): `sharedStrings` fica como `string[]` (≈ 5 a 20 MB para 25 mil linhas com IDs únicos [ASSUMED]); a planilha é lida em *streaming* por um scanner de `<row>`/`<c>`.

### Dinheiro e datas (puros)

```ts
// Source: regra do projeto (dinheiro em centavos, sem ponto flutuante) + PR 200 (recusa ambíguos).
// Exemplo: parseMoneyToCents('-1.234,56', 'pt-br') === -123456n ; parseMoneyToCents('12.339999999999998', 'dot') === 1234n
export function parseMoneyToCents(raw: string, style: 'pt-br' | 'dot'): bigint | null {
  const text = raw.replace(/[\s ]|R\$/g, '');
  const negative = text.startsWith('-') || (text.startsWith('(') && text.endsWith(')'));
  const digits = text.replace(/^[-(]|\)$/g, '');
  const [intPart, frac = ''] = style === 'pt-br' ? splitOnLast(digits.replaceAll('.', ''), ',') : splitOnLast(digits.replaceAll(',', ''), '.');
  if (!/^\d+$/.test(intPart) || !/^\d*$/.test(frac)) return null;
  const cents = BigInt(intPart) * 100n + roundHalfAwayFromZero(frac); // arredonda por dígitos, sem float
  return negative ? -cents : cents;
}
```
`detectDecimalStyle(sampleValues)` decide `pt-br` ou `dot` **por arquivo**; valor ambíguo (`1.500` sem vírgula em arquivo pt-BR) → arquivo recusado com `unknown_format` (como no PR 200: "recusa em vez de adivinhar").

## Architecture Patterns

### System Architecture Diagram

```
Browser (PWA)                    Worker audry (Hono, mesma origem)                       Storage (RawFileStore)      Postgres (via Hyperdrive, audry_app, RLS)
─────────────                    ──────────────────────────────────                      ──────────────────────      ─────────────────────────────────────────
1. escolhe/arrasta arquivo
   calcula sha256 (Web Crypto)
2. POST /stores/:id/imports ───► protectedMutation (Origin, JSON, sessão, CSRF)
   {fileName,size,kind,sha256}   Zod strict; limites (20 MB, ext); rate limit por loja ──► INSERT imports(awaiting_upload) ─► (uq 1 ativa/loja)
                                 sha já 'done'? ──► status=duplicate, "Esse relatório já foi importado"
   ◄── 201 {importId}
3. PUT  /stores/:id/imports/:importId/file  (XHR, progresso)
   corpo = bytes (octet-stream) ► protectedUpload (Origin, octet-stream, sessão, CSRF) ; Content-Length ≤ 20 MB
                                 UPDATE imports SET status='uploaded' WHERE status='awaiting_upload' (guarda)
                                 store.put(key, request.body, {sha256}) ─────────────────► objeto privado
                                 valida magic bytes (PK\x03\x04 | texto sem NUL) ◄── readRange(0..4 KB)
                                 inválido → delete + status=rejected(unknown_format|bad_type)
                                 válido  → status=queued ; queue.send({importId,storeId,userId,cursor:0})
   ◄── 202 {status}
4. GET  /stores/:id/imports (lista) / :importId (estado)  ◄── polling (refetchInterval) ── SELECT sob RLS
                                                                │
                                 Queue consumer (mesmo Worker): valida msg (Zod strict)
                                 withUserTx(userId): confere imports.created_by, status in (queued,reading)
                                 readRange/readStream ◄──────────────────────────────────── objeto
                                 pacote puro: reconhece cabeçalho → normaliza N linhas → entry_key
                                 tx: INSERT..ON CONFLICT (lote) + UPDATE imports SET cursor,contagens WHERE cursor=esperado
                                 mais linhas? → queue.send(próximo cursor) ; senão status=done + orders_count
Cron diário (+ varredura de 5 min) ─► claim_expired_raw_files() ──► store.deleteMany(keys) ──► mark_raw_files_deleted()
                                      varredura: imports 'reading'/'queued' parados > 15 min → failed('timeout'); awaiting_upload > 1 h → failed
```

### Recommended Project Structure

```
packages/ifood-import/            # puro, sem I/O, sem Node built-ins
├── src/column-map.ts             # ÚNICO lugar com nomes de coluna e obrigatórias (D-01)
├── src/money.ts, dates.ts        # parseMoneyToCents, parseInstantToSaoPauloDate
├── src/csv-reader.ts             # tokenizador com retomada por deslocamento
├── src/xlsx-reader.ts            # fflate + scanner SpreadsheetML (limites de zip/XML)
├── src/normalize.ts              # linha crua → LedgerRowDraft (descarta colunas fora da allowlist)
├── src/entry-key.ts              # entry_key + ocorrência canônica
├── src/report-reader.ts          # interface ReportReader { readChunk(source, cursor, maxRows) }
└── test/fixtures/                # sintético agora; anonimizado real no fechamento (D-03)
apps/api/src/modules/imports/{http,application,domain,infra}
apps/api/src/shared/storage/      # RawFileStore + adaptador escolhido + fake nomeado
apps/api/src/shared/jobs/         # handlers queue() e scheduled() + composição (production-deps)
packages/db/src/imports-repository.ts, ledger-repository.ts, plan-screenshots-repository.ts
packages/contracts/src/imports.ts # Zod .strict(): ImportInit, ImportStatus, QueueMessage
supabase/migrations/…_imports_orders_ledger.sql, …_plan_screenshots.sql, …_raw_file_purge.sql
apps/web/src/features/imports/{api,components,containers,hooks}
docs/operacao/leitura-de-prints-do-plano.md   # runbook D-11
docs/manual/04-exportar-relatorio.md          # artigo 4; atualizar 02-plano-do-ifood.md
```

### Pattern 1: processamento em pedaços com cursor e avanço atômico
**What:** cada mensagem processa até `maxRows` linhas a partir de `cursor`, grava o lote e o novo cursor **na mesma transação**, e reenfileira o próximo cursor.
**When to use:** sempre. No Free, `maxRows` pequeno (CSV); no Paid, grande (XLSX inteiro numa invocação).
**Example:**
```ts
// Exemplo: await processChunk(deps, { importId, storeId, userId, cursor: 0 })
async function processChunk(deps: JobDeps, msg: ChunkMessage): Promise<'more' | 'done'> {
  return withUserTx(deps.db, msg.userId, async (tx) => {
    const job = await lockImport(tx, msg.importId, msg.storeId); // SELECT ... FOR UPDATE; recusa se created_by != userId
    if (job.cursorPosition !== msg.cursor) return job.status === 'done' ? 'done' : 'more'; // entrega duplicada: no-op
    const chunk = await deps.reader.readChunk(await deps.files.open(job), msg.cursor, deps.config.chunkRows);
    const counts = await upsertLedgerBatch(tx, msg.storeId, msg.importId, chunk.rows); // inserted/updated/unchanged
    await advanceCursor(tx, job.id, msg.cursor, chunk.nextCursor, counts);            // UPDATE ... WHERE cursor_position = $expected
    return chunk.nextCursor === null ? 'done' : 'more';
  });
}
```

### Pattern 2: upsert em lote com contagem (D-06)
**What:** um `INSERT ... SELECT ... FROM unnest(...) ON CONFLICT (store_id, entry_key) DO UPDATE ... WHERE values_hash IS DISTINCT FROM EXCLUDED.values_hash RETURNING (xmax = 0) AS inserted`. Linhas iguais não voltam no `RETURNING` (= "já presente").
```sql
-- Exemplo (colunas abreviadas): 1000 linhas por round-trip
INSERT INTO public.order_ledger_entries (store_id, import_id, entry_key, amount_cents, values_hash /* , ... */)
SELECT $1, $2, k, a, h FROM unnest($3::text[], $4::bigint[], $5::text[]) AS t(k, a, h)
ON CONFLICT (store_id, entry_key) DO UPDATE
  SET amount_cents = EXCLUDED.amount_cents, values_hash = EXCLUDED.values_hash, last_import_id = EXCLUDED.import_id, updated_at = now()
  WHERE public.order_ledger_entries.values_hash IS DISTINCT FROM EXCLUDED.values_hash
RETURNING (xmax = 0) AS inserted;
```
`xmax = 0` identifica inserção; a contagem de "iguais" é `tamanho do lote − linhas retornadas`. Para registrar **o que mudou** (D-06: "3 lançamentos atualizados"), guardar só o número em `imports.rows_updated`; se o dono quiser o antes/depois, tabela opcional `import_entry_changes (import_id, entry_id, previous_amount_cents, new_amount_cents)` lida antes do upsert (SELECT por `entry_key = ANY($1)`). `[ASSUMED]` que `xmax = 0` se comporta assim no Postgres do Supabase (comportamento conhecido, mas não coberto por documentação oficial; coberto por teste de integração).

### Pattern 3: ordem de operações no upload (nunca ler o corpo antes de autorizar)
`requireOrigin → requireOctetStream → requireSession → requireCsrf → bodyLimit(20 MB) → guarda de estado (UPDATE ... WHERE status='awaiting_upload' RETURNING) → put`. A composição `protectedMutation` atual termina em `requireJson` (`export const protectedMutation = [requireOrigin, requireJson, requireSession, requireCsrf] as const;`), então o upload precisa de `protectedUpload` irmã, com `application/octet-stream`. O corpo de metadados vai antes, no `POST /imports` (JSON).

### Anti-Patterns to Avoid
- **Ler o relatório inteiro numa requisição HTTP** (CPU de 10 ms no Free, 128 MB de memória): parsing só no consumidor.
- **`SELECT ... FOR UPDATE` do `imports` sem `created_by`/loja na consulta:** o consumidor é um "deputado confuso"; sempre filtrar por `id` **e** `store_id`.
- **Confiar em `Content-Type`/nome do arquivo:** tipo vem de extensão em allowlist + magic bytes (`PK\x03\x04` para XLSX; CSV = sem NUL nos primeiros 4 KB e decodifica).
- **Somar com `Number`:** tudo em `bigint` centavos; `numeric(7,4)` para taxa.
- **View com soma ou trigger para totais:** totais saem de consulta no repositório ou de função pura em `packages/auditoria`.
- **Guardar `PEDIDO_DETALHES`** ("extra order details when needed" [CITED: blog-parceiros]): conteúdo desconhecido, pode ter dado de consumidor. Não persistir (allowlist de colunas).

## Máquina de estados da importação

```
awaiting_upload ──PUT ok──► uploaded ──valida──► queued ──consumidor──► reading ──fim──► done
      │                        │                    │                     │
      │ expira 1 h             │ formato/tipo       │                     │ erro permanente / timeout
      ▼                        ▼ inválido           ▼                     ▼
   failed(upload_timeout)   rejected(unknown_format | file_too_large | bad_type)    failed(parse_error | db_error | timeout)
uploaded/queued ──hash já 'done' na loja──► duplicate   (terminal; objeto apagado na hora)
```
Terminais: `done`, `duplicate`, `rejected`, `failed`. Estados da tela: *lendo* = `awaiting_upload, uploaded, queued, reading`; *pronto* = `done` (e `duplicate` com a frase "Esse relatório já foi importado"); *recusado* = `rejected, failed` com o motivo em português mapeado de `failure_code`. Índice único parcial: **uma importação ativa por loja** (`WHERE status IN ('awaiting_upload','uploaded','queued','reading')`) evita corrida entre dois merges; a varredura do cron libera as travadas. Índice único parcial `(store_id, file_sha256) WHERE status = 'done'` implementa o "mesmo hash → no-op" mesmo sob corrida.

## Desenho de tabelas recomendado

Todas com `id uuid DEFAULT gen_random_uuid()`, `store_id` + FK `ON DELETE CASCADE` + índice, RLS `TO audry_app` com `private.is_store_member(store_id)`, `created_at`/`updated_at` mantidos pelo app, sem trigger, sem view. Nenhuma política de DELETE em `imports` (é a trilha de auditoria; o padrão de `store_ifood_plans` já é o mesmo: "Sem política de remoção").

| Tabela | Colunas principais | Constraints / índices |
|--------|-------------------|-----------------------|
| `imports` | `created_by` (FK `profiles`), `source` (`upload` agora; `email`/`api` depois), `status`, `failure_code`, `file_name` (só exibição, saneado, ≤ 120), `file_kind` (`csv`/`xlsx`), `file_size_bytes bigint`, `file_sha256 char(64)`, `storage_key`, `raw_deleted_at timestamptz`, `competence_date date` (dia 1), `ifood_store_ref text`, `rows_read`, `rows_inserted`, `rows_updated`, `rows_unchanged`, `rows_skipped`, `orders_count`, `cursor_position bigint`, `started_at`, `finished_at` | `ck_` nos enums; `uq_imports_one_active_per_store` (parcial); `uq_imports_store_id_file_sha256_done` (parcial); `idx_imports_store_id_created_at` |
| `orders` | `ifood_order_ref text` (UUID do iFood), `short_order_ref text`, `ordered_at timestamptz`, `order_date date` (São Paulo), `basket_amount_cents bigint` (cesta, **uma vez** por pedido), `sales_channel`, `payment_method`, `payment_brand`, `first_import_id`, `last_import_id` | `uq_orders_store_id_ifood_order_ref`; sem coluna derivada de cancelamento (deriva-se do ledger na Fase 3) |
| `order_ledger_entries` | `order_id` (FK, **nulo** para ocorrências avulsas), `entry_key text NOT NULL`, `occurrence smallint`, `competence_date`, `reference_date`, `fact_type`, `entry_type`, `description`, `amount_cents bigint`, `calculation_base_amount_cents bigint NULL`, `fee_rate numeric(7,4) NULL`, `affects_payout boolean`, `transaction_amount_cents bigint NULL`, `expected_transfer_date date NULL`, `title_ref text NULL`, `balance_ref text NULL`, `period_start_date`, `period_end_date`, `installment text NULL`, `responsible text NULL`, `values_hash char(64)`, `import_id` (primeira) e `last_import_id` | `uq_order_ledger_entries_store_id_entry_key`; `idx_..._store_id_reference_date`, `idx_..._order_id`, `idx_..._last_import_id` |
| `plan_screenshots` (CONTA-09) | `uploaded_by`, `storage_key`, `file_kind` (`png`/`jpeg`/`webp`), `file_size_bytes`, `file_sha256`, `status` (`pending`/`read`/`discarded`), `read_at`, `raw_deleted_at` | `idx_..._store_id`; índice parcial `WHERE status='pending'` para o runbook; app só INSERT e SELECT; quem marca `read` é o dono no painel (papel `postgres`) |
| `settlements`, `settlement_items` | **Adiar para a Fase 3.** Os campos de repasse ficam no ledger (`title_ref`, `transaction_amount_cents`, `expected_transfer_date`, `period_*`); o repasse por título é `SUM` de `transaction_amount_cents` distintos por `title_ref`, calculado em função pura ou consulta do repositório | evita modelar `settlements` antes de saber como a Fase 3 compara "previsto vs pago" |

`fee_rate`: o blog dá `PERCENTUAL_TAXA` sem unidade; o exemplo "12% sobre R$ 121,90 = R$ 14,63" sugere valor `12`. Converter para fração só depois de conferir `|valor| ≈ base × taxa` na amostra real; se não reconciliar, gravar `NULL` (não adivinhar).

**Volume:** ~10 a 30 mil linhas por mês e loja; largura de linha ≈ 300 a 400 bytes com índices ⇒ 5 a 10 MB/loja/mês (ver descoberta 10).

## Chave de idempotência (evidência e recomendação)

**Evidência de que `pedido + tipo + data` não é único:**
1. Fixture do PR 200 (dados sintéticos modelados no arquivo real, conferidos contra o Portal em 4 lojas): um pedido gera 5 linhas; duas delas são `tipo = "Cobrança"` — "Comissão do iFood" (−16) e "Taxa de transação" (−3) — com o mesmo `fato = "Venda"` e a mesma `data_criacao_pedido_associado`. [CITED: github.com/sougni-dev-br/pateo-da-luz PR 200, `ifood-conciliacao-import.test.ts`, funções `pedido()`/`cancelado()`]
2. O cancelamento total repete as mesmas descrições e tipos com sinal oposto e `fato = "Cancelamento Total"`. Sem o fato gerador, o estorno cairia na mesma chave da linha original. [idem]
3. Integrador com leitor do layout real: "Linhas idênticas são movimentos distintos (o saldo do iFood só fecha com todas elas): o motor as mantém separadas pelo número de ocorrência", e a identidade estável entre reimportações é "o instante original, pedido, fato, tipo, descrição, valor, base, percentual, saldo, responsável ... nunca a posição da linha". [CITED: github.com/trabalhosgestornocode-hash/Central-Crescer-Com-Delivery, `backend/src/modules/financeiro-v2/importacao/fontes/ifoodConciliacao.js`]
4. O blog do iFood: "events for the same order can be billed in different periods, so one order can span multiple rows" e `PARCELA_PAGAMENTO` indica parcelas. [CITED: blog-parceiros.ifood.com.br/relatorio-de-conciliacao/]
5. Ocorrências avulsas (mensalidade, pacote de anúncios, saldo devedor) **não têm pedido**: a chave literal ficaria vazia. [CITED: PR 200 `classificar()`]

**Recomendação:** `entry_key` = texto determinístico (ou `sha256` hex) de, nesta ordem, valores **normalizados** (minúsculo, sem acento, espaços colapsados):
`order_ref | '' · fact_type · entry_type · description · billing_instant_original (data_faturamento, texto como veio) · installment · occurrence`
- **Fora da chave** (mutáveis enquanto o mês está aberto, e é exatamente o que o D-06 manda atualizar): `valor`, `base_calculo`, `percentual`, `valor_transacao`, `titulo`, `id_saldo`, `data_repasse_esperada`, `impacto_no_repasse`. O blog diz que `VALOR_TRANSACAO` é atualizado todo dia enquanto o período está aberto.
- `occurrence` = posição (1, 2, …) dentro do grupo de linhas com os demais componentes iguais, **depois de ordenar o grupo por `valor` e demais campos** (ordem canônica), para que reordenar o arquivo não troque as linhas.
- `values_hash` = sha256 dos campos mutáveis acima (detecta "mesma chave, valores diferentes").
- A chave legível (`order_id`, `entry_type`, `reference_date`) continua em colunas próprias para consulta e índice.

**Pontos fracos que o plano deve cobrir com teste e aviso:** (a) arquivo mais antigo/parcial importado depois de um mais novo pode deixar linhas "a mais" nos grupos com duplicatas idênticas (D-06 manda não apagar); gravar `rows_skipped`/"linhas que já existiam e não vieram" no registro e avisar o dono quando o novo arquivo tem **menos** linhas que o maior já importado do mesmo mês; (b) confirmar na amostra real a quantidade de grupos com mais de uma linha por `(pedido, tipo, data)` e imprimir o número no teste de aceite; (c) o texto de IMPT-03 e do `modelo-de-dados.md` ("A chave única é (store_id, order_id, entry_type, reference_date)") precisa ser reescrito **com a aprovação do dono** (decisão aberta 3).

## Totais que o teste de aceite deve conferir (IMPT-02)

Todos calculados a partir do ledger, em função pura (`packages/auditoria` ou `ifood-import`), não em view:
- **Vendas:** soma de `basket_amount_cents` por pedido, uma vez, de pedidos com linha `Venda` e **sem** `Cancelamento Total` (a cesta repete em todas as linhas do pedido; entra uma vez) [CITED: PR 200 e `ifoodConciliacao.js`].
- **Taxas:** soma de `amount_cents` das linhas `Cobrança` (comissão, transação, mensalidade), já líquidas dos estornos.
- **Repasse líquido:** soma de `amount_cents` com `affects_payout = true` ("Sum VALOR for rows with payout impact") [CITED: blog-parceiros]. Conferência por título: a soma dos `amount_cents` com impacto de um `title_ref` deve igualar o `transaction_amount_cents` do título [CITED: developer.ifood.com.br api-reconciliation via trecho de busca].
- **"Importei N pedidos":** definir N = pedidos distintos com linha `Venda` e sem `Cancelamento Total` (mesma regra do PR 200). **Confirmar com o dono qual número o Portal mostra** (decisão aberta 6).
- Valores do Portal que o dono precisa fornecer (D-03): total de vendas, total de taxas, repasse do mês, quantidade de pedidos, e (se possível) o repasse por título.

## Dados do relatório: o que está confirmado e o que não está

| Item | Estado | Fonte |
|------|--------|-------|
| Caminho de exportação (Portal → Financeiro → período → Exportar; chega por e-mail em ~5 min) | Confirmado | [CITED: blog-parceiros.ifood.com.br/relatorio-de-conciliacao/] |
| 30 colunas e seus significados | Confirmado (descrições), grafia exata **não** | idem (maiúsculas com acento em `COMPETÊNCIA`/`TÍTULO` no blog) |
| Portal = `.xlsx`, uma loja e um mês por arquivo, linhas de título antes do cabeçalho possíveis | Fornecido por integradores | [CITED: PR 200; `formatosHomologados: ["xlsx"]` em `ifoodConciliacao.js`] |
| API `reconciliation` = CSV `.gz`, separador `;`, datas ISO 8601, campos em minúsculas, um arquivo por competência | Fornecido por trecho do doc oficial (página 403) | [CITED: developer.ifood.com.br api-reconciliation via WebSearch] |
| `competencia` como texto `AAAA-MM` | Visto em fixtures de integrador | [CITED: PR 200] |
| Valores de `fato_gerador` | `Venda`, `Cancelamento Total`, `Cancelamento Parcial`, `Ocorrência Avulsa`, `Ressarcimento/Indenização`, `Fechamento`, `Carregamento de Saldo Devedor` | [CITED: PR 200 e doc oficial via trecho]; lista **não exaustiva** |
| Valores de `tipo_lancamento` | `Cobrança`, `Subsídio`, `Retenção`, `Entrada Financeira`, `Ajuste Pontual`, `Reembolso`, `Ressarcimento`, `Ocorrência` | idem; **não exaustiva** |
| `descricao_lancamento` | `Comissão do iFood`, `Taxa de transação`, `Promoção custeada pela loja`, `Promoção custeada pelo iFood`, `Taxa entrega iFood`, `Entrada Financeira`, `Mensalidade`, `Saldo devedor de períodos anteriores`, pacote de anúncios | idem |
| `impacto_no_repasse` | `SIM`/`NÃO` | [CITED: `ifoodConciliacao.js` "impacto_no_repasse deve ser SIM ou NÃO"] |
| Separador, codificação e formato decimal do **arquivo do Portal** | **Não confirmado** | exige a amostra real (D-03) |
| D-02 (dono abrir os docs oficiais) | **Pendente**: este agente não pode passar o anti-robô; pedir ao dono para colar o texto das páginas Financial (reconciliation, definitions) no chat ou salvar em `dados-privados/` | — |

Tudo marcado "não exaustiva" ou "não confirmado" entra no Assumptions Log. O `column-map` traz `required` e `optional` e uma lista de **sinônimos** por coluna; valor de enum desconhecido **nunca é descartado**: grava com o texto normalizado e conta em `rows_unclassified` para o dono ver.

## Estimativa de tempo e estratégia de pedaços

Premissas: mês de ~1.500 pedidos, 10 a 30 mil linhas, XLSX de 2 a 5 MB (zip) / 15 a 40 MB descomprimido, CSV de 3 a 8 MB. **Todos os números abaixo são [ASSUMED]** até o spike S1 e a amostra real.

| Etapa | CPU estimada (Paid / local) | Relógio estimado |
|-------|------------------------------|------------------|
| Recebimento e `put` do objeto (stream) | ~1 a 3 ms (repasse de stream) | 1 a 4 s (rede móvel) |
| Fila → consumidor (`max_batch_size: 1`, `max_batch_timeout: 1`) | — | < 2 s |
| Inflate do zip (fflate, ~150 MB/s) | 0,1 a 0,3 s | idem |
| Scanner de `<row>/<c>` + normalização de 30 mil linhas | 0,5 a 1,5 s | idem |
| Gravação: 15 a 30 lotes de 1.000 linhas (round-trip Hyperdrive, 20 a 60 ms cada) | baixo | 1 a 2 s |
| **Total XLSX real** | **~1 a 3 s** | **~5 a 10 s** (meta do aceite: < 60 s) |

**Paid / local:** um único pedaço grande para XLSX (`IMPORT_CHUNK_ROWS` alto, evita reinflar o zip por pedaço) e pedaços de 2.000 a 5.000 linhas no CSV. **Free (dev hospedado):** só CSV, pedaços de ~100 a 300 linhas (a calibrar no spike); o XLSX real falha por CPU (aceito na D-04) e a falha vira `failed(timeout)` com mensagem clara ("Esse arquivo é grande demais para o ambiente de teste"), nunca estado preso.

**Chunking por formato:** CSV → cursor em **bytes** (leitura por faixa, custo proporcional ao pedaço). XLSX → cursor em **índice de linha** (para retomar, reinflar e descartar até a linha N, custo O(N); por isso no Paid usar um pedaço só e só retomar se a invocação morrer).

**Filas (Free):** 10.000 operações/dia; 3 por mensagem ⇒ ~3.300 mensagens/dia; um arquivo de 15 mil linhas em pedaços de 200 = 75 mensagens ≈ 225 operações [CITED: developers.cloudflare.com/queues/platform/pricing]. Retenção de 24 h no Free: reenfileirar sempre o próximo pedaço, nunca agendar com `delaySeconds` longo.

**Wrangler (nos dois ambientes, pois bindings não herdam do topo para `env.dev`):** produtor e consumidor da fila de importação (`max_batch_size: 1`, `max_retries` 3, `max_batch_timeout: 1`), binding do `RAW_FILES` (se R2), `triggers.crons` (diário 03:00 UTC para expurgo; `*/5` para varredura de travados; Free permite 5 crons por conta [CITED: developers.cloudflare.com/workers/platform/limits]); `export default { fetch, queue, scheduled }` em `apps/api/src/index.ts` (hoje só `fetch`).

## Mecanismo de expurgo de 90 dias (IMPT-07)

1. **Cron diário** chama `claim_expired_raw_files(500)` (função definer: `imports` e `plan_screenshots` com `raw_deleted_at IS NULL AND created_at < now() - interval '90 days'`).
2. `RawFileStore.deleteMany(keys)` (lotes de até 1.000).
3. `mark_raw_files_deleted(kind, ids)` grava `raw_deleted_at = now()`. Ordem importa: apagar o objeto **antes** de marcar (se o passo 2 falhar, o próximo cron tenta de novo; objeto ausente não é erro).
4. R2: regra de *lifecycle* em 91 dias nos prefixos `reports/` e `prints/` como rede de segurança (aplicada pelo dono com `wrangler r2 bucket lifecycle add` ou painel; exige token com permissão de escrita no R2; não existe no local). Supabase: sem equivalente, só o cron.
5. `rejected`/`duplicate`/`failed`: objeto apagado na hora do estado terminal (não esperam 90 dias).
6. Teste: relógio injetado, fronteira exata (89 dias 23 h não expira; 90 dias expira), idempotência (rodar duas vezes), falha parcial do `delete`.

## Segurança: entradas para o modelo de ameaças (STRIDE)

| Ameaça | STRIDE | Mitigação recomendada |
|--------|--------|----------------------|
| Upload para importação de outra loja (IDOR no `importId`/`storeId`) | Elevation / Info disclosure | `importId` só resolvido sob RLS com `storeId`; 404 uniforme; rota nova entra no `idor-route-registry.test.ts` (ele exige corpo JSON válido em `VALID_BODIES`; precisa de extensão para PUT binário) |
| CSRF/Origin no PUT binário | Tampering | `protectedUpload` (Origin exato, `application/octet-stream`, sessão, CSRF HMAC) antes de tocar no corpo |
| Arquivo disfarçado (HTML/SVG/executável com extensão `.csv`) | Tampering / EoP | extensão em allowlist + magic bytes + decodificação; nunca servido de volta ao navegador (não há rota de download na fase) |
| Zip bomb / XML bomb / `<!ENTITY>` / zip slip / macro | DoS / Tampering | limites do leitor (entradas, tamanho, razão), rejeita DOCTYPE, só lê nomes de entrada fixos vindos de `workbook.xml.rels` sanitizados, nunca grava em disco |
| Arquivo enorme / muitas linhas / linha gigante | DoS | 20 MB no `bodyLimit` e na checagem do `Content-Length` (411 sem ele), 100 mil linhas, 64 KB por linha |
| Enxurrada de uploads e de importações | DoS | `RateLimitStore` (DO `AuthThrottle`) por loja e por usuário em `POST /imports` e `PUT /file`; uma importação ativa por loja; teto de arquivos pendentes; varredura de `awaiting_upload` |
| Fila: mensagem forjada ou reentregue | Spoofing / Repudiation | só o nosso Worker produz; Zod `.strict()`; `imports.created_by == userId`; cursor com CAS; no-op em reentrega |
| Consumidor com `userId` da mensagem | Spoofing | a mensagem não ganha poder novo: a RLS decide; `userId` conferido contra a linha; nenhum JWT na fila |
| Credencial privilegiada de storage (caminho B) | Info disclosure | segredo só via `wrangler secret`; escopo do Worker; rotação documentada; nunca em log; gitleaks |
| Vazamento por log | Info disclosure | `LogFields` fechado: só `traceId`, `importId`, `status`, contagens, `failure_code`; nunca nome de arquivo, conteúdo, `storage_key` |
| Dado pessoal em coluna do relatório (`PEDIDO_DETALHES`, nome) | Info disclosure | allowlist de colunas persistidas; D-03: conferir a fixture anonimizada; `CNPJ`/`LOJA_ID` são da loja, não do consumidor |
| CSV/fórmula injection (`=`, `+`, `-`, `@`) | Tampering | Nesta fase **não há exportação**: texto fica como texto, exibido por React (escapa). O **sinal `-` de valores é legítimo**: não "sanear" campos numéricos. Deixar pronta a função `escapeSpreadsheetCell` para a planilha de provas (Fase 4) e **não** reutilizá-la na ingestão |
| Nome de arquivo malicioso | Tampering | só exibição; saneado (controle/`..`/`/`/`\` removidos, ≤ 120); chave do objeto gerada no servidor |
| Print de plano com EXIF/payload | Info disclosure | allowlist `png/jpeg/webp` por magic bytes, ≤ 8 MB, sem SVG/HEIC; não servido de volta; reprocessamento de imagem fica como risco aceito (Workers não reprocessa sem serviço de imagens) [ASSUMED] |
| Relatório de **outra** loja do iFood no mesmo cadastro Audry | Tampering | gravar `ifood_store_ref` (de `loja_id`) em `imports`; se a loja já tem importação `done` com outro valor, recusar com texto próprio (decisão aberta 5) |
| Dono "forja" números do próprio relatório | Tampering | fora do modelo: só prejudica a si mesmo; mitigação é guardar hash e arquivo bruto por 90 dias para as provas da Fase 4 |

ASVS (nível 1): V4 Acesso (RLS + 404), V5 Validação (Zod, magic bytes, limites), V12 Arquivos e recursos (upload, zip/XML, retenção), V13 API (rate limit, idempotência), V7 Logs (allowlist), V6 Criptografia (hash SHA-256 nativo; nenhuma cifra nova; sem segredo novo no caminho C).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Descompressão do zip do XLSX | inflate/zip próprio | `fflate` (`unzipSync` com `filter`, ou `Unzip` em stream) | DEFLATE, data descriptors e limites já resolvidos e testados |
| SHA-256 do arquivo | hash em JS | `crypto.subtle.digest` (cliente) e `crypto.DigestStream` ou `sha256` do `put` do R2 (Worker) | nativo, quase sem CPU, não retém o corpo [CITED: developers.cloudflare.com/workers/runtime-apis/web-crypto] |
| Limite de corpo | contador manual de bytes | `bodyLimit` do Hono + `Content-Length` obrigatório | trata corpo em stream e responde 413 |
| Contadores de taxa | mapa em memória | `RateLimitStore` (DO `AuthThrottle`) já existente | isolates não compartilham memória |
| Retentativa e ordem de mensagens | laço próprio com timers | Queues (`retry({delaySeconds})`, `max_retries`) | semântica de entrega ao menos uma vez já resolvida |
| Agendamento | `setInterval` | Cron Triggers | Workers não têm processo residente |
| Expurgo | `DELETE FROM storage.objects` | API/S3 (`DeleteObjects`) ou R2 `delete`/lifecycle | SQL deixa o objeto órfão (descoberta 2) |
| Totais financeiros | `Number`/`toFixed` | `bigint` centavos + aritmética decimal por dígitos | exigência do projeto (sem ponto flutuante) |

**Key insight:** o que o projeto **deve** escrever é pequeno e estreito (tokenizador de CSV, scanner de SpreadsheetML, mapeamento de colunas, chave de idempotência); o que é "infra de arquivo" (zip, hash, fila, cron, retenção) já existe pronto.

## Common Pitfalls

### Pitfall 1: a chave do IMPT-03 apaga lançamentos
**What goes wrong:** duas linhas `Cobrança` do mesmo pedido viram uma; totais de taxa ficam menores que o Portal.
**Why it happens:** a chave "pedido + tipo + data" não distingue comissão de taxa de transação, nem a linha original do estorno.
**How to avoid:** `entry_key` com fato, descrição e ocorrência (seção da chave); teste com a fixture que reproduz `pedido()`/`cancelado()`.
**Warning signs:** `rows_unchanged` > 0 na **primeira** importação de um arquivo; soma de taxas ≠ Portal.

### Pitfall 2: ponto flutuante no dinheiro do XLSX
**What goes wrong:** `12.339999999999998` vira 1233 em vez de 1234; `1.005 * 100` vira 100.
**How to avoid:** converter do texto, por dígitos, com arredondamento explícito (meio para longe do zero); teste de propriedade ("para todo centavo inteiro n, `parse(format(n)) == n`") e casos de 17 dígitos.

### Pitfall 3: separador decimal ambíguo
**What goes wrong:** `1.500` lido como 1,5 ou 1500 conforme o arquivo (pt-BR vs API).
**How to avoid:** estilo decimal detectado por arquivo; ambíguo → recusar o arquivo (não adivinhar).

### Pitfall 4: datas em UTC viram o dia errado
**What goes wrong:** `2026-10-31T23:30:00-03:00` vs `...Z`: o pedido cai no mês seguinte.
**How to avoid:** instante com fuso → converter para `America/Sao_Paulo`; sem fuso → tratar como escrito (comportamento do integrador para débitos de anúncio); data pura → como veio. A competência vem do campo `competencia`, não da data da linha.

### Pitfall 5: lojas ou meses misturados no mesmo arquivo
**What goes wrong:** soma de duas lojas ou dois meses.
**How to avoid:** `competencia` única e `loja_id` único por arquivo; senão `rejected` com texto claro ("Envie um mês por vez") — o PR 200 faz o mesmo ("mais de uma competência").

### Pitfall 6: Workers Free mata o consumidor no meio e o import fica "lendo" para sempre
**How to avoid:** CAS de cursor (reentrega é no-op), varredura de 5 min marcando `failed(timeout)`, mensagem ao dono; nunca depender do `max_retries` esgotado (a mensagem some em 24 h no Free).

### Pitfall 7: SigV4 e corpo em stream (caminho B)
**What goes wrong:** `PutObject` sem `Content-Length`/hash assinado falha ou o Supabase recusa `UNSIGNED-PAYLOAD`.
**How to avoid:** spike S2; repassar o corpo por `FixedLengthStream` (comprimento conhecido); se não funcionar, `put` de objetos ≤ 20 MB com `arrayBuffer()` (cabe nos 128 MB, mas custa memória e CPU).

### Pitfall 8: `idor-route-registry.test.ts` falha ao entrar rota binária
**What goes wrong:** o teste varre `app.routes` com `:storeId` e exige corpo JSON válido por rota; um `PUT` binário falha antes de testar o 404.
**How to avoid:** estender `VALID_BODIES` com um corpo `Uint8Array` e `Content-Type` por rota, ou um campo de "tipo de corpo".

### Pitfall 9: CSP e service worker
**How to avoid:** manter `connect-src 'self'` (por isso o upload passa pelo Worker); o service worker da Fase 6 não pode interceptar `PUT /api/*`; hoje não há SW.

### Pitfall 10: aceitar 20 MB no Free e estourar o relógio do usuário
**How to avoid:** `Content-Length` obrigatório, `bodyLimit` 20 MB, tempo de espera do XHR de 5 min, botão "Tentar de novo" que reinicia do zero; mensagem pt-BR para queda de rede.

### Pitfall 11: runbook SQL do print copia dado pessoal
**How to avoid:** SQL que lista só `id`, `store_id`, `created_at`, `file_kind` (sem nome, sem e-mail); um teste de integração executa os dois SQLs do runbook contra o banco local (o runbook "quebra" no teste, não na hora do dono).

## Code Examples

### Chave de idempotência (determinística, sem float)
```ts
// Exemplo: buildEntryKey({ orderRef: 'abc', factType: 'Venda', entryType: 'Cobrança', description: 'Comissão do iFood',
//                          billingInstant: '2026-10-06T12:00:00Z', installment: '', occurrence: 1 })
export function buildEntryKey(parts: EntryKeyParts): string {
  const norm = (value: string): string =>
    value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
  return [parts.orderRef, parts.factType, parts.entryType, parts.description, parts.billingInstant, parts.installment]
    .map(norm)
    .concat(String(parts.occurrence))
    .join('|');
}
```

### Upload pelo Worker para R2 (caminho C), com hash conferido e sem sobrescrever
```ts
// Source: developers.cloudflare.com/r2/api/workers/workers-api-reference (put: ReadableStream com Content-Length; opção sha256; onlyIf)
const length = Number(c.req.header('content-length'));
if (!Number.isInteger(length) || length <= 0 || length > MAX_BYTES) throw new PayloadTooLargeError(`content-length ${String(length)} outside 1..${MAX_BYTES}`);
const stored = await c.env.RAW_FILES.put(importRow.storageKey, c.req.raw.body, {
  sha256: importRow.fileSha256,                       // o R2 recusa se o conteúdo não bater com o hash declarado
  httpMetadata: { contentType: 'application/octet-stream' },
  onlyIf: { etagDoesNotMatch: '*' },                  // não sobrescreve (put devolve null se a chave existir)
});
```

### Composição do Worker (fila + cron) — `apps/api/src/index.ts`
```ts
// Hoje: export default { fetch: app.fetch } satisfies ExportedHandler<Cloudflare.Env>;
export default {
  fetch: app.fetch,
  queue: (batch, env, ctx) => handleImportQueue(batch, env, ctx, jobDeps),
  scheduled: (event, env, ctx) => handleScheduled(event, env, ctx, jobDeps),
} satisfies ExportedHandler<Cloudflare.Env>;
```

### Cliente: progresso do upload (XHR, mesma origem, CSP intacta)
```ts
// fetch() não expõe progresso de envio; XHR sim. connect-src 'self' cobre XHR mesma origem.
xhr.upload.onprogress = (event) => onProgress(event.lengthComputable ? event.loaded / event.total : null);
xhr.setRequestHeader('X-CSRF-Token', csrfToken);
xhr.setRequestHeader('Content-Type', 'application/octet-stream');
xhr.send(file); // File/Blob: o navegador define Content-Length
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Cloudflare Queues só no Workers Paid | Disponível no Workers Free (10.000 operações/dia, retenção fixa de 24 h) | confirmado nos docs de 2026-12 | dev hospedado pode usar fila sem pagar |
| `service_role` para operações de servidor no Supabase | chaves `sb_secret_` (substituta) e chaves S3 de Storage | 2025-2026 | no projeto continuam proibidas na aplicação (ADR-001) |
| SheetJS publicado no npm | só no CDN da SheetJS; npm parado em 0.18.5 | desde 2023 | não instalar `xlsx` do npm |
| R2 a US$ 0,015/GB-mês | US$ 0,0185 a partir de 2027-01-01 | changelog 2026-12-08 | irrelevante no tier grátis |

**Deprecated/outdated:** `xlsx@0.18.5` do npm (CVEs); chave de idempotência "pedido + tipo + data" (colide).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Consumidor de fila no Workers Free tem 10 ms de CPU (a página de Queues não distingue por plano) | Descobertas 8; Estimativa | Se for 30 s, o Free aguenta XLSX real e o desenho fica mais simples; se for 10 ms, o desenho já cobre |
| A2 | Repassar `request.body` ao R2/S3 gasta CPU desprezível (< 10 ms para 20 MB) | Pergunta aberta 1 | Se gastar mais, upload de arquivo grande falha no Free (afeta só dev hospedado, D-04) |
| A3 | Layout real do XLSX do Portal = colunas dos integradores (nomes minúsculos com `_`, datas como texto ISO, `competencia` `AAAA-MM`) | Dados do relatório | O `column-map` muda; o pipeline não (D-01) |
| A4 | Listas de valores de `fato_gerador`/`tipo_lancamento`/`descricao_lancamento` | Dados do relatório | Linhas novas caem em "não classificado"; totais de taxas podem divergir até mapear |
| A5 | Unidade de `PERCENTUAL_TAXA` (12 vs 0,12) | Tabelas | `fee_rate` errado; mitigação: conferir `valor ≈ base × taxa` na amostra |
| A6 | `windows-1252` disponível em `TextDecoder` do Workers | CSV | CSV em latin1 quebra acentos; fallback manual de 128 bytes |
| A7 | `xmax = 0` no `RETURNING` distingue inserção de atualização no Postgres do Supabase | Pattern 2 | Contagem inserido/atualizado errada; cobrir com teste `test:db` |
| A8 | `SigV4` com `UNSIGNED-PAYLOAD` e corpo em stream funciona no S3 do Supabase | Pergunta aberta 1 (caminho B) | Cair para `arrayBuffer()` (mais CPU/memória) |
| A9 | R2 exige cartão para assinar o R2 (a doc só diz "complete o checkout") | Pergunta aberta 1 | Se não exigir, o argumento contra C diminui |
| A10 | O painel da Cloudflare mostra imagem do objeto R2 | Pergunta aberta 1 | O dono baixa o arquivo para ler o print |
| A11 | `sharedStrings` de 25 mil linhas cabe confortavelmente em 128 MB | XLSX | Pode precisar de leitura sob demanda por índice |
| A12 | Velocidades (inflate ~150 MB/s, scanner 50 a 100 MB/s, round-trip Hyperdrive 20 a 60 ms) | Estimativa | Tempo real maior; o critério local de 60 s tem folga de ~6x |
| A13 | `fflate` 0.8.3 sem *attestations* é seguro de usar | Package Audit | O dono decide no portão; plano B é `sax` + inflate nativo `DecompressionStream('deflate-raw')` (a confirmar) |

## Open Questions

1. **Onde guardar os brutos?** (decisão do dono; bloqueia a Wave 1 de infraestrutura)
   - Sabemos: A é inviável sem alargar CSP e sem segredo; B e C funcionam; C não exige segredo mas muda a ADR.
   - Falta: aceite do dono e, para B, o spike S2.
   - Recomendação: checkpoint no início do plano; construir `RawFileStore` e o fake primeiro, o adaptador depois da decisão.

2. **CPU do consumidor de fila no Workers Free.** Spike S1 (30 min): Worker mínimo no `audry-dev`, medir `cpuTime` (Workers Logs) de um `put` de 5 MB e de um pedaço de 200 linhas.

3. **Layout real do Portal.** Pendente D-02 (docs oficiais) e D-03 (mês real). Até lá, fixture sintética gerada por script determinístico, no formato do PR 200 e com o cabeçalho em maiúsculas e minúsculas.

4. **Mês aberto.** O Portal diz que o mês corrente fica incompleto até fechar. Mostrar aviso "mês ainda aberto" quando `competence_date` = mês corrente em São Paulo? (decisão de produto; baixa urgência.)

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | tudo | ✓ | v26.13.0 | — |
| pnpm | monorepo | ✓ | 12.17.0 | — |
| Docker (daemon) | `supabase start`, `pnpm test:db`, smoke | ✓ (daemon respondeu na sessão) | Docker 29.9.3 | — |
| Supabase CLI | stack local | ✓ (em `node_modules/.bin`) | 3.6.0 | — |
| wrangler | filas, cron, R2 locais | ✓ (`apps/api/node_modules/.bin`) | 4.172.1 | — |
| Cloudflare Queues (Free) | consumidor | ✓ (conta do dono, plano Free) | — | local (`wrangler dev`) |
| Cloudflare R2 | caminho C | ✗ até o dono assinar o R2 (cartão) | — | caminho B |
| Chaves S3 do Supabase | caminho B | ✗ (dono gera no painel) | — | caminho C |
| Mês real anonimizado + totais | IMPT-02 | ✗ | — | fixture sintética até o fechamento (a fase **não fecha** sem ele, D-03) |
| `scripts/lib/cdp-browser.mjs` com upload de arquivo | smoke `import` | Não verificado: não achei `setFileInputFiles` no driver | — | adicionar `DOM.setFileInputFiles` ao driver (Wave 0) |

**Missing dependencies with no fallback:** mês real e totais do Portal (para fechar a fase).
**Missing dependencies with fallback:** R2 ↔ chaves S3 (um dos dois, conforme a decisão).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (`projects` no root) |
| Config file | `vitest.config.ts` por pacote; `packages/db/vitest.integration.config.ts` para o banco |
| Quick run command | `pnpm --filter @audry/ifood-import test` (puro) / `pnpm --filter @audry/api test` |
| Full suite command | `pnpm test` (unitário) e `pnpm test:db` (Postgres local, Docker) |
| Smoke | `pnpm smoke:local --flow import` (a criar; precisa de `pnpm db:start`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| IMPT-01 | tamanho > 20 MB, extensão, magic bytes, `Content-Length` ausente | unit/API (Hono `app.request`) | `pnpm --filter @audry/api test -- imports-upload` | ❌ Wave 0 |
| IMPT-01 | arrastar/escolher, barra, lista "Relatórios enviados" | component (jsdom) | `pnpm --filter @audry/web test -- imports` | ❌ Wave 0 |
| IMPT-01 | IDOR em todas as rotas novas com `:storeId` | unit | `pnpm --filter @audry/api test -- idor-route-registry` | ✅ (estender) |
| IMPT-02 | totais == `expected-totals.json` da fixture (vendas, taxas, repasse, pedidos) | unit (puro) | `pnpm --filter @audry/ifood-import test -- totals` | ❌ Wave 0 (fixture sintética; **real no fechamento**) |
| IMPT-02 | pipeline completo < 60 s no stack local | integração + smoke | `pnpm test:db -- import-pipeline` / `pnpm smoke:local --flow import` | ❌ Wave 0 |
| IMPT-03 | reimportar mesmo arquivo → `duplicate`, 0 mudanças; arquivo novo mesmo mês → insere/atualiza/mantém; reordenar linhas não muda chaves; grupos de linhas idênticas | unit + `test:db` | `pnpm test:db -- ledger-merge` | ❌ Wave 0 |
| IMPT-04 | CSV de outro relatório, XLSX sem cabeçalho, binário, zip bomb, `<!DOCTYPE>` → `rejected` | unit | `pnpm --filter @audry/ifood-import test -- unknown-format` | ❌ Wave 0 |
| IMPT-05 | transições da máquina de estados, CAS de cursor, reentrega, varredura de travados | unit (fakes) + `test:db` | `pnpm --filter @audry/api test -- import-state` | ❌ Wave 0 |
| IMPT-05 | polling e textos "Lendo seu relatório…" / "Importei 1.482 pedidos de novembro" | component | `pnpm --filter @audry/web test -- import-status` | ❌ Wave 0 |
| IMPT-07 | fronteira de 90 dias com relógio injetado, idempotência, falha parcial; funções definer só devolvem expirados | unit + `test:db` | `pnpm test:db -- raw-file-purge` | ❌ Wave 0 |
| IMPT-07 | contrato do `RawFileStore` (fake e adaptador real) | contrato | `pnpm --filter @audry/api test -- raw-file-store` | ❌ Wave 0 |
| IMPT-08 | cada estado terminal grava origem/status/contagens; `imports` sem DELETE para `audry_app` | `test:db` | `pnpm test:db -- imports-audit` | ❌ Wave 0 |
| CONTA-09 | upload de print (png/jpeg/webp), recusa SVG/HEIC/> 8 MB, texto "Recebemos seu print…", loja alheia 404 | unit/API + component | `pnpm --filter @audry/api test -- plan-screenshots` | ❌ Wave 0 |
| CONTA-09 | os 2 SQLs do runbook executam no banco local | `test:db` | `pnpm test:db -- plan-screenshot-runbook` | ❌ Wave 0 |
| RLS (CONTA-12 estendido) | usuário da loja A não lê/altera/apaga `imports`, `orders`, `order_ledger_entries`, `plan_screenshots` da loja B; RLS em 100% das tabelas novas | `test:db` | `pnpm test:db` | ✅ (estender o teste de catálogo) |
| Manual | artigo 4 publicado, artigo 2 atualizado, prints fictícios | doc test | `pnpm test -- manual-articles` | ✅ (`tests/docs/manual-articles.test.ts`, estender) |
| Manual | upload real no celular (Android e iPhone) e leitura do print pelo painel | manual (roteiro) | `docs/operacao/teste-em-aparelhos.md` (nova seção) | ✅ estender |

### Sampling Rate
- **Por commit de tarefa:** o `test` do pacote tocado (< 30 s).
- **Por merge de onda:** `pnpm test` + `pnpm test:db` + `pnpm lint` + `pnpm typecheck` + `pnpm check:secrets`.
- **Gate da fase:** tudo verde + `pnpm smoke:local --flow import` + fixture **real** anonimizada com os totais do Portal (D-03) + checklist de pré-produção (Workers Paid, import real no hospedado, lifecycle R2 aplicado ou cron validado).

### Wave 0 Gaps
- [ ] `packages/ifood-import` (pacote, `vitest.config.ts`, fixture sintética determinística e `expected-totals.json`)
- [ ] fakes nomeados: `InMemoryRawFileStore`, `FakeImportQueue`, `FixedClock`
- [ ] driver CDP: `DOM.setFileInputFiles` para o smoke `import`
- [ ] extensão do `idor-route-registry.test.ts` para corpo binário
- [ ] spikes S1 (CPU no Free) e S2 (SigV4 no Supabase, só se caminho B)
- [ ] checkpoint do dono: armazenamento, pacote `fflate`, chave de idempotência, funções definer

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no (sessão já existe) | `requireSession` existente |
| V3 Session Management | sim (reuso) | cookies `__Host-`, CSRF HMAC no PUT |
| V4 Access Control | sim | RLS `is_store_member` + 404 uniforme + teste IDOR |
| V5 Input Validation | sim | Zod `.strict()` (JSON e fila), magic bytes, limites de zip/XML/CSV |
| V6 Cryptography | sim (mínimo) | SHA-256 nativo; **sem** cifra nova; segredo S3 só no caminho B |
| V12 Files and Resources | sim | allowlist, nome aleatório, privado, retenção 90 dias, sem download |
| V13 API | sim | rate limit, idempotência, `Cache-Control: no-store` |

### Known Threat Patterns for {Workers + Queues + Storage + Postgres RLS}

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| IDOR em `importId` | Elevation | RLS + `storeId` na consulta + 404 |
| Mensagem de fila forjada/reentregue | Spoofing/Tampering | só produtor interno, Zod, CAS de cursor |
| Zip/XML bomb | DoS | limites e recusa de DOCTYPE |
| Upload de conteúdo ativo | Tampering | magic bytes + nunca servir de volta |
| Segredo de storage vazado | Info disclosure | `wrangler secret`, rotação, gitleaks (ou caminho C sem segredo) |
| Log com dado do arquivo | Info disclosure | `LogFields` fechado |

## Perguntas e decisões em aberto para o dono (resumo)

1. **Armazenamento dos brutos** (bloqueia a infraestrutura): recomendação **R2 pelo Worker** (muda a ADR-001; exige cartão; região fora do Brasil; prints lidos no painel da Cloudflare) **ou** Supabase Storage pelo Worker com chave S3 no servidor (não muda a ADR; novo segredo; `aws4fetch`). Em ambos, o arquivo passa pelo Worker (muda a D-05). Alternativa A (D-05 literal) não recomendada: exige alargar a CSP e ainda precisa de segredo para o consumidor/cron.
2. **Portão de pacotes:** aprovar `fflate` (fixar `0.8.3`; checkpoint por `SUS too-new`); `aws4fetch` só no caminho Supabase. Rejeitados por motivo técnico: SheetJS (CVE), ExcelJS (peso/Node), `read-excel-file` (`SUS`).
3. **Chave de idempotência:** aprovar a troca de "pedido + tipo + data" por `entry_key` com fato gerador, descrição, instante de faturamento, parcela e ocorrência, e a reescrita de IMPT-03/D-06/`modelo-de-dados.md`.
4. **Funções `SECURITY DEFINER` do expurgo** (`claim_expired_raw_files`, `mark_raw_files_deleted`): aprovar, ou preferir um papel `audry_jobs` com segunda conexão.
5. **Relatório de outra loja do iFood:** aprovar a regra "recusar quando `ifood_store_ref` diverge" e o texto ("Esse relatório é de outra loja. Envie o da sua loja.").
6. **Definição de "pedidos importados"** (vendas sem cancelamento total?) e quais totais o Portal mostra, para o teste de aceite.
7. **Documentação oficial (D-02):** abrir `developer.ifood.com.br/pt-BR/docs/guides/modules/financial/api-reconciliation` e `.../definitions` no navegador do app e colar aqui o texto das tabelas de campos e dos valores de `fato_gerador`/`tipo_lancamento`.
8. **Mês real (D-03):** exportar um mês fechado para `dados-privados/`, anotar vendas, taxas, repasse e quantidade de pedidos do Portal; informar se o arquivo veio `.xlsx` ou `.csv`.
9. **Informativo:** a estimativa de armazenamento da ADR-001 está ~10x abaixo do cálculo (descoberta 10).

## Sources

### Primary (HIGH confidence)
- Repositório (lido nesta sessão): `02-CONTEXT.md`, `REQUIREMENTS.md`, `STATE.md`, `ADR-001`, `docs/funcionalidades/02-entrada-de-dados.md`, `modelo-de-dados.md`, `apps/api/wrangler.jsonc`, `packages/db/src/with-user-tx.ts`, `apps/api/src/shared/http/protected-mutation.ts`, `require-json.ts`, `apps/web/public/_headers`, `supabase/migrations/20261211130000...`, `...130200...`, `...130400...`, skills `seguranca` e `backend` e `database` (seção 0), `01-16-SUMMARY.md`
- developers.cloudflare.com: `workers/platform/limits`, `queues/platform/limits`, `queues/platform/pricing`, `r2/pricing`, `r2/get-started`, `r2/buckets/object-lifecycles`, `r2/buckets/data-location`, `r2/api/workers/workers-api-reference`, `workers/runtime-apis/web-crypto`
- supabase.com/docs: `storage/s3/authentication`, `storage/s3/compatibility`, `storage/management/delete-objects`, `storage/security/access-control`, `storage/uploads/standard-uploads`, `storage/uploads/file-limits`
- npm registry (`npm view`, advisories bulk) e `gsd-tools query package-legitimacy check`

### Secondary (MEDIUM confidence)
- blog-parceiros.ifood.com.br/relatorio-de-conciliacao (fonte oficial do iFood, lida; sem enumerações nem formato do arquivo)
- github.com/sougni-dev-br/pateo-da-luz PR 200 (leitor de XLSX conferido contra o Portal em 4 lojas, fixtures sintéticas) e github.com/trabalhosgestornocode-hash/Central-Crescer-Com-Delivery (`ifoodConciliacao.js`, layout real e ocorrência) — integradores independentes, concordam entre si
- WebSearch com trechos de `developer.ifood.com.br/.../api-reconciliation` (a página em si não foi lida: 403 anti-robô, não contornado)
- WebSearch: GitLab/Snyk/SheetJS advisories (CVE-2023-30533, CVE-2024-22363)

### Tertiary (LOW confidence)
- Exigência de cartão para assinar o R2 (WebSearch sobre a FAQ de billing e post de comunidade de 2025); velocidades de parsing e CPU (estimativas, ver Assumptions Log)

## Metadata

**Confidence breakdown:**
- Standard stack: MEDIUM — versões e CVEs verificados no registro; o leitor próprio de XLSX ainda não foi exercitado numa amostra real
- Architecture: MEDIUM — limites de Cloudflare e Supabase confirmados em docs; CPU do consumidor no Free e SigV4 no Supabase dependem de spikes
- Pitfalls: HIGH — chave de idempotência, ponto flutuante, datas e zip/XML têm evidência direta ou são regras conhecidas

**Research date:** 2026-12-14
**Valid until:** 2026-12-28 (limites de plano, preços do R2 e versões do `fflate` mudam rápido; o preço do R2 muda em 2027-01-01)
