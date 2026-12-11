-- Seed SÓ do banco local (supabase start / db reset). O db push hospedado não roda seed.
-- Senha fictícia e local do papel da aplicação; no audry-dev ela é definida pelo dono no painel.
-- Este arquivo está na allowlist por caminho do .gitleaks.toml.
ALTER ROLE audry_app WITH PASSWORD 'audry_local_dev';
