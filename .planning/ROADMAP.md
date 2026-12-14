# Roadmap: Audry

## Overview

A jornada vai de uma base segura até o produto completo para o dono de delivery, em fatias verticais (banco, API, tela e artigo do manual em cada fase), na ordem do README de funcionalidades. Primeiro vem a fundação do monorepo com login sem senha, cadastro da loja e isolamento total entre lojas (Fase 1). Em seguida o dono leva o relatório de conciliação do iFood para dentro da Audry (Fase 2) e passa a ver "A Audry achou R$ X" com provas (Fase 3), pede o dinheiro de volta pelo fluxo guiado (Fase 4) e enxerga o lucro de verdade por prato e por canal (Fase 5). Depois a Audry vira app instalável no celular (Fase 6), ganha o atalho do e-mail encaminhado (Fase 7), passa a cobrar assinatura (Fase 8) e fecha o pré-lançamento com ajuda, privacidade e exclusão de conta (Fase 9). Os avisos por push, WhatsApp e e-mail encerram o v1 logo após o MVP (Fase 10). A conexão direta pela API do iFood fica para o v2, depois da homologação do módulo Financeiro.

**Definição de pronto de toda fase:** testes passando (`pnpm test`), revisão de segurança (skill `seguranca`, seção 9) e o artigo do manual (`docs/manual/`) criado ou atualizado. Os números dos artigos citados abaixo seguem a tabela de `docs/funcionalidades/11-manual-do-usuario.md`.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Fundação + Conta e loja** - Monorepo, CI, landing de vendas, login sem senha pelo Worker, cadastro da loja em 3 passos e isolamento total entre lojas (completed 2026-12-13)
- [ ] **Phase 2: Importação do relatório** - Upload do relatório de conciliação do iFood, idempotente, com estado, auditoria e print do "Meu plano"
- [ ] **Phase 3: Achados** - Seis regras de auditoria, o total "A Audry achou R$ X", lista, detalhe com provas e plano estimado
- [ ] **Phase 4: Recuperação guiada** - Mensagem pronta, planilha de provas, protocolo, conciliação automática do crédito e placar do recuperado
- [ ] **Phase 5: Lucro de verdade e simulador de preço** - Custos, taxas por canal, tabela-semáforo, simulador offline, lucro do mês e fechamento do dia
- [ ] **Phase 6: PWA: app no celular** - Instalação no Android e iPhone, modo sem internet, atalhos, compartilhar relatório e atualização segura
- [ ] **Phase 7: Relatório por e-mail encaminhado** - Endereço próprio da loja que transforma o e-mail do iFood em importação sem ação extra
- [ ] **Phase 8: Assinatura, teste grátis e planos** - Teste de 15 dias sem cartão, planos, cobrança pelo gateway e `requirePlan` em cada rota protegida
- [ ] **Phase 9: Ajuda, privacidade e exclusão de conta** - 15 artigos, central de ajuda, "?" em toda tela, guia rápido, política e termos, exclusão LGPD
- [ ] **Phase 10: Avisos: push, WhatsApp e e-mail** - Avisos no canal certo, uma única vez, com preferências, silêncio e opt-in do WhatsApp

## Phase Details

