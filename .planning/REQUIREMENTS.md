# Requirements: Audry

**Defined:** 2026-12-11
**Core Value:** Mostrar ao dono, com provas, o dinheiro que o iFood ficou devendo ("A Audry achou R$ X") a partir do relatório que ele já tem, sem nunca pedir a senha do Portal.

Fonte de cada requisito: `docs/funcionalidades/<bloco>.md` (regras e critérios de aceite). Todo requisito só fica "Complete" com testes passando, revisão de segurança (skill `seguranca`, seção 9) e o artigo do manual correspondente.

## v1 Requirements

### Fundação (FUND)

- [x] **FUND-01**: O desenvolvedor roda `pnpm test` na raiz e o Vitest executa os testes de todos os pacotes (`apps/web`, `apps/api`, `packages/auditoria`, `packages/db`)
- [x] **FUND-02**: Todo push e PR para `development` e `main` roda na CI: lint, typecheck, testes, gitleaks e as migrations num Postgres descartável com o teste de isolamento entre lojas
- [x] **FUND-03**: O gitleaks roda no pre-commit e bloqueia commit com segredo
- [x] **FUND-04**: A API valida a configuração (`env`) com Zod na primeira requisição e falha fechada se faltar variável
- [x] **FUND-05**: Toda resposta de `/api/*` sai com os headers de segurança e `Cache-Control: no-store`, e o app servido pelo Worker (Workers Static Assets) sai com `_headers` e a CSP da skill `seguranca`

### Site de vendas (SITE) — pedido do dono na discussão da fase 1

- [x] **SITE-01**: O visitante vê uma landing page de vendas completa (dor, como funciona, achados, recuperação, lucro, app no celular, preços, garantia e perguntas frequentes) e um botão "Entrar" no canto superior direito que leva ao login com Google ou link mágico
- [x] **SITE-02**: As telas do app aparecem na landing como animações em HTML/CSS de como o sistema funciona (ex.: o valor achado subindo, o saldo positivo aparecendo), com dados fictícios, respeitando `prefers-reduced-motion` e a CSP sem `unsafe-inline`
- [x] **SITE-03**: A landing mostra os planos (Grátis, Essencial R$ 59, Pro R$ 99) com "15 dias grátis, sem cartão" e a garantia em destaque, com preços e textos lidos de arquivos de conteúdo do site, fáceis de trocar; os textos de venda são aprovados pelo dono antes de publicar
- [x] **SITE-04**: A landing é um site estático separado (`apps/site`), com SEO básico (título, descrição, Open Graph e sitemap) e nota ≥ 90 no Lighthouse em desempenho e acessibilidade
- [ ] **SITE-05**: Antes do lançamento, as animações da landing passam a refletir as telas reais do app

### Conta e loja (CONTA) — bloco 01

- [x] **CONTA-01**: O dono entra com Google (botão principal) e chega ao passo 1 do cadastro em até 2 toques, no Android e no iPhone, inclusive com o PWA instalado
- [x] **CONTA-02**: O dono entra por link mágico com e-mail que não é do Google; o link expira em 1 hora, a resposta é genérica e há limite de 5 envios por hora por e-mail e por IP
- [ ] **CONTA-03**: O mesmo e-mail verificado, entrando pelo Google e pelo link mágico, cai na mesma conta e na mesma loja
- [x] **CONTA-04**: A sessão fica só em cookies `HttpOnly; Secure; SameSite=Strict` (`__Host-` no acesso; `__Secure-` com `Path` restrito no refresh) (access de 15 min, refresh com rotação e reuse detection); o navegador nunca vê tokens e toda mutação exige CSRF e `Origin` na allowlist
- [x] **CONTA-05**: O dono sai da conta em qualquer tela; a sessão é invalidada no servidor e o app limpa o cache local
- [x] **CONTA-06**: No primeiro login, o dono informa nome da loja, cidade, tipo de cardápio e canais, e a rota de onboarding cria o perfil, a loja e o vínculo de membro (sem trigger no banco)
- [x] **CONTA-07**: O dono informa o plano do iFood (Básico ou Entrega) e a comissão do contrato no cadastro e pode editar em "Minha loja"
- [x] **CONTA-08**: O dono marca as promoções (campanhas) que ele mesmo ativou, no cadastro e em "Minha loja"
- [ ] **CONTA-09**: O dono que não sabe o plano envia um print da tela "Meu plano" para a equipe ler
- [ ] **CONTA-10**: Sem plano informado, a tela mostra "Plano estimado: X%. Está certo?", com X igual à comissão mais frequente nos pedidos importados
- [ ] **CONTA-11**: O dono exclui a própria conta; os dados da loja são apagados em até 30 dias e o token do iFood, se existir, é revogado
- [x] **CONTA-12**: Uma loja nunca vê dados de outra: RLS ativa em 100% das tabelas, rotas com ID de outra loja respondem 404, e um teste automatizado tenta ler, alterar e apagar dados da loja B como usuário da loja A

