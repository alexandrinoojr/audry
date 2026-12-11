# Bloco 09 · Piloto automático

## Objetivo
Para o dono que só conectou a API e nunca mais abre o app: a Audry continua entregando valor todo mês, e ele não cancela.

## Regras de negócio
1. **Rotina automática:**
   - sincronização diária;
   - conferência no dia do repasse;
   - resumo semanal e relatório mensal (bloco 06).
2. **Estimativas quando faltam dados**, sempre marcadas na tela:
   - **Plano:** a taxa mais frequente nos pedidos.
   - **Campanhas:** nos primeiros 30 dias, a Audry aprende os descontos recorrentes como campanhas da loja. Só um desconto novo ou fora do padrão vira achado "provável".
   - **CMV:** média por tipo de cardápio.
3. **Contestação com 1 toque:**
   - o WhatsApp leva o botão "Contestar";
   - o botão abre a mensagem já copiada e o Portal.
4. **Contestação assistida** (fase 2, se for viável):
   - o dono adiciona a equipe da Audry como usuário colaborador no Portal e a equipe contesta por ele;
   - **antes, verificar** se o Portal permite esse tipo de usuário e se os termos do iFood permitem o uso;
   - nunca pedir a senha do dono.
5. **Prova de trabalho:** mesmo sem achado, o resumo diz "Conferi 312 pedidos e 2 repasses. Tudo certo".
6. **Reengajamento:**
   - 21 dias sem abrir o app, com achado aberto, geram um aviso;
   - achados vencidos entram no relatório como "dinheiro que ficou na mesa".

## Execução por camada
- **Back-end:**
  - orquestração dos jobs (Cron e Queues);
  - aprendizado simples de campanhas recorrentes (frequência e padrão de dia e valor) em `packages/auditoria`.
- **Banco de dados:** `store_health` (último acesso, último sync e achados vencidos) e `inferred_settings` (valor estimado, origem e confiança).
- **Segurança:** os jobs usam um token de serviço com escopo por loja e respeitam a RLS nas consultas.

## Critérios de aceite
- [ ] Uma loja de teste conectada só pela API recebe todos os avisos do mês sem nenhuma ação.
- [ ] Toda estimativa aparece com a etiqueta e com o botão "Está certo?".

## Dependências
- Homologação do módulo Financeiro do iFood.
- Blocos 02, 03 e 06 prontos.
