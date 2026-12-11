// URLs do Postgres LOCAL (supabase start, porta 54322) com senhas fictícias e públicas:
// `postgres` é o padrão do Supabase CLI e `audry_local_dev` vem do supabase/seed.sql.
// Este arquivo está na allowlist por caminho do .gitleaks.toml. A CI pode sobrescrever pelo ambiente.
const LOCAL_ADMIN_URL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const LOCAL_APP_URL = 'postgresql://audry_app:audry_local_dev@127.0.0.1:54322/postgres';

/** URL do dono do schema (seed e limpeza) e do papel da aplicação (testes sob RLS). */
export type LocalDatabaseUrls = {
  readonly admin: string;
  readonly app: string;
};

type DatabaseUrlEnv = {
  readonly DATABASE_ADMIN_URL?: string | undefined;
  readonly DATABASE_APP_URL?: string | undefined;
};

/**
 * Resolve as URLs dos testes de integração: ambiente primeiro, constantes locais depois.
 * Exemplo: const urls = resolveLocalDatabaseUrls(process.env);
 */
export function resolveLocalDatabaseUrls(env: DatabaseUrlEnv): LocalDatabaseUrls {
  return {
    admin: nonEmptyOr(env.DATABASE_ADMIN_URL, LOCAL_ADMIN_URL),
    app: nonEmptyOr(env.DATABASE_APP_URL, LOCAL_APP_URL),
  };
}

function nonEmptyOr(value: string | undefined, fallback: string): string {
  return value !== undefined && value.trim() !== '' ? value : fallback;
}
