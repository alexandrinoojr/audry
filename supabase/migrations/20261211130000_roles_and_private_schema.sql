-- Migration 1 (plan 01-03): papel da aplicação, schema private e privilégios padrão.
--
-- audry_app é o papel do Worker (via Hyperdrive). Ele NÃO é superuser nem tem BYPASSRLS: toda
-- leitura e escrita passa pelas políticas de RLS com as claims do usuário da requisição.
-- A senha nunca fica aqui: no local vem do seed.sql (valor fictício); no audry-dev, do painel.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'audry_app') THEN
    CREATE ROLE audry_app LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
END
$$;

-- Teto por consulta e por transação parada: uma requisição presa não segura conexão do pool.
ALTER ROLE audry_app SET statement_timeout = '10s';
ALTER ROLE audry_app SET idle_in_transaction_session_timeout = '15s';

-- private guarda as funções técnicas da RLS; ninguém além de audry_app enxerga o schema.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO audry_app;
GRANT USAGE ON SCHEMA public TO audry_app;

-- auth.uid() lê as claims definidas por withUserTx (request.jwt.claims). Suposição A5 da
-- RESEARCH: o teste de isolamento falha alto se audry_app não conseguir chamar a função.
GRANT USAGE ON SCHEMA auth TO audry_app;
GRANT EXECUTE ON FUNCTION auth.uid() TO audry_app;

-- Defesa em profundidade: o que nascer em public não fica exposto às chaves do Supabase,
-- mesmo que a Data API seja ligada por engano (docs/seguranca/seguranca-supabase.md §3).
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON FUNCTIONS FROM anon, authenticated, service_role;
