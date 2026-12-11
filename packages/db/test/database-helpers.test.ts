import { createServer, type Server } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { resolveLocalDatabaseUrls } from './helpers/local-database-urls';
import { canReach, parseDatabaseAddress } from './helpers/require-database';

describe('resolveLocalDatabaseUrls', () => {
  it('sem ambiente, usa o Postgres local do supabase start (porta 54322)', () => {
    const urls = resolveLocalDatabaseUrls({});

    expect(parseDatabaseAddress(urls.admin)).toEqual({ host: '127.0.0.1', port: 54322 });
    expect(new URL(urls.app).username).toBe('audry_app');
    expect(new URL(urls.admin).username).toBe('postgres');
  });

  it('o ambiente da CI sobrescreve as duas URLs; valor em branco é ignorado', () => {
    const urls = resolveLocalDatabaseUrls({
      DATABASE_ADMIN_URL: 'postgresql://ci-admin@db:5432/postgres',
      DATABASE_APP_URL: '  ',
    });

    expect(urls.admin).toBe('postgresql://ci-admin@db:5432/postgres');
    expect(new URL(urls.app).username).toBe('audry_app');
  });
});

describe('parseDatabaseAddress', () => {
  it('sem porta na URL, assume 5432', () => {
    expect(parseDatabaseAddress('postgresql://u@localhost/db')).toEqual({
      host: 'localhost',
      port: 5432,
    });
  });
});

/** Servidor TCP numa porta livre do loopback; devolve o servidor e a porta escolhida. */
async function listenOnFreePort(): Promise<{ listening: Server; port: number }> {
  const listening = createServer();
  await new Promise<void>((resolve) => listening.listen(0, '127.0.0.1', resolve));
  const address = listening.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  return { listening, port };
}

describe('canReach', () => {
  let server: Server | null = null;

  afterEach(async () => {
    await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
    server = null;
  });

  it('true quando há algo escutando na porta', async () => {
    const { listening, port } = await listenOnFreePort();
    server = listening;

    expect(await canReach('127.0.0.1', port, 1_000)).toBe(true);
  });

  it('false quando a porta está fechada', async () => {
    const { listening, port } = await listenOnFreePort();
    await new Promise<void>((resolve) => listening.close(() => resolve()));

    expect(await canReach('127.0.0.1', port, 1_000)).toBe(false);
  });
});