### Phase 1: Fundação + Conta e loja
**Goal**: O dono entra sem senha, cadastra a loja em 3 passos e usa um app seguro em que nenhuma loja enxerga os dados de outra, sobre um monorepo com testes e CI que travam regressões.
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: FUND-01, FUND-02, FUND-03, FUND-04, FUND-05, SITE-01, SITE-02, SITE-03, SITE-04, CONTA-01, CONTA-02, CONTA-03, CONTA-04, CONTA-05, CONTA-06, CONTA-07, CONTA-08, CONTA-12
**Success Criteria** (what must be TRUE):
  1. O desenvolvedor roda `pnpm test` na raiz e o Vitest executa os testes de `apps/web`, `apps/api`, `packages/auditoria` e `packages/db`; todo push e PR para `development` e `main` roda na CI (lint, typecheck, testes, gitleaks e as migrations num Postgres descartável com o teste de isolamento); o gitleaks bloqueia no pre-commit um commit com segredo.
  2. A API se recusa a atender se faltar variável de ambiente obrigatória; toda resposta de `/api/*` sai com os headers de segurança e `Cache-Control: no-store`; o app servido pelo Worker (Workers Static Assets) sai com `_headers` e a CSP; a sessão fica só em cookies `HttpOnly; Secure; SameSite=Strict` (`__Host-` no acesso; `__Secure-` com `Path` restrito no refresh), o navegador nunca vê token e uma mutação sem CSRF ou com `Origin` fora da allowlist é recusada.
  3. O dono entra com Google (botão principal) ou por link mágico (expira em 1 hora, resposta genérica, no máximo 5 envios por hora por e-mail e por IP) e chega ao passo 1 do cadastro em até 2 toques, no Android e no iPhone, inclusive com o PWA instalado; o mesmo e-mail pelos dois caminhos cai na mesma conta e na mesma loja; ele sai da conta em qualquer tela, a sessão é invalidada no servidor e o app limpa o cache local; o artigo 1 do manual (Primeiros passos) cobre esse caminho.
  4. No primeiro login o dono informa nome da loja, cidade, tipo de cardápio e canais, depois o plano do iFood (Básico ou Entrega) com a comissão do contrato e as promoções que ele mesmo ativou, e a rota de onboarding cria perfil, loja e vínculo de membro; ele edita plano e promoções em "Minha loja"; os artigos 2 (plano do iFood) e 3 (promoções) do manual estão publicados.
  5. Como usuário da loja A, qualquer tentativa de ler, alterar ou apagar dados da loja B falha (RLS ativa em 100% das tabelas e rota com ID de outra loja responde 404), provado por teste automatizado que roda na CI.
  6. O visitante abre a landing de vendas (site estático `apps/site`), vê o produto explicado com animações em HTML/CSS das telas (dados fictícios, `prefers-reduced-motion` respeitado), os planos com "15 dias grátis, sem cartão" e a garantia, e toca em "Entrar" no canto superior direito para chegar ao login; Lighthouse ≥ 90 em desempenho e acessibilidade, com os textos aprovados pelo dono.
**Plans:** 16/16 plans complete

Plans:
**Wave 1**
- [x] 01-01-PLAN.md — Manifestos do monorepo com versões exatas e checkpoint de legitimidade das dependências

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 01-02-PLAN.md — Worker único (app + /api) com headers seguros, config falha fechada, erros/logs e gitleaks no pré-commit

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 01-03-PLAN.md — Supabase local: papéis, profiles/stores/members com RLS, onboarding atômico, sessão ativa e Auth em pt-BR
- [x] 01-04-PLAN.md — Tokens da marca e landing Astro (seções, planos de site.ts, _headers, SEO, csp-lint)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 01-06-PLAN.md — Sessão BFF: código do e-mail, cookies, /me, refresh com rotação, logout, CSRF e Origin
- [x] 01-07-PLAN.md — Animações A1–A3, imagem OG, Lighthouse ≥ 90 e aprovação dos textos pelo dono (D-17)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 01-05-PLAN.md — `pnpm test` nos pacotes, plano vigente em packages/auditoria e CI do GitHub Actions
- [x] 01-08-PLAN.md — Limite de envios por Durable Object, Google por PKCE e confirmação do link mágico
- [x] 01-09-PLAN.md — Login no app (código, Google, link), sessão só em cookies, sair da conta e guarda de UI
- [x] 01-10-PLAN.md — Manual 1–3, páginas /ajuda, adendo da ADR-001, redação de requisitos e guia de setup do dono

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 01-11-PLAN.md — Passo 1 do cadastro, POST /onboarding, Início e leitura da loja com 404 anti-IDOR

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 01-12-PLAN.md — Plano do iFood: histórico com RLS, comissão de referência, passo 2 e linha na Início

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 01-13-PLAN.md — Promoções: tabelas com RLS, encerrar/remover, passo 3 e conclusão do cadastro

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 01-14-PLAN.md — Minha loja, casca do app com sair em toda tela, telas de erro, manifesto e prova IDOR de todas as rotas

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 01-15-PLAN.md — Deploy do dev: config, checkpoint [BLOCKING] do dono (contas, segredos, db push) e smoke remoto

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 01-16-PLAN.md — Prints do manual, teste em Android/iPhone, revisão de segurança §9 e memória viva

**Cross-cutting constraints:** <!-- gsd:generated -->
- Rótulos de botão em 320 px quebram em até 2 linhas e nunca são cortados (UI Considerations: long-text interactive-control)