### Importação (IMPT) — bloco 02

- [ ] **IMPT-01**: O dono envia o relatório de conciliação do Portal (CSV ou XLSX, até 20 MB) arrastando ou escolhendo o arquivo, com barra de progresso e instruções de exportação com imagens
- [ ] **IMPT-02**: O relatório real de um mês, anonimizado, é importado em menos de 60 segundos e os totais batem com o Portal
- [ ] **IMPT-03**: Reimportar o mesmo arquivo não muda nenhum total (hash do arquivo; cada lançamento identificado por pedido, evento, tipo, descrição, momento do faturamento, parcela e ocorrência, com os valores fora da chave — decisão D-15 da fase 2)
- [ ] **IMPT-04**: Arquivo com formato desconhecido é recusado com "Esse não parece o relatório de conciliação. Veja como exportar."
- [ ] **IMPT-05**: O dono acompanha o estado da importação ("Lendo seu relatório…") e vê o resultado ("Importei 1.482 pedidos de novembro")
- [ ] **IMPT-06**: O dono encaminha o e-mail do iFood com o anexo para `relatorio+<código>@dominio` e isso vira uma importação sem ação extra; remetente que não é do iFood vai para revisão manual
- [ ] **IMPT-07**: Os arquivos brutos são apagados depois de 90 dias, ficando só os dados normalizados
- [ ] **IMPT-08**: Cada importação gera um registro de auditoria (origem, status e contagens)

### Achados (ACHD) — bloco 03

- [ ] **ACHD-01**: A Audry aponta "Repasse veio menor" quando o pago é menor que o apurado no mesmo período sem lançamento que explique
- [ ] **ACHD-02**: A Audry aponta "Cobraram mais que o seu plano" quando a comissão do pedido passa a do plano (confiança alta com plano informado, "provável" com plano estimado)
- [ ] **ACHD-03**: A Audry aponta "Desconto que você pagou sem saber" quando a loja pagou desconto sem campanha cadastrada que cubra o pedido ("provável" até o dono confirmar)
- [ ] **ACHD-04**: A Audry aponta "Lançamento duplicado" quando o mesmo estorno ou ajuste (pedido, tipo e valor) aparece em dois períodos
- [ ] **ACHD-05**: A Audry aponta "Cancelado depois de entregue" quando há cancelamento com responsabilidade da loja em pedido entregue
- [ ] **ACHD-06**: A Audry aponta "Pedido sumiu do repasse" quando um pedido concluído não aparece em nenhum período fechado
- [ ] **ACHD-07**: Achados abaixo do mínimo (ex.: R$ 5) não são criados, e pedidos do mesmo tipo e período viram um único achado com a lista de pedidos
- [ ] **ACHD-08**: Rodar a auditoria duas vezes sobre os mesmos dados gera os mesmos achados
- [ ] **ACHD-09**: O dono vê na tela Início "A Audry achou R$ X", igual à soma dos achados abertos
- [ ] **ACHD-10**: O dono vê a lista de achados (filtro abertos/recuperados) e o detalhe com título simples, o porquê em uma frase, valor, prazo de contestação (marcado "estimado" enquanto não confirmado) e provas só com número do pedido, data e valor
- [ ] **ACHD-11**: O dono marca um achado "provável" como "Confirmar" ou "Não é achado", e o "Não é achado" ensina a regra (ex.: vira campanha da loja)

### Recuperação (RECP) — bloco 04

