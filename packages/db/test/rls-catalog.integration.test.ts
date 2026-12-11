import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PgDbConnection } from '../src/pg-db-client';
import { openAdminClient, openAppClient } from './helpers/admin-client';

// Checagens genéricas do catálogo (CONTA-12, T-01-10): varrem TODAS as tabelas de public, então
// as tabelas novas das plans seguintes entram sozinhas. Rodam como `postgres`, só lendo o catálogo.
const SUPABASE_KEY_ROLES = ['anon', 'authenticated', 'service_role'];
const TABLE_PRIVILEGES = [
  'SELECT',
  'INSERT',
  'UPDATE',
  'DELETE',
  'TRUNCATE',
  'REFERENCES',
  'TRIGGER',
];

let admin: PgDbConnection;

beforeAll(async () => {
  admin = await openAdminClient();
});

afterAll(async () => {
  await admin.close();
});

async function selectColumn(sql: string, values: readonly unknown[] = []): Promise<string[]> {
  const { rows } = await admin.db.query<{ item: string }>(sql, values);
  return rows.map((row) => row.item);
}

describe('catálogo de RLS do schema public', () => {
  it('existem tabelas em public (a varredura abaixo não é vazia)', async () => {
    const tables = await selectColumn(
      `SELECT c.relname AS item FROM pg_catalog.pg_class AS c
       JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')`,
    );

    expect(tables).toEqual(expect.arrayContaining(['profiles', 'stores', 'store_members']));
  });

  it('toda tabela de public tem RLS ativa', async () => {
    const withoutRls = await selectColumn(
      `SELECT c.relname AS item FROM pg_catalog.pg_class AS c
       JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity`,
    );

    expect(withoutRls).toEqual([]);
  });

  it('nenhuma tabela de public dá privilégio às chaves do Supabase (anon, authenticated, service_role)', async () => {
    const grants = await selectColumn(
      `SELECT c.relname || ':' || r.role_name || ':' || p.privilege AS item
       FROM pg_catalog.pg_class AS c
       JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
       CROSS JOIN unnest($1::text[]) AS r(role_name)
       CROSS JOIN unnest($2::text[]) AS p(privilege)
       WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm')
         AND has_table_privilege(r.role_name, c.oid, p.privilege)`,
      [SUPABASE_KEY_ROLES, TABLE_PRIVILEGES],
    );

    expect(grants).toEqual([]);
  });

  it('audry_app não é superuser nem tem BYPASSRLS', async () => {
    const { rows } = await admin.db.query<{ rolsuper: boolean; rolbypassrls: boolean }>(
      "SELECT rolsuper, rolbypassrls FROM pg_catalog.pg_roles WHERE rolname = 'audry_app'",
    );

    expect(rows).toEqual([{ rolsuper: false, rolbypassrls: false }]);
  });

  it('nenhuma política de public é USING (true) ou WITH CHECK (true)', async () => {
    const openPolicies = await selectColumn(
      `SELECT tablename || '.' || policyname AS item FROM pg_catalog.pg_policies
       WHERE schemaname = 'public'
         AND (btrim(coalesce(qual, '')) IN ('true', '(true)')
              OR btrim(coalesce(with_check, '')) IN ('true', '(true)'))`,
    );

    expect(openPolicies).toEqual([]);
  });

  it('toda política de public vale só para audry_app', async () => {
    const policyRoles = await selectColumn(
      `SELECT tablename || '.' || policyname || '=' || array_to_string(roles, ',') AS item
       FROM pg_catalog.pg_policies WHERE schemaname = 'public'`,
    );

    expect(policyRoles.length).toBeGreaterThan(0);
    expect(policyRoles.filter((entry) => !entry.endsWith('=audry_app'))).toEqual([]);
  });
});

describe('funções SECURITY DEFINER (T-01-09)', () => {
  it('toda função SECURITY DEFINER de public e private fixa search_path vazio', async () => {
    const unsafe = await selectColumn(
      `SELECT n.nspname || '.' || p.proname AS item FROM pg_catalog.pg_proc AS p
       JOIN pg_catalog.pg_namespace AS n ON n.oid = p.pronamespace
       WHERE n.nspname IN ('public', 'private') AND p.prosecdef
         AND NOT coalesce(p.proconfig, '{}'::text[]) && ARRAY['search_path=""', 'search_path=']`,
    );

    expect(unsafe).toEqual([]);
  });

  it('as chaves do Supabase não executam nenhuma função do schema private', async () => {
    const executable = await selectColumn(
      `SELECT p.proname || ':' || r.role_name AS item FROM pg_catalog.pg_proc AS p
       JOIN pg_catalog.pg_namespace AS n ON n.oid = p.pronamespace
       CROSS JOIN unnest($1::text[]) AS r(role_name)
       WHERE n.nspname = 'private' AND has_function_privilege(r.role_name, p.oid, 'EXECUTE')`,
      [SUPABASE_KEY_ROLES],
    );

    expect(executable).toEqual([]);
  });
});

// Corrected assumption A5: audry_app has no access to schema auth (owned by supabase_admin;
// `postgres` lacks GRANT OPTION, so the GRANT in migration 20261211130000 is a no-op). Policies
// may call auth.uid() because CREATE POLICY binds its OID; ad-hoc app SQL must never name auth.*.
describe('fronteira de audry_app com o schema auth', () => {
  it('audry_app não tem USAGE no schema auth nem privilégio em tabela de auth', async () => {
    const leaks = await selectColumn(
      `SELECT 'schema auth:USAGE' AS item WHERE has_schema_privilege('audry_app', 'auth', 'USAGE')
       UNION ALL
       SELECT c.relname || ':' || p.privilege AS item FROM pg_catalog.pg_class AS c
       JOIN pg_catalog.pg_namespace AS n ON n.oid = c.relnamespace
       CROSS JOIN unnest($1::text[]) AS p(privilege)
       WHERE n.nspname = 'auth' AND c.relkind IN ('r', 'p', 'v', 'm')
         AND has_table_privilege('audry_app', c.oid, p.privilege)`,
      [TABLE_PRIVILEGES],
    );

    expect(leaks).toEqual([]);
  });

  it('SQL avulso como audry_app não lê auth.users nem nomeia auth.uid() (42501)', async () => {
    const app = await openAppClient();
    try {
      const readUsers = app.db.query('SELECT id FROM auth.users LIMIT 1');
      await expect(readUsers).rejects.toMatchObject({ code: '42501' });
      await expect(app.db.query('SELECT auth.uid()')).rejects.toMatchObject({ code: '42501' });
    } finally {
      await app.close();
    }
  });
});