**UI hint**: yes

### Phase 2: Importação do relatório
**Goal**: O dono leva o relatório de conciliação do iFood para dentro da Audry, sem duplicar nada e sem depender da homologação da API, e entrega o print do "Meu plano" quando não sabe o plano.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: IMPT-01, IMPT-02, IMPT-03, IMPT-04, IMPT-05, IMPT-07, IMPT-08, CONTA-09
**Success Criteria** (what must be TRUE):
  1. O dono envia o relatório de conciliação (CSV ou XLSX, até 20 MB) arrastando ou escolhendo o arquivo, vê a barra de progresso, o estado "Lendo seu relatório…" e o resultado "Importei 1.482 pedidos de novembro", com instruções de exportação com imagens na própria tela.
  2. O relatório real de um mês, anonimizado, é importado em menos de 60 segundos e os totais batem com o Portal; reimportar o mesmo arquivo não muda nenhum total; um arquivo de formato desconhecido é recusado com "Esse não parece o relatório de conciliação. Veja como exportar."
  3. Cada importação deixa um registro de auditoria (origem, status e contagens) e os arquivos brutos são apagados depois de 90 dias, ficando só os dados normalizados.
  4. O dono que não sabe o plano envia um print da tela "Meu plano" pelo mesmo caminho seguro de upload, para a equipe ler.
  5. O artigo 4 do manual (como exportar o relatório de conciliação no Portal) está publicado e o artigo 2 foi atualizado com o envio do print do "Meu plano".
**Plans:** 10 plans

Plans:
**Wave 1**
- [ ] 02-01-PLAN.md — Leitor do relatório em CSV (`packages/ifood-import`): mapa de colunas, dinheiro em centavos, totais e partes da chave do lançamento
- [ ] 02-02-PLAN.md — API de envio: tabela `imports`, R2 atrás do `RawFileStore`, fila, rotas com `:storeId` e varredura IDOR com corpo binário

**Wave 2** *(blocked on Wave 1 completion)*
- [ ] 02-03-PLAN.md — Leitor de XLSX sobre `fflate@0.8.3` (checkpoint de legitimidade do pacote) e recusa de arquivos hostis
- [ ] 02-04-PLAN.md — Tela "Enviar relatório" até "Lendo seu relatório…": aba Relatórios, barra de progresso e lista de enviados

**Wave 3** *(blocked on Wave 2 completion)*
- [ ] 02-05-PLAN.md — Consumidor da fila: razão de lançamentos com `entry_key`, mesclagem com o arquivo mais novo vencendo e contagens

**Wave 4** *(blocked on Wave 3 completion)*
- [ ] 02-06-PLAN.md — Resultado da importação, card no Início e guia "Como exportar no Portal" com imagens fictícias
- [ ] 02-07-PLAN.md — Dev hospedado com R2 e fila (ações do dono) e spike S1 de CPU no Workers Free

**Wave 5** *(blocked on Wave 4 completion)*
- [ ] 02-08-PLAN.md — Print do "Meu plano": envio em Minha loja, roteiro da equipe com SQL testado e artigo 2 atualizado

**Wave 6** *(blocked on Wave 5 completion)*
- [ ] 02-09-PLAN.md — Expurgo de 90 dias: funções SECURITY DEFINER (decisão do dono) e Cron Trigger diário

**Wave 7** *(blocked on Wave 6 completion)*
- [ ] 02-10-PLAN.md — Mês real (D-03): totais do Portal provados por teste, artigo 4 do manual e deploy final

**Cross-cutting constraints:** <!-- gsd:generated -->
- Imagens do guia sem dados reais (só Hamburgueria do Bairro)

**UI hint**: yes

