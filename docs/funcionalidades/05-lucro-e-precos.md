# Bloco 05 · Lucro de verdade e simulador de preço

## Objetivo
Mostrar quanto sobra de verdade em cada prato e em cada canal, e ajudar o dono a ajustar o preço.

## Regras de negócio
1. **Fórmula do lucro por venda:** preço − comissão − taxa de pagamento − cupom pago pela loja − custo de entrega − embalagem − CMV do prato. Tudo é calculado em centavos.
2. Os parâmetros variam por canal:
   - **iFood:** comissão e taxa de pagamento reais, vindas dos lançamentos.
   - **WhatsApp e balcão:** taxa da maquininha ou do Pix e custo do motoboy, informados pelo dono.
3. **Semáforo:**
   - prejuízo (lucro < 0) em vermelho;
   - apertado (margem < 20%) em amarelo;
   - bom em verde.
4. **CMV:**
   - o dono informa o custo de cada prato direto ou pelo modo guiado (ingredientes e embalagem);
   - sem essa informação, a Audry usa uma estimativa por tipo de cardápio (30% a 35%), com a etiqueta "estimado".
5. **Simulador:**
   - mudar o preço recalcula todos os canais na hora;
   - a dica da Audry sugere o menor preço com 25% de margem no iFood e sem prejuízo com cupom;
   - o dono pode salvar o novo preço, que só fica guardado na Audry e não é enviado ao iFood.
6. **Lucro do mês** = soma dos lucros por venda − custos fixos informados. Enquanto os custos fixos não forem informados, a tela diz "faltam os custos fixos".
7. **Fechamento do dia** para WhatsApp e balcão: quanto vendeu e em qual forma de pagamento, em 30 segundos.

## Dados e fontes
- **iFood:** itens dos pedidos pela API Order (só pedidos novos) ou pelo Relatório de Pedidos exportado.
- **Dono:** custos, taxas por canal e custos fixos.

## Telas
- **Celular:** `Lucro de verdade`, `Simular preço`.
- **Web:** `Web 3` (tabela-semáforo e simulador lado a lado).

## Execução por camada
- **Back-end:** as funções de cálculo ficam em `packages/auditoria/profit`, puras e testadas, e o back-end é a fonte oficial de todos os valores. O simulador do front-end reaproveita essas funções só para a prévia rotulada como "simulação". Ao salvar, envia apenas o preço e o back-end recalcula tudo.
- **Banco de dados:** `products`, `product_costs` (com histórico), `channel_settings`, `fixed_costs` e `daily_closings`.
- **Front-end:**
  - tabela-semáforo e simulador com botões de mais e menos e régua deslizante;
  - cadastro rápido de produto;
  - fechamento do dia.

## Critérios de aceite
- [ ] O cálculo bate com uma planilha de referência em 10 cenários, incluindo cupom, entrega grátis e preço abaixo do custo.
- [ ] O simulador responde em menos de 100 ms e funciona sem internet.
- [ ] Valores estimados sempre aparecem marcados como "estimado".

## Fora do escopo
Ficha técnica completa com estoque e atualizar o preço no cardápio do iFood (só com o Catalog API, mais tarde).