- [ ] **RECP-01**: O dono copia a mensagem de contestação pronta, gerada a partir do achado
- [ ] **RECP-02**: O dono baixa a planilha de provas (XLSX com pedidos, datas, valores e motivo, escapada contra fórmula) por URL assinada que expira em 10 minutos
- [ ] **RECP-03**: O dono cola o número do protocolo e o achado passa a "contestado"; do achado ao "Pronto, enviei" em até 4 toques, com os passos salvos para sair e voltar
- [ ] **RECP-04**: Um crédito compatível (valor e pedido) num repasse seguinte muda o achado para "recuperado" sozinho
- [ ] **RECP-05**: Sem crédito em 30 dias, a Audry pergunta "O iFood respondeu? Negaram / Ainda aguardando" e registra a resposta
- [ ] **RECP-06**: O dono vê o placar "Você já recuperou R$ X", que soma só os valores confirmados como recuperados

### Lucro e preço (LUCR) — bloco 05

- [ ] **LUCR-01**: O dono cadastra um produto rápido (nome, preço e custo) ou pelo modo guiado (ingredientes, quantidades, preço de compra e embalagem), com histórico do custo
- [ ] **LUCR-02**: O dono informa as taxas de WhatsApp e balcão (maquininha, Pix e motoboy) e os custos fixos do mês
- [ ] **LUCR-03**: O dono vê a tabela-semáforo de lucro por prato e por canal (prejuízo vermelho, margem < 20% amarelo, bom verde), com CMV estimado por tipo de cardápio marcado "estimado" quando faltar custo
- [ ] **LUCR-04**: O dono simula um novo preço e vê todos os canais recalculados em menos de 100 ms, inclusive sem internet, com a dica do menor preço com 25% de margem no iFood
- [ ] **LUCR-05**: O dono salva o novo preço (só na Audry); o front envia só o preço e o back-end recalcula tudo
- [ ] **LUCR-06**: O dono vê o lucro do mês (soma dos lucros por venda − custos fixos) ou o aviso "faltam os custos fixos"
- [ ] **LUCR-07**: O dono faz o fechamento do dia de WhatsApp e balcão (quanto vendeu e em qual forma de pagamento) em 30 segundos
- [ ] **LUCR-08**: O cálculo do lucro bate com uma planilha de referência em 10 cenários, incluindo cupom, entrega grátis e preço abaixo do custo

### PWA (PWA) — bloco 08

- [ ] **PWA-01**: O dono instala a Audry no Android (botão "Instalar a Audry") e no iPhone (tela com os passos), com nota "Installable" no Lighthouse e acessibilidade ≥ 90
- [ ] **PWA-02**: Sem internet, o app abre com "Sem conexão. Seus números aparecem quando a internet voltar", e nenhuma resposta de `/api/*` é guardada pelo service worker
- [ ] **PWA-03**: O ícone instalado tem os atalhos "Ver achados" e "Simular preço"
- [ ] **PWA-04**: No Android, compartilhar o relatório baixado para a Audry cria uma importação
- [ ] **PWA-05**: Quando há versão nova, o app mostra "Nova versão. Toque para atualizar" sem recarregar no meio de um fluxo

### Assinatura (ASSN) — bloco 07

- [ ] **ASSN-01**: Um cadastro novo ganha 15 dias de Pro sem pedir cartão e vê o selo "Teste: faltam X dias"
- [ ] **ASSN-02**: No dia 16 sem assinatura, a conta cai no Grátis: o total achado continua visível e detalhes, provas e recuperação mostram o bloqueio suave "Achei R$ X este mês. Assine para ver e recuperar"
- [ ] **ASSN-03**: O dono assina Essencial ou Pro, mensal ou anual, por Pix, boleto ou cartão no checkout do gateway (dados de cartão nunca passam pela Audry)
- [ ] **ASSN-04**: Um pagamento confirmado libera o plano em menos de 1 minuto; o webhook tem assinatura verificada e reenviar o mesmo evento não duplica a fatura
- [ ] **ASSN-05**: Com pagamento atrasado, a conta tem 7 dias de tolerância e depois volta ao Grátis sem apagar dados
- [ ] **ASSN-06**: O dono recebe o aviso de fim de teste no dia 12 ("faltam 3 dias") e no dia 15
- [ ] **ASSN-07**: Cada rota protegida verifica o plano no servidor (`requirePlan`)

### Ajuda e privacidade (AJUD) — bloco 11 e LGPD

