-- Migration 4 (plan 01-03): sessão ativa no banco, para o logout valer na hora (decisão 4 do dono).
--
-- ATENÇÃO: segunda função SECURITY DEFINER do projeto, fora da regra "só is_store_member sem
-- revisão" da skill database. Aprovada pelo dono (Open Question 4 da RESEARCH da fase 1); qualquer
-- mudança aqui exige nova revisão de segurança. Ela só responde true/false, sem devolver dado
-- de auth.sessions, e só audry_app pode chamá-la.
--
-- O JWT de acesso vale 15 min; sem esta checagem, ele continuaria aceito depois do logout ou da
-- revogação por reuso do refresh token. A API chama a função com o session_id do JWT.
-- not_after: instante em que o GoTrue encerra a sessão (time-box); NULL = sem limite.
CREATE FUNCTION private.is_session_active(p_session_id uuid)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.sessions AS s
    WHERE s.id = p_session_id
      AND (s.not_after IS NULL OR s.not_after > pg_catalog.now())
  );
$$;

REVOKE ALL ON FUNCTION private.is_session_active(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_session_active(uuid) TO audry_app;