### Phase 3: Achados
**Goal**: O dono vê, com provas, quanto o iFood ficou devendo: "A Audry achou R$ X", com cada achado explicado em linguagem simples e a chance de confirmar ou descartar os "prováveis".
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: ACHD-01, ACHD-02, ACHD-03, ACHD-04, ACHD-05, ACHD-06, ACHD-07, ACHD-08, ACHD-09, ACHD-10, ACHD-11, CONTA-10
**Success Criteria** (what must be TRUE):
  1. Depois de importar um relatório, o dono vê achados dos seis tipos ("Repasse veio menor", "Cobraram mais que o seu plano", "Desconto que você pagou sem saber", "Lançamento duplicado", "Cancelado depois de entregue" e "Pedido sumiu do repasse") quando os dados os justificam; achados abaixo do mínimo (ex.: R$ 5) não aparecem e pedidos do mesmo tipo e período viram um único achado com a lista de pedidos.
  2. Rodar a auditoria duas vezes sobre os mesmos dados gera exatamente os mesmos achados, e a tela Início mostra "A Audry achou R$ X" igual à soma dos achados abertos.
  3. O dono abre a lista de achados (filtro abertos/recuperados) e o detalhe de um achado com título simples, o porquê em uma frase, o valor, o prazo de contestação marcado "estimado" e as provas só com número do pedido, data e valor.
  4. Um achado "provável" mostra os botões "Confirmar" e "Não é achado", e o "Não é achado" ensina a regra (ex.: vira campanha da loja); sem plano informado, a tela mostra "Plano estimado: X%. Está certo?" com X igual à comissão mais frequente nos pedidos importados.
  5. O artigo 7 do manual (o que cada achado significa e por que a Audry tem certeza) está publicado.
**Plans**: TBD
**UI hint**: yes

### Phase 4: Recuperação guiada
**Goal**: O dono pede o dinheiro de volta no Portal do Parceiro em poucos toques, com tudo pronto pela Audry, e vê o achado virar "recuperado" sozinho quando o crédito chega.
**Mode:** mvp
**Depends on**: Phase 3
**Requirements**: RECP-01, RECP-02, RECP-03, RECP-04, RECP-05, RECP-06
**Success Criteria** (what must be TRUE):
  1. A partir de um achado, o dono copia a mensagem de contestação pronta e baixa a planilha de provas (XLSX com pedidos, datas, valores e motivo, escapada contra fórmula) por uma URL assinada que expira em 10 minutos.
  2. O dono cola o número do protocolo e o achado passa a "contestado", chegando ao "Pronto, enviei" em até 4 toques a partir do achado, com os passos salvos para sair e voltar.
  3. Ao importar um repasse seguinte com um crédito compatível (valor e pedido), o achado vira "recuperado" sem ação do dono.
  4. Sem crédito em 30 dias, a Audry pergunta "O iFood respondeu? Negaram / Ainda aguardando" e registra a resposta; o placar "Você já recuperou R$ X" soma só os valores confirmados como recuperados.
  5. Os artigos 8 (como contestar no Portal em 3 passos) e 9 (o que fazer se o iFood negar) do manual estão publicados.
**Plans**: TBD
**UI hint**: yes

### Phase 5: Lucro de verdade e simulador de preço
**Goal**: O dono sabe quanto sobra de verdade em cada prato e em cada canal (iFood, WhatsApp e balcão) e simula um novo preço na hora, mesmo sem internet depois de abrir a tela.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: LUCR-01, LUCR-02, LUCR-03, LUCR-04, LUCR-05, LUCR-06, LUCR-07, LUCR-08
**Success Criteria** (what must be TRUE):
  1. O dono cadastra um produto pelo modo rápido (nome, preço e custo) ou pelo guiado (ingredientes, quantidades, preço de compra e embalagem), com histórico do custo, e informa as taxas de WhatsApp e balcão (maquininha, Pix e motoboy) e os custos fixos do mês.
  2. O dono vê a tabela-semáforo de lucro por prato e por canal (prejuízo vermelho, margem abaixo de 20% amarelo, bom verde), com o CMV estimado por tipo de cardápio marcado "estimado" quando faltar custo.
  3. O dono muda o preço no simulador e vê todos os canais recalculados em menos de 100 ms, mesmo com a internet cortada depois de a tela abrir, com a dica do menor preço com 25% de margem no iFood; ao salvar, só o preço vai ao servidor, que recalcula tudo.
  4. O dono vê o lucro do mês (lucros por venda menos custos fixos) ou o aviso "faltam os custos fixos", e faz o fechamento do dia de WhatsApp e balcão (quanto vendeu e em qual forma de pagamento) em 30 segundos.
  5. O cálculo do lucro bate com uma planilha de referência em 10 cenários (incluindo cupom, entrega grátis e preço abaixo do custo), e os artigos 10 (cadastrar o custo dos pratos) e 11 (ler o semáforo e usar o simulador) do manual estão publicados.
