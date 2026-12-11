-- Migration 3 (plan 01-03): RLS das tabelas de conta e loja.
--
-- Todas as políticas são TO audry_app (nenhuma para anon/authenticated): mesmo com a Data API
-- ligada por engano, um JWT do Supabase não enxerga uma linha. auth.uid() lê as claims definidas
-- por packages/db/src/with-user-tx.ts em cada transação.

-- Única função SECURITY DEFINER aceita sem revisão extra (skill database §0). Ela precisa ler
-- store_members sem passar pela RLS de store_members, que só mostra os vínculos do próprio usuário.
CREATE FUNCTION private.is_store_member(p_store_id uuid)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.store_members AS sm
    WHERE sm.store_id = p_store_id
      AND sm.profile_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION private.is_store_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_store_member(uuid) TO audry_app;

-- ENABLE sem FORCE: com FORCE, a função definer (dona postgres) também seria barrada pela RLS.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select ON public.profiles
  FOR SELECT TO audry_app
  USING (id = (SELECT auth.uid()));
CREATE POLICY profiles_insert ON public.profiles
  FOR INSERT TO audry_app
  WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY profiles_update ON public.profiles
  FOR UPDATE TO audry_app
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY stores_select ON public.stores
  FOR SELECT TO audry_app
  USING ((SELECT private.is_store_member(id)));
-- Qualquer usuário logado cria loja; a regra "uma loja por conta" fica no caso de uso
-- (createStoreWithOwner), e a loja só fica visível depois do vínculo de dono.
CREATE POLICY stores_insert ON public.stores
  FOR INSERT TO audry_app
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);
CREATE POLICY stores_update ON public.stores
  FOR UPDATE TO audry_app
  USING ((SELECT private.is_store_member(id)))
  WITH CHECK ((SELECT private.is_store_member(id)));

CREATE POLICY store_members_select ON public.store_members
  FOR SELECT TO audry_app
  USING (profile_id = (SELECT auth.uid()));
-- Só o próprio usuário, só como dono: com uq_store_members_store_id_owner, ninguém se vincula a
-- uma loja alheia conhecendo o UUID dela. Convite de membro fica para uma fase futura.
CREATE POLICY store_members_insert ON public.store_members
  FOR INSERT TO audry_app
  WITH CHECK (profile_id = (SELECT auth.uid()) AND role = 'owner');

-- Sem políticas de DELETE nesta fase: exclusão de conta e loja é da fase 9.
