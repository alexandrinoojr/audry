# Bloco 10 · Assistente com IA (futuro)

## Objetivo
O dono pergunta qualquer coisa à Audry em linguagem natural, no app ou no WhatsApp, e recebe uma resposta com os números da loja.

## Exemplos de perguntas
- "Quanto sobrou ontem?"
- "Por que o repasse veio menor?"
- "Vale a pena fazer cupom no fim de semana?"

## Regras
1. O assistente só lê dados da loja de quem pergunta, pela mesma RLS.
2. Ações com efeito (contestar ou salvar um preço) pedem confirmação do dono.
3. As respostas sempre trazem o número e a origem ("pelos seus repasses de novembro").
4. Nenhum dado pessoal de cliente final vai para o modelo.

## O que preparar desde o MVP
- Dados normalizados e consultáveis por data e canal (views do bloco 03).
- Funções de negócio expostas como ferramentas: `getMonthSummary`, `listFindings`, `simulatePrice` e `prepareDispute`.
- Um registro de eventos da loja, que serve de contexto para o assistente.

## Fora do escopo até decisão de produto
Escolha do modelo, custo por pergunta e limite por plano.