**Plans**: TBD
**UI hint**: yes

### Phase 6: PWA: app no celular
**Goal**: O dono usa a Audry como aplicativo no celular, instalado, abrindo mesmo sem internet (sem guardar números da loja no aparelho) e recebendo o relatório compartilhado direto do Android.
**Mode:** mvp
**Depends on**: Phase 2, Phase 3, Phase 5
**Requirements**: PWA-01, PWA-02, PWA-03, PWA-04, PWA-05
**Success Criteria** (what must be TRUE):
  1. O dono instala a Audry no Android pelo botão "Instalar a Audry" e no iPhone pela tela com os passos (Compartilhar, Adicionar à Tela de Início), com nota "Installable" no Lighthouse e acessibilidade de 90 ou mais.
  2. Em modo avião, o app abre com "Sem conexão. Seus números aparecem quando a internet voltar" e o simulador de preço funciona; nenhuma resposta de `/api/*` é guardada pelo service worker.
  3. O ícone instalado oferece os atalhos "Ver achados" e "Simular preço", e cada um abre a tela certa.
  4. No Android, compartilhar o relatório baixado (CSV) para a Audry cria uma importação.
  5. Quando há versão nova, o app mostra "Nova versão. Toque para atualizar" sem recarregar no meio de um fluxo, e o artigo 14 do manual (instalar a Audry no celular) está publicado.
**Plans**: TBD
**UI hint**: yes

### Phase 7: Relatório por e-mail encaminhado
**Goal**: O dono manda o relatório só encaminhando o e-mail do iFood, sem abrir o app e sem nenhuma ação extra.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: IMPT-06
**Success Criteria** (what must be TRUE):
  1. Cada loja tem um endereço próprio `relatorio+<código>@dominio`, que o dono vê e copia no app.
  2. Encaminhar o e-mail do iFood com o anexo para esse endereço vira uma importação sem nenhuma ação extra, que aparece com origem "e-mail" no histórico de importações.
  3. Um e-mail cujo remetente original não é do iFood não vira importação automática e vai para revisão manual.
  4. O artigo 5 do manual (como encaminhar o e-mail do relatório para a Audry) está publicado.
**Plans**: TBD

### Phase 8: Assinatura, teste grátis e planos
**Goal**: O dono testa grátis por 15 dias sem cartão e assina quando vê o valor achado, com o plano verificado no servidor em cada rota protegida (o gateway é definido no ADR-002 antes de planejar esta fase).
**Mode:** mvp
**Depends on**: Phase 3, Phase 4, Phase 5
**Requirements**: ASSN-01, ASSN-02, ASSN-03, ASSN-04, ASSN-05, ASSN-06, ASSN-07
**Success Criteria** (what must be TRUE):
  1. Um cadastro novo ganha 15 dias de Pro sem pedir cartão e vê o selo "Teste: faltam X dias".
  2. No dia 16 sem assinatura, a conta cai no Grátis: o total achado continua visível e detalhes, provas e recuperação mostram "Achei R$ X este mês. Assine para ver e recuperar"; chamar direto uma rota protegida sem o plano é recusado no servidor (`requirePlan`).
  3. O dono assina Essencial ou Pro, mensal ou anual, por Pix, boleto ou cartão no checkout do gateway (dados de cartão nunca passam pela Audry); um pagamento confirmado libera o plano em menos de 1 minuto e reenviar o mesmo evento do webhook, de assinatura verificada, não duplica a fatura.
  4. Com pagamento atrasado a conta tem 7 dias de tolerância e depois volta ao Grátis sem apagar dados; o dono recebe por e-mail o aviso de fim de teste no dia 12 ("faltam 3 dias") e no dia 15.
  5. O artigo 13 do manual (teste grátis, planos, pagamento e garantia) está publicado.
  6. **Pré-lançamento obrigatório (adiado da Phase 1 pelo dono em 2026-12-14):** SMTP próprio configurado no Supabase hospedado (serviço de e-mail + domínio verificado), modelos pt-BR de `supabase/templates/` aplicados, e as seções `link-por-email`, `CONTA-01-*` (parte de e-mail) e `CONTA-03` de `docs/operacao/teste-em-aparelhos.md` passando no celular. Se o beta abrir para donos fora do time antes desta fase, este item vem antes.
  7. **Pré-produção obrigatório (decisão do dono na discussão da Phase 2, 2026-12-14):** Cloudflare Workers Paid ativo e a importação de um mês real do relatório de conciliação provada no ambiente hospedado (no dev com Workers Free ela só é provada no stack local).
