# Modelo de dados (visão geral)

Postgres no Supabase. Regras que valem para todas as tabelas:
- **Valores em centavos**, em colunas `bigint` com o nome `<algo>_amount_cents`. Percentuais em `numeric(7,4)` com o nome `<algo>_rate`.
- **`store_id` em toda tabela de loja**, com RLS ativa.
- **Timestamps em UTC** (`timestamptz`). A exibição é no fuso `America/Sao_Paulo`.
- **Segredos cifrados:** tokens e telefone ficam em colunas `bytea` com o sufixo `_encrypted`, cifradas pelo back-end.
- **Padrões completos** (nomes, constraints, índices e migrations): skill `.claude/skills/database/SKILL.md`.

```
auth.users (Supabase: Google e link mágico)
   └─ profiles ─┬─ store_members ─ stores ─┬─ store_ifood_plan, store_campaigns, channel_settings, fixed_costs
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
| `store_ifood_plan`, `store_campaigns` | 01 | Plano e campanhas informados pelo dono |
| `ifood_connections` | 02 | `merchant_id`, token cifrado, `expires_at` e status |
| `imports` | 02 | Origem (upload, e-mail ou API), arquivo no Storage, status e contagens |
| `orders`, `order_ledger_entries` | 02 | A chave única dos lançamentos é (store_id, order_id, entry_type, reference_date) |
| `settlements`, `settlement_items` | 02 | Repasse previsto e pago, por período |
| `findings`, `finding_orders` | 03 | Tipo, período, valor, confiança, situação e prazo |
| `disputes`, `recoveries` | 04 | Protocolo, datas e crédito vinculado |
| `products`, `product_costs`, `channel_settings`, `fixed_costs`, `daily_closings` | 05 | O custo tem histórico por data |
| `notification_*`, `push_subscriptions`, `whatsapp_optins` | 06 | O telefone fica cifrado |
| `subscriptions`, `invoices`, `billing_events` | 07 | `billing_events` usa o ID do evento do gateway como chave única |
| `inferred_settings`, `store_health` | 09 | Estimativas automáticas e sinais de uso |

O detalhamento de colunas é feito na fase de cada bloco, com a skill `database`, e cada mudança vira uma migração em `supabase/migrations/`.
