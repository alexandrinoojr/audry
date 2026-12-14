# Bloco 02 · Entrada de dados: relatório, e-mail e API do iFood

## Objetivo
Trazer os números da loja para a Audry pelo caminho mais fácil para o dono, sem nunca pedir a senha do Portal.

## Regras de negócio
1. Há três caminhos, na ordem em que serão construídos:
   - **(a) Upload do relatório:** o arquivo de conciliação exportado do Portal, em CSV ou XLSX, é aceito no app e pelo Web Share Target do Android.
   - **(b) E-mail encaminhado:** cada loja recebe um endereço próprio, `relatorio+<código>@dominio`. O dono encaminha para ele o e-mail do iFood que traz o anexo.
   - **(c) API do iFood (OAuth):** o fluxo de aplicativo distribuído. O dono digita um código no Portal do Parceiro.
     - Ele só fica disponível depois que o módulo Financeiro for homologado no iFood. Sem essa homologação, a API responde 403.
2. **Importação idempotente:** importar o mesmo arquivo duas vezes não duplica nada. Cada lançamento é identificado por pedido, evento, tipo, descrição, momento do faturamento, parcela e ocorrência; os valores ficam fora da chave para o arquivo mais novo poder atualizá-los (fase 2, D-15).
3. Arquivo com formato desconhecido é recusado com uma mensagem clara: "Esse não parece o relatório de conciliação. Veja como exportar."
4. **Sincronização pela API:**
   - um job diário puxa vendas, ajustes, cancelamentos e repasses previstos;
   - outro job roda no dia do repasse;
   - as consultas são feitas em janelas de até 30 dias.
5. O e-mail encaminhado só é aceito se o remetente original for do domínio do iFood. Anexo de outro remetente vai para revisão manual.
6. Arquivos brutos ficam guardados por 90 dias. Depois disso, ficam só os dados já normalizados.

## Dados e fontes
- **Relatório de conciliação:** colunas equivalentes às da API, conforme `docs/produto/audry-produto.md`, seção 4.
- **API Financial:**
  - v2.1 `/sales`, com o bloco `billing`;
  - v3 `/sales` e `/financial-events`;
  - v3 `/settlements`, `/cancellations`, `/salesAdjustments`, `/anticipations` e `/reconciliation`.
- **API Order** `/orders/{id}`: itens dos pedidos novos, usados pelo bloco 05.

## Telas
`Conectar` e `Web 0`, passo 1: escolher o caminho. Depois, o estado "Lendo seu relatório…" e o resultado "Importei 1.482 pedidos de novembro".

## Execução por camada
- **Front-end:**
  - envio com arrastar e soltar e barra de progresso;
  - instruções de exportação com imagens;
  - `share_target` no manifesto (bloco 08).
- **Back-end:**
  - upload direto para o Storage com URL assinada;
  - um Worker processa o arquivo por uma fila;
  - um Worker de e-mail (Cloudflare Email Routing) recebe o encaminhamento;
  - cliente OAuth do iFood, com renovação do token por `refresh_token`;
  - Cron Triggers para a sincronização.
  - Parser e normalização ficam em `packages/ifood-import` e são puros, com testes usando arquivos de exemplo anonimizados.
- **Banco de dados:**
  - `imports` (origem, status e contagens);
  - `orders`, `order_ledger_entries` (lançamentos em centavos), `settlements`, `settlement_items` e `ifood_connections` (token criptografado).
- **Segurança:**
  - validação do tipo e do tamanho do arquivo;
  - antivírus não é necessário para CSV, mas o parser deve ser seguro contra fórmulas (CSV injection) na planilha gerada;
  - tokens do iFood cifrados em repouso;
  - escopo mínimo no OAuth;
  - registro de auditoria de cada importação.

## Critérios de aceite
- [ ] O relatório real de um mês, anonimizado, é importado em menos de 60 segundos, e os totais batem com o Portal.
- [ ] Reimportar o mesmo arquivo não muda nenhum total.
- [ ] O e-mail encaminhado com anexo vira uma importação sem nenhuma ação extra do dono.
- [ ] Com a API conectada, a sincronização diária roda sozinha e se recupera de erro 429 ou 5xx com nova tentativa.
- [ ] Revogar o acesso no Portal do iFood muda o status da conexão para "desconectado" e avisa o dono.

## Fora do escopo
99Food e Keeta (vêm depois, por upload), robôs que entram no Portal (proibido) e importação de extrato bancário.