**Plans**: TBD
**UI hint**: yes

### Phase 9: Ajuda, privacidade e exclusão de conta
**Goal**: O dono resolve sozinho as dúvidas comuns, sabe o que a Audry guarda e pode excluir a própria conta, tudo publicado antes do primeiro cliente pagante.
**Mode:** mvp
**Depends on**: Phase 8
**Requirements**: AJUD-01, AJUD-02, AJUD-03, AJUD-04, AJUD-05, CONTA-11, SITE-05
**Success Criteria** (what must be TRUE):
  1. Os 15 artigos obrigatórios do manual estão publicados, todos com prints de dados fictícios; o artigo 6 (conectar o iFood com o código) sai marcado "quando a API estiver liberada" e o artigo 12 (avisos) sai com o que já existe, para ser completado na Fase 10; três donos reais conseguem, só com o manual, exportar o relatório e ver o primeiro achado em menos de 10 minutos.
  2. O dono acessa a central de ajuda pública (gerada dos Markdown de `docs/manual/`), busca por palavra como "repasse" ou "instalar" e abre os artigos também offline dentro do PWA.
  3. Toda tela do app tem o "?" (`HelpLink`) apontando para o artigo certo, e cada estado vazio ou de erro leva o link do artigo que resolve o problema.
  4. O dono recebe o PDF "Guia rápido" de 2 páginas, e a política de privacidade e os termos de uso estão publicados.
  5. O dono exclui a própria conta pelo app: os dados da loja são apagados em até 30 dias e o token do iFood, se existir, é revogado; o artigo 15 do manual (seus dados: o que a Audry guarda, segurança e como excluir a conta) está publicado.
  6. As animações da landing de vendas refletem as telas reais do app (sem dados reais de cliente).
**Plans**: TBD
**UI hint**: yes

### Phase 10: Avisos: push, WhatsApp e e-mail
**Goal**: O dono recebe o aviso certo, no canal certo, uma única vez, sem precisar abrir o app, com controle total sobre canais, tipos de aviso e privacidade do WhatsApp.
**Mode:** mvp
**Depends on**: Phase 3, Phase 4, Phase 6, Phase 8
**Requirements**: AVIS-01, AVIS-02, AVIS-03, AVIS-04, AVIS-05
**Success Criteria** (what must be TRUE):
  1. Cada evento (repasse certo, repasse menor, novo achado, prazo perto de vencer, dinheiro voltou, resumo semanal e resumo do mês) dispara no canal certo uma única vez.
  2. O dono escolhe os canais e desliga cada tipo de aviso, e a mudança vale a partir do ciclo seguinte.
  3. O app pede a permissão de push só depois do primeiro achado, nunca na abertura.
  4. O WhatsApp só é usado com opt-in explícito, respeita o silêncio das 22h às 8h e o limite de 1 mensagem por dia (exceto repasse menor), com o telefone cifrado e fora dos logs; o custo de WhatsApp por loja por mês fica registrado.
  5. O artigo 12 do manual (como ligar e desligar os avisos, no celular e no WhatsApp) está completo e publicado.
**Plans**: TBD
**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10. A Fase 5 depende só da Fase 2 e a Fase 7 só da Fase 2, então podem ser antecipadas se algo travar o caminho principal.

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Fundação + Conta e loja | 16/16 | Complete    | 2026-12-13 |
| 2. Importação do relatório | 0/0 | Not started | - |
| 3. Achados | 0/0 | Not started | - |
| 4. Recuperação guiada | 0/0 | Not started | - |
| 5. Lucro de verdade e simulador de preço | 0/0 | Not started | - |
| 6. PWA: app no celular | 0/0 | Not started | - |
| 7. Relatório por e-mail encaminhado | 0/0 | Not started | - |
| 8. Assinatura, teste grátis e planos | 0/0 | Not started | - |
| 9. Ajuda, privacidade e exclusão de conta | 0/0 | Not started | - |
| 10. Avisos: push, WhatsApp e e-mail | 0/0 | Not started | - |
