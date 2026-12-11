# Bloco 07 · Assinatura, teste grátis e planos

## Objetivo
Transformar o valor achado em assinatura, sem atrito para começar.

## Regras de negócio (proposta atual, a validar com os primeiros clientes)
1. **Teste grátis de 15 dias**, com tudo liberado e **sem cartão** no cadastro. Os 15 dias cobrem pelo menos 2 repasses semanais ao vivo.
2. **Fim do teste:** a conta cai no plano **Grátis**, sem bloquear:
   - a Audry continua conferindo e mostra o **total achado**;
   - os detalhes, as provas e a recuperação ficam bloqueados.
3. **Planos:**

| Plano | Preço | Inclui |
|---|---|---|
| Grátis | R$ 0 | 1 loja, total achado no mês e lucro por canal resumido |
| Essencial | R$ 59/mês | Achados com provas, recuperação guiada, avisos (push e WhatsApp) e lucro por canal |
| Pro | R$ 99/mês | Essencial, mais lucro por prato, simulador, histórico de 12 meses e outros apps quando chegarem |
| Loja adicional | + R$ 39/mês | Para quem tem mais de uma unidade |
| Anual | 2 meses grátis | Essencial R$ 590/ano e Pro R$ 990/ano |

4. **Garantia:** se a Audry não achar pelo menos o valor da mensalidade nos primeiros 30 dias pagos, o dono recebe o dinheiro de volta.
5. **Formas de pagamento:** Pix recorrente ou boleto, e cartão de crédito. O gateway fica para decidir no ADR-002 (Asaas, Mercado Pago ou Stripe).
6. **Atraso no pagamento:**
   - 7 dias de tolerância;
   - depois disso, a conta volta para o plano Grátis, sem apagar dados.
7. **Cobrança de 20% do recuperado:** fora do MVP.

## Execução por camada
- **Back-end:**
  - webhook do gateway, idempotente por ID de evento;
  - verificação de plano em cada rota protegida (`requirePlan('essencial')`);
  - job de fim de teste com e-mail e WhatsApp no dia 12 ("faltam 3 dias") e no dia 15.
- **Banco de dados:** `subscriptions` (plano, situação, `trial_ends_at` e `current_period_end`), `invoices` e `billing_events`.
- **Front-end:**
  - tela de planos;
  - selo "Teste: faltam X dias";
  - tela de bloqueio suave: "Achei R$ 740 este mês. Assine para ver e recuperar".
- **Segurança:**
  - os dados de cartão nunca passam pelo Audry (checkout do gateway);
  - a assinatura do webhook é verificada.

## Critérios de aceite
- [ ] Um cadastro novo ganha 15 dias de Pro sem pedir cartão.
- [ ] No dia 16, os detalhes ficam bloqueados e o total achado continua visível.
- [ ] Um pagamento confirmado libera o plano em menos de 1 minuto.
- [ ] Reenviar o mesmo webhook não duplica a fatura.

## Fora do escopo
Cupons de desconto, afiliados e nota fiscal automática (avaliar na contabilidade).
