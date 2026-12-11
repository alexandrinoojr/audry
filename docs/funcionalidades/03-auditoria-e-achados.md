# Bloco 03 · Auditoria e achados

## Objetivo
Achar o dinheiro que o iFood ficou devendo e explicar cada achado em linguagem simples, com provas.

## Regras de negócio: os achados do MVP
| # | Achado | Regra | Confiança |
|---|---|---|---|
| 1 | Repasse veio menor | `pago` menor que `apurado` no mesmo período, sem lançamento que explique a diferença | Alta |
| 2 | Cobraram mais que o seu plano | `commissionRate` do pedido acima da comissão do plano informado (bloco 01) | Alta com plano informado; "provável" com plano estimado |
| 3 | Desconto que você pagou sem saber | `benefitMerchant` maior que 0 sem campanha da loja que cubra aquele pedido | "Provável" até o dono confirmar |
| 4 | Lançamento duplicado | O mesmo estorno ou ajuste (pedido, tipo e valor) aparece em dois períodos | Alta |
| 5 | Cancelado depois de entregue | Cancelamento com `liability` da loja e pedido com status de entregue | Média |
| 6 | Pedido sumiu do repasse | Pedido concluído sem lançamento em nenhum período fechado | Alta |

- O achado só é criado quando a diferença passa de um mínimo (ex.: R$ 5 por achado), para não gerar ruído.
- **Agrupamento:** pedidos do mesmo tipo de achado e do mesmo período viram **um** achado com a lista de pedidos.
- **Situações do achado:** aberto → contestado → recuperado / negado / vencido.
- **Prazo de contestação:**
  - cada achado guarda o prazo que o iFood dá para contestar;
  - o valor do prazo ainda precisa ser confirmado com o iFood;
  - enquanto não for confirmado, a Audry usa uma estimativa conservadora e mostra o prazo como estimado.
- **Cada achado mostra três coisas:**
  - o título simples;
  - o porquê, em uma frase;
  - o valor e as provas (pedidos, datas e valores).

## Dados e fontes
Os lançamentos normalizados do bloco 02, o plano e as campanhas do bloco 01 e o histórico de achados.

## Telas
- **Celular:** `Início` (o número grande), `Achados` (lista com filtro abertos/recuperados).
- **Web:** `Web 1` (painel) e `Web 2` (lista à esquerda, detalhe e provas à direita).

## Execução por camada
- **Back-end:**
  - cada regra é uma função pura em `packages/auditoria`, que recebe lançamentos e configuração e devolve uma lista de achados;
  - um job roda as regras depois de cada importação ou sincronização;
  - a geração de achados é idempotente: rodar de novo não duplica.
- **Banco de dados:**
  - `findings` (tipo, período, valor em centavos, situação, confiança e prazo) e `finding_orders`;
  - os totais do painel (soma dos achados, recuperado no mês) são calculados no back-end por `packages/auditoria`, e não em view do banco.
- **Front-end:**
  - os cartões de achado e o detalhe com a tabela de provas;
  - o selo "provável" com o botão "Confirmar / Não é achado".
- **Segurança:** o achado nunca expõe dados pessoais do cliente final. As provas usam só o número do pedido, a data e o valor.

## Critérios de aceite
- [ ] Cada regra tem testes com casos positivo, negativo e de borda, usando arquivos de exemplo.
- [ ] Rodar a auditoria duas vezes sobre os mesmos dados gera os mesmos achados.
- [ ] O total "A Audry achou R$ X" é igual à soma dos achados abertos.
- [ ] O dono consegue marcar "não é achado", e isso ensina a regra (ex.: vira campanha da loja).

## Fora do escopo
Detecção por aprendizado de máquina, auditoria de outros apps e auditoria de taxas de maquininha.
