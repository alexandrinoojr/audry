# Bloco 06 · Avisos: push, WhatsApp e e-mail

## Objetivo
Levar a informação até o dono, que quase nunca abre o app sozinho.

## Regras de negócio
| Evento | Canal | Mensagem (exemplo) |
|---|---|---|
| Repasse caiu certo | Push | "Repasse de R$ 8.940 caiu certinho ✔" |
| Repasse veio menor | Push e WhatsApp | "Faltaram R$ 488 no repasse de hoje. Ver achado" |
| Novo achado | Push e WhatsApp | "Achei R$ 612 para você pegar de volta" |
| Prazo perto de vencer | WhatsApp | "Faltam 5 dias para contestar R$ 612" |
| Dinheiro voltou | Push e WhatsApp | "Os R$ 612 voltaram! 🎉" |
| Resumo semanal (segunda) | WhatsApp | 3 linhas: vendeu, sobrou e atenção |
| Resumo do mês | E-mail (PDF) e WhatsApp | "Seu mês em 1 página" |

1. O dono escolhe os canais e pode desligar cada tipo de aviso.
2. **WhatsApp:**
   - só com consentimento explícito (opt-in) no cadastro;
   - mensagens fora da janela de 24 horas usam modelos aprovados pela Meta.
3. **Silêncio:**
   - nenhum aviso entre 22h e 8h;
   - no máximo 1 WhatsApp por dia, exceto quando o repasse vem menor.
4. O push no iPhone só funciona com o PWA instalado (iOS 16.4+).

## Execução por camada
- **Back-end:**
  - serviço de envio com interface própria (`packages/notify`), com adaptadores para Web Push, WhatsApp Cloud API e e-mail transacional;
  - fila e nova tentativa;
  - registro de cada envio.
- **Banco de dados:** `notification_preferences`, `push_subscriptions`, `notifications_log` e `whatsapp_optins`.
- **Front-end:** central de avisos (o sino), preferências e pedido de permissão de push no momento certo, depois do primeiro achado e não na abertura do app.
- **Segurança:**
  - o número de WhatsApp é dado pessoal: criptografado e nunca salvo em log;
  - chaves VAPID e token da Meta ficam só nos segredos do Worker.

## Critérios de aceite
- [ ] Cada evento da tabela dispara no canal certo, uma única vez.
- [ ] Desligar um tipo de aviso para de enviar no ciclo seguinte.
- [ ] O custo de WhatsApp por loja por mês fica registrado para acompanhar a margem.

## Fora do escopo
SMS e chatbot conversacional (bloco 10).
