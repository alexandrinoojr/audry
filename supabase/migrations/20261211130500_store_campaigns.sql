-- Migration 6 (plan 01-13): promoções que o dono ativou por conta própria (CONTA-08, D-04).
--
-- Cada promoção guarda o tipo, o valor (em centavos OU em fração, conforme o tipo), início e fim
-- opcionais e os dias da semana numa tabela filha, sempre em linhas explícitas (nunca "sem linha =
-- todos os dias"). As regras por tipo (entrega grátis sem valor, % no cardápio só com %) e o
-- "pelo menos um dia" ficam no Zod e no caso de uso; o banco garante faixa, valor único e período.
-- "Encerrar" grava o fim com a data de hoje; "Remover" apaga de vez (decisão 8 do dono) e os dias
-- caem em cascata.

CREATE TABLE public.store_campaigns (
  id                    uuid          NOT NULL DEFAULT gen_random_uuid(),
  store_id              uuid          NOT NULL,
  campaign_type         varchar(20)   NOT NULL,   -- coupon | item_discount | free_delivery | menu_percentage
  discount_amount_cents bigint        NULL,       -- NULL: o tipo não usa valor em reais
  discount_rate         numeric(7,4)  NULL,       -- NULL: o tipo não usa percentual; 0.1000 = 10%
  start_date            date          NULL,       -- NULL: sem início definido
  end_date              date          NULL,       -- NULL: sem fim definido
  created_at            timestamptz   NOT NULL DEFAULT now(),
  updated_at            timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT pk_store_campaigns PRIMARY KEY (id),
  -- Alvo da FK composta dos dias: o dia só aponta para promoção da MESMA loja.
  CONSTRAINT uq_store_campaigns_id_store_id UNIQUE (id, store_id),
  CONSTRAINT fk_store_campaigns_store FOREIGN KEY (store_id)
    REFERENCES public.stores (id) ON DELETE CASCADE,
  CONSTRAINT ck_store_campaigns_type
    CHECK (campaign_type IN ('coupon', 'item_discount', 'free_delivery', 'menu_percentage')),
  CONSTRAINT ck_store_campaigns_single_value
    CHECK (discount_amount_cents IS NULL OR discount_rate IS NULL),
  CONSTRAINT ck_store_campaigns_amount_non_negative
    CHECK (discount_amount_cents IS NULL OR discount_amount_cents >= 0),
  CONSTRAINT ck_store_campaigns_rate_range
    CHECK (discount_rate IS NULL OR (discount_rate >= 0 AND discount_rate <= 1)),
  CONSTRAINT ck_store_campaigns_period
    CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date)
);

CREATE INDEX idx_store_campaigns_store_id ON public.store_campaigns (store_id);

CREATE TABLE public.store_campaign_weekdays (    -- dias da semana em tabela filha (skill: nada de lista em coluna)
  id           uuid        NOT NULL DEFAULT gen_random_uuid(),
  store_id     uuid        NOT NULL,
  campaign_id  uuid        NOT NULL,
  weekday      smallint    NOT NULL,              -- 0 = domingo … 6 = sábado
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pk_store_campaign_weekdays PRIMARY KEY (id),
  CONSTRAINT fk_store_campaign_weekdays_campaign FOREIGN KEY (campaign_id, store_id)
    REFERENCES public.store_campaigns (id, store_id) ON DELETE CASCADE,   -- impede cruzar lojas
  CONSTRAINT uq_store_campaign_weekdays_campaign_id_weekday UNIQUE (campaign_id, weekday),
  CONSTRAINT ck_store_campaign_weekdays_weekday CHECK (weekday BETWEEN 0 AND 6)
);

-- O UNIQUE (campaign_id, weekday) já cobre a busca dos dias de uma promoção; o índice por loja
-- serve à RLS e às consultas por store_id (skill database: índice em toda FK).
CREATE INDEX idx_store_campaign_weekdays_store_id ON public.store_campaign_weekdays (store_id);

ALTER TABLE public.store_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_campaign_weekdays ENABLE ROW LEVEL SECURITY;

-- Em toda política de escrita, o WITH CHECK impede mover a linha para outra loja.
CREATE POLICY store_campaigns_select ON public.store_campaigns
  FOR SELECT TO audry_app
  USING ((SELECT private.is_store_member(store_id)));
CREATE POLICY store_campaigns_insert ON public.store_campaigns
  FOR INSERT TO audry_app
  WITH CHECK ((SELECT private.is_store_member(store_id)));
CREATE POLICY store_campaigns_update ON public.store_campaigns
  FOR UPDATE TO audry_app
  USING ((SELECT private.is_store_member(store_id)))
  WITH CHECK ((SELECT private.is_store_member(store_id)));
CREATE POLICY store_campaigns_delete ON public.store_campaigns
  FOR DELETE TO audry_app
  USING ((SELECT private.is_store_member(store_id)));

CREATE POLICY store_campaign_weekdays_select ON public.store_campaign_weekdays
  FOR SELECT TO audry_app
  USING ((SELECT private.is_store_member(store_id)));
CREATE POLICY store_campaign_weekdays_insert ON public.store_campaign_weekdays
  FOR INSERT TO audry_app
  WITH CHECK ((SELECT private.is_store_member(store_id)));
CREATE POLICY store_campaign_weekdays_update ON public.store_campaign_weekdays
  FOR UPDATE TO audry_app
  USING ((SELECT private.is_store_member(store_id)))
  WITH CHECK ((SELECT private.is_store_member(store_id)));
CREATE POLICY store_campaign_weekdays_delete ON public.store_campaign_weekdays
  FOR DELETE TO audry_app
  USING ((SELECT private.is_store_member(store_id)));

REVOKE ALL ON public.store_campaigns FROM anon, authenticated, service_role;
REVOKE ALL ON public.store_campaign_weekdays FROM anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_campaigns TO audry_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.store_campaign_weekdays TO audry_app;
