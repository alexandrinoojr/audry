-- Migration 2 (plan 01-03): perfil do usuário, loja e vínculo usuário-loja.
--
-- Sem trigger: perfil, loja e vínculo são criados pelo back-end na rota de onboarding, numa
-- transação só (packages/db/src/onboarding-repository.ts). O "mínimo de um canal" (D-02) é regra
-- de negócio e fica no Zod e no caso de uso, não em CHECK (skill database §1).

CREATE TABLE public.profiles (
  id          uuid         NOT NULL,
  -- Cópia do e-mail verificado do JWT: audry_app não lê auth.users.
  email       varchar(320) NOT NULL,
  -- NULL: o provedor de login pode não informar o nome (link mágico nunca informa).
  full_name   varchar(120) NULL,
  created_at  timestamptz  NOT NULL DEFAULT now(),
  updated_at  timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT pk_profiles PRIMARY KEY (id),
  CONSTRAINT fk_profiles_user FOREIGN KEY (id) REFERENCES auth.users (id) ON DELETE CASCADE
);

CREATE TABLE public.stores (
  id                       uuid         NOT NULL DEFAULT gen_random_uuid(),
  name                     varchar(80)  NOT NULL,
  city                     varchar(80)  NOT NULL,
  menu_type                varchar(20)  NOT NULL,
  has_ifood_channel        boolean      NOT NULL DEFAULT false,
  has_whatsapp_channel     boolean      NOT NULL DEFAULT false,
  has_counter_channel      boolean      NOT NULL DEFAULT false,
  -- NULL: cadastro ainda não concluído; o app retoma do passo certo.
  onboarding_completed_at  timestamptz  NULL,
  created_at               timestamptz  NOT NULL DEFAULT now(),
  updated_at               timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT pk_stores PRIMARY KEY (id),
  CONSTRAINT ck_stores_menu_type
    CHECK (menu_type IN ('burger', 'acai', 'meal_box', 'pizza', 'snack_bar', 'other'))
);

CREATE TABLE public.store_members (
  id          uuid        NOT NULL DEFAULT gen_random_uuid(),
  store_id    uuid        NOT NULL,
  profile_id  uuid        NOT NULL,
  role        varchar(20) NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pk_store_members PRIMARY KEY (id),
  CONSTRAINT fk_store_members_store
    FOREIGN KEY (store_id) REFERENCES public.stores (id) ON DELETE CASCADE,
  CONSTRAINT fk_store_members_profile
    FOREIGN KEY (profile_id) REFERENCES public.profiles (id) ON DELETE CASCADE,
  CONSTRAINT uq_store_members_store_id_profile_id UNIQUE (store_id, profile_id),
  CONSTRAINT ck_store_members_role CHECK (role IN ('owner', 'member'))
);

-- Um único dono por loja: quem conhece o UUID de uma loja não consegue se declarar dono dela
-- (combinado com a política store_members_insert da migration 3).
CREATE UNIQUE INDEX uq_store_members_store_id_owner
  ON public.store_members (store_id) WHERE role = 'owner';
-- A FK store_id já é coberta pelo índice de uq_store_members_store_id_profile_id (coluna líder).
CREATE INDEX idx_store_members_profile_id ON public.store_members (profile_id);

-- Privilégio mínimo explícito: nada para as chaves do Supabase; audry_app sem DELETE nesta fase
-- (exclusão de conta é da fase 9, com papel de job).
REVOKE ALL ON public.profiles, public.stores, public.store_members
  FROM anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE ON public.profiles, public.stores, public.store_members TO audry_app;