- [ ] **AJUD-01**: Os 15 artigos obrigatórios do manual estão publicados antes do primeiro cliente pagante, todos com prints de dados fictícios
- [ ] **AJUD-02**: O dono acessa a central de ajuda pública (gerada dos Markdown de `docs/manual/`), com busca por palavra, também disponível offline dentro do PWA
- [ ] **AJUD-03**: Toda tela do app tem o "?" (`HelpLink`) apontando para o artigo certo, e estados vazios e de erro levam o link do artigo que resolve
- [ ] **AJUD-04**: O dono recebe o PDF "Guia rápido" de 2 páginas
- [ ] **AJUD-05**: A política de privacidade e os termos de uso estão publicados antes do primeiro cliente

### Avisos (AVIS) — bloco 06, logo após o MVP

- [ ] **AVIS-01**: Cada evento (repasse certo, repasse menor, novo achado, prazo perto de vencer, dinheiro voltou, resumo semanal e mensal) dispara no canal certo uma única vez
- [ ] **AVIS-02**: O dono escolhe os canais e desliga cada tipo de aviso, e isso vale a partir do ciclo seguinte
- [ ] **AVIS-03**: O app pede permissão de push depois do primeiro achado, nunca na abertura
- [ ] **AVIS-04**: O WhatsApp só é usado com opt-in explícito, respeita o silêncio das 22h às 8h e o limite de 1 mensagem por dia (exceto repasse menor), com o telefone cifrado
- [ ] **AVIS-05**: O custo de WhatsApp por loja por mês fica registrado

## v2 Requirements

### Conexão pela API do iFood (bloco 02c) — depende da homologação do módulo Financeiro

- **IFAPI-01**: O dono conecta a loja pelo código no Portal do Parceiro (OAuth de aplicativo distribuído), com tokens cifrados e renovação por `refresh_token`
- **IFAPI-02**: A sincronização diária e a do dia do repasse rodam sozinhas e se recuperam de 429/5xx
- **IFAPI-03**: Revogar o acesso no Portal muda a conexão para "desconectado" e avisa o dono
- **IFAPI-04**: Os itens dos pedidos novos vêm pela API Order para o lucro por prato

### Piloto automático (bloco 09)

- **AUTO-01**: Uma loja conectada só pela API recebe todos os avisos do mês sem nenhuma ação
- **AUTO-02**: A Audry aprende as campanhas recorrentes nos primeiros 30 dias
- **AUTO-03**: Contestação com 1 toque pelo WhatsApp
- **AUTO-04**: Reengajamento após 21 dias sem abrir o app e "dinheiro que ficou na mesa" no relatório

### Assistente com IA (bloco 10)

- **IA-01**: O dono pergunta em linguagem natural e recebe a resposta com os números e a origem

### Outros

- **MULTI-01**: Várias lojas por conta (plano Pro, loja adicional)
- **GARAN-01**: Cálculo automático da garantia (achado < mensalidade nos primeiros 30 dias pagos)
- **APPS-01**: Auditoria de 99Food e Keeta por upload

## Out of Scope

