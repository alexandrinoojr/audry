-- Migration 7 (decisão do dono de 13/12/2026, pendência "reuso de refresh" da plan 01-06):
-- a sessão só é ativa se ainda tiver um refresh token não revogado.
--
-- Por quê: quando o GoTrue detecta reuso de refresh (refresh_token_already_used), ele marca todos
-- os auth.refresh_tokens da sessão como revoked, mas mantém a linha de auth.sessions. Com a regra
-- antiga, o access token já emitido continuava aceito por até 15 min depois do reuso. Agora a
-- revogação derruba o access na próxima requisição, como o logout (decisão 4).
--
-- Premissa: o GoTrue usa o esquema antigo de refresh (linhas em auth.refresh_tokens). Conferido no
-- audry-dev hospedado em 13/12/2026 com contagens: count(refresh_token_hmac_key) = 0 em
-- auth.sessions e auth.refresh_tokens com linhas. Se um dia o GoTrue passar ao esquema novo
-- (refresh_token_hmac_key preenchido, sem linhas em auth.refresh_tokens), esta regra recusa todas
-- as sessões (falha fechada): rever esta função antes de aceitar a troca.
--
-- ATENÇÃO: continua sendo a segunda função SECURITY DEFINER do projeto (migration 4), aprovada pelo
-- dono; qualquer mudança aqui exige nova revisão de segurança. Só responde true/false, sem devolver
-- dado de auth.*, e só audry_app pode chamá-la. CREATE OR REPLACE mantém dono e grants; o REVOKE e
-- o GRANT abaixo repetem a migration 4 para a intenção ficar explícita.
-- revoked = false (e não IS NOT TRUE): linha com revoked nulo não conta, falha fechada; usa o
-- índice refresh_tokens_session_id_revoked_idx (session_id, revoked) do próprio GoTrue.
CREATE OR REPLACE FUNCTION private.is_session_active(p_session_id uuid)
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
      AND EXISTS (
        SELECT 1
        FROM auth.refresh_tokens AS rt
        WHERE rt.session_id = s.id
          AND rt.revoked = false
      )
  );
$$;

REVOKE ALL ON FUNCTION private.is_session_active(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_session_active(uuid) TO audry_app;
