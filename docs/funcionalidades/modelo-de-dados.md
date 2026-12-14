# Modelo de dados (visão geral)

Postgres no Supabase. Regras que valem para todas as tabelas:
- **Valores em centavos**, em colunas `bigint` com o nome `<algo>_amount_cents`. Percentuais em `numeric(7,4)` com o nome `<algo>_rate`.
- **`store_id` em toda tabela de loja**, com RLS ativa.
- **Timestamps em UTC** (`timestamptz`). A exibição é no fuso `America/Sao_Paulo`.
- **Segredos cifrados:** tokens e telefone ficam em colunas `bytea` com o sufixo `_encrypted`, cifradas pelo back-end.
- **Padrões completos** (nomes, constraints, índices e migrations): skill `.claude/skills/database/SKILL.md`.

```
auth.users (Supabase: Google e link mágico)
   └─ profiles ─┬─ store_members ─ stores ─┬─ store_ifood_plans, store_campaigns ─ store_campaign_weekdays, channel_settings, fixed_costs
                │                          ├─ ifood_connections (token cifrado)
                │                          ├─ imports ─ orders ─ order_ledger_entries
                │                          ├─ settlements ─ settlement_items
                │                          ├─ findings ─ finding_orders ─ disputes ─ recoveries
                │                          ├─ products ─ product_costs; daily_closings
                │                          ├─ inferred_settings, store_health
                │                          └─ subscriptions ─ invoices, billing_events
                └─ notification_preferences, push_subscriptions, whatsapp_optins, notifications_log
```

| Tabela | Bloco | Observação |
|---|---|---|
| `profiles`, `stores`, `store_members` | 01 | `store_members` já prevê várias lojas e vários usuários |
| `store_ifood_plans` | 01 | Plano do iFood e comissão informados pelo dono, com histórico: uma linha por mudança, com `valid_from_date` (D-09). Mudar de plano cria uma linha nova e não apaga a anterior |
| `store_campaigns`, `store_campaign_weekdays` | 01 | Promoções que o dono ativou (tipo, valor em `_amount_cents` ou `_rate`, início e fim opcionais) e os dias da semana em que cada uma vale, uma linha por dia (D-04) |
| `ifood_connections` | 02 | `merchant_id`, token cifrado, `expires_at` e status |
| `imports` | 02 | Origem (upload, e-mail ou API), arquivo no Storage, status e contagens |
| `orders`, `order_ledger_entries` | 02 | A chave única dos lançamentos é (store_id, entry_key): `entry_key` normaliza pedido (ou vazio), evento (fato gerador), tipo, descrição, momento original do faturamento, parcela e ocorrência; os valores ficam fora da chave e entram num `values_hash` (fase 2, D-15). A chave antiga (pedido + tipo + data) juntava "Comissão do iFood" e "Taxa de transação" do mesmo pedido |
| `settlements`, `settlement_items` | 02 | Repasse previsto e pago, por período |
| `findings`, `finding_orders` | 03 | Tipo, período, valor, confiança, situação e prazo |
| `disputes`, `recoveries` | 04 | Protocolo, datas e crédito vinculado |
| `products`, `product_costs`, `channel_settings`, `fixed_costs`, `daily_closings` | 05 | O custo tem histórico por data |
| `notification_*`, `push_subscriptions`, `whatsapp_optins` | 06 | O telefone fica cifrado |
| `subscriptions`, `invoices`, `billing_events` | 07 | `billing_events` usa o ID do evento do gateway como chave única |
| `inferred_settings`, `store_health` | 09 | Estimativas automáticas e sinais de uso |

O detalhamento de colunas é feito na fase de cada bloco, com a skill `database`, e cada mudança vira uma migração em `supabase/migrations/`.