| Feature | Reason |
|---------|--------|
| Login com Apple, WhatsApp (OTP) ou senha | Google + link mágico cobrem o público; senha aumenta a superfície de ataque |
| Robôs no Portal do Parceiro ou contestação automática | Proibido pelos termos do iFood e pela skill `seguranca`; a API não permite contestar |
| Pedir ou guardar a senha do Portal do dono | Regra global da organização |
| Guardar dados pessoais de clientes finais do iFood | LGPD e minimização: as provas usam só pedido, data e valor |
| Publicar na Play Store / App Store | PWA basta até haver demanda |
| Detecção de achados por aprendizado de máquina | Regras determinísticas são explicáveis e testáveis |
| Vários usuários por loja (funcionário, contador) | `store_members` já prevê, mas a tela fica para depois |
| Atualizar preço no cardápio do iFood | Só com a Catalog API, mais tarde |
| Cobrança de 20% do recuperado, cupons, afiliados, nota fiscal automática | Fora do MVP (bloco 07) |
| Importação de extrato bancário, SMS, chat ao vivo, vídeos longos | Fora do escopo dos blocos 02, 06 e 11 |
| Cache offline de dados da loja | Proibido pela skill `seguranca` (sem cache de resposta autenticada) |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FUND-01 | Phase 1 | Complete |
| FUND-02 | Phase 1 | Complete |
| FUND-03 | Phase 1 | Complete |
| FUND-04 | Phase 1 | Complete |
| FUND-05 | Phase 1 | Complete |
| CONTA-01 | Phase 1 | Complete |
| CONTA-02 | Phase 1 | Complete |
| CONTA-03 | Phase 1 | Partial (Google proven; Google+email same account pending SMTP) |
| CONTA-04 | Phase 1 | Complete |
| CONTA-05 | Phase 1 | Complete |
| CONTA-06 | Phase 1 | Complete |
| CONTA-07 | Phase 1 | Complete |
| CONTA-08 | Phase 1 | Complete |
| CONTA-12 | Phase 1 | Complete |
| SITE-01 | Phase 1 | Complete |
| SITE-02 | Phase 1 | Complete |
| SITE-03 | Phase 1 | Complete |
| SITE-04 | Phase 1 | Complete |
| IMPT-01 | Phase 2 | Pending |
| IMPT-02 | Phase 2 | Pending |
| IMPT-03 | Phase 2 | Pending |
| IMPT-04 | Phase 2 | Pending |
| IMPT-05 | Phase 2 | Pending |
| IMPT-07 | Phase 2 | Pending |
| IMPT-08 | Phase 2 | Pending |
| CONTA-09 | Phase 2 | Pending |
| ACHD-01 | Phase 3 | Pending |
| ACHD-02 | Phase 3 | Pending |
| ACHD-03 | Phase 3 | Pending |
| ACHD-04 | Phase 3 | Pending |
| ACHD-05 | Phase 3 | Pending |
| ACHD-06 | Phase 3 | Pending |
| ACHD-07 | Phase 3 | Pending |
| ACHD-08 | Phase 3 | Pending |
| ACHD-09 | Phase 3 | Pending |
| ACHD-10 | Phase 3 | Pending |
| ACHD-11 | Phase 3 | Pending |
| CONTA-10 | Phase 3 | Pending |
| RECP-01 | Phase 4 | Pending |
| RECP-02 | Phase 4 | Pending |
| RECP-03 | Phase 4 | Pending |
| RECP-04 | Phase 4 | Pending |
| RECP-05 | Phase 4 | Pending |
| RECP-06 | Phase 4 | Pending |
| LUCR-01 | Phase 5 | Pending |
| LUCR-02 | Phase 5 | Pending |
| LUCR-03 | Phase 5 | Pending |
| LUCR-04 | Phase 5 | Pending |
| LUCR-05 | Phase 5 | Pending |
| LUCR-06 | Phase 5 | Pending |
| LUCR-07 | Phase 5 | Pending |
| LUCR-08 | Phase 5 | Pending |
| PWA-01 | Phase 6 | Pending |
| PWA-02 | Phase 6 | Pending |
| PWA-03 | Phase 6 | Pending |
| PWA-04 | Phase 6 | Pending |
| PWA-05 | Phase 6 | Pending |
| IMPT-06 | Phase 7 | Pending |
| ASSN-01 | Phase 8 | Pending |
| ASSN-02 | Phase 8 | Pending |
| ASSN-03 | Phase 8 | Pending |
| ASSN-04 | Phase 8 | Pending |
| ASSN-05 | Phase 8 | Pending |
| ASSN-06 | Phase 8 | Pending |
| ASSN-07 | Phase 8 | Pending |
| AJUD-01 | Phase 9 | Pending |
| AJUD-02 | Phase 9 | Pending |
| AJUD-03 | Phase 9 | Pending |
| AJUD-04 | Phase 9 | Pending |
| AJUD-05 | Phase 9 | Pending |
| CONTA-11 | Phase 9 | Pending |
| SITE-05 | Phase 9 | Pending |
| AVIS-01 | Phase 10 | Pending |
| AVIS-02 | Phase 10 | Pending |
| AVIS-03 | Phase 10 | Pending |
| AVIS-04 | Phase 10 | Pending |
| AVIS-05 | Phase 10 | Pending |

**Coverage:**
- v1 requirements: 77 total
- Mapped to phases: 77
- Unmapped: 0 ✓

---
*Requirements defined: 2026-12-11*
*Last updated: 2026-12-11 after roadmap creation*
