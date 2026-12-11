-- Migration 5 (plan 01-12): histórico do plano do iFood por loja (CONTA-07, D-06 a D-09).
--
-- Uma linha por plano vigente desde uma data (valid_from_date, no fuso de São Paulo). Mudar de
-- plano grava linha nova; salvar de novo no mesmo dia atualiza a linha do dia (ON CONFLICT no
-- repositório). Sem política de DELETE: o histórico não se apaga pelo app (D-09). O plano vigente
-- numa data é escolhido por selectEffectiveIfoodPlan (packages/auditoria), não por view.

CREATE TABLE public.store_ifood_plans (
  id               uuid          NOT NULL DEFAULT gen_random_uuid(),
  store_id         uuid          NOT NULL,
  plan_type        varchar(20)   NOT NULL,
  commission_rate  numeric(7,4)  NOT NULL,   -- 0.2300 = 23%; a conversão 23 <-> 0.23 é só exibição (D-07)
  valid_from_date  date          NOT NULL,
  created_at       timestamptz   NOT NULL DEFAULT now(),
  updated_at       timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT pk_store_ifood_plans PRIMARY KEY (id),
  CONSTRAINT fk_store_ifood_plans_store FOREIGN KEY (store_id)
    REFERENCES public.stores (id) ON DELETE CASCADE,
  CONSTRAINT uq_store_ifood_plans_store_id_valid_from_date UNIQUE (store_id, valid_from_date),
  CONSTRAINT ck_store_ifood_plans_plan_type CHECK (plan_type IN ('basic', 'delivery')),
  CONSTRAINT ck_store_ifood_plans_commission_rate_range
    CHECK (commission_rate >= 0 AND commission_rate <= 1)
);

-- O UNIQUE (store_id, valid_from_date) já cobre buscas por store_id; o índice explícito segue a
-- regra da skill database (índice em toda FK) e mantém o padrão das outras tabelas de loja.
CREATE INDEX idx_store_ifood_plans_store_id ON public.store_ifood_plans (store_id);

ALTER TABLE public.store_ifood_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY store_ifood_plans_select ON public.store_ifood_plans
  FOR SELECT TO audry_app
  USING ((SELECT private.is_store_member(store_id)));
CREATE POLICY store_ifood_plans_insert ON public.store_ifood_plans
  FOR INSERT TO audry_app
  WITH CHECK ((SELECT private.is_store_member(store_id)));
-- O UPDATE serve ao upsert do mesmo dia; o WITH CHECK impede mover a linha para outra loja.
CREATE POLICY store_ifood_plans_update ON public.store_ifood_plans
  FOR UPDATE TO audry_app
  USING ((SELECT private.is_store_member(store_id)))
  WITH CHECK ((SELECT private.is_store_member(store_id)));

-- Sem política de remoção (D-09): o app nunca apaga histórico de plano.

REVOKE ALL ON public.store_ifood_plans FROM anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE ON public.store_ifood_plans TO audry_app;
