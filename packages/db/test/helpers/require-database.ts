import { Socket } from 'node:net';
import { resolveLocalDatabaseUrls } from './local-database-urls';

const CONNECT_TIMEOUT_MS = 3_000;
const DATABASE_DOWN_MESSAGE = 'Banco local fora do ar: rode pnpm db:start';

/** Host e porta de uma URL postgresql://; a porta padrão do Postgres é 5432. */
export function parseDatabaseAddress(url: string): { host: string; port: number } {
  const parsed = new URL(url);
  return { host: parsed.hostname, port: parsed.port === '' ? 5432 : Number(parsed.port) };
}

/** true se algo aceita conexão TCP em host:porta dentro do tempo limite. */
export function canReach(host: string, port: number, timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new Socket();
    const finish = (reachable: boolean): void => {
      socket.destroy();
      resolve(reachable);
    };
    socket.setTimeout(timeoutMs, () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host, () => finish(true));
  });
}

/**
 * globalSetup do vitest.integration.config.ts: falha a suíte inteira, com a instrução certa,
 * se o Postgres local não estiver de pé (em vez de N testes com ECONNREFUSED).
 */
export default async function requireDatabase(): Promise<void> {
  const { host, port } = parseDatabaseAddress(resolveLocalDatabaseUrls(process.env).admin);
  if (await canReach(host, port, CONNECT_TIMEOUT_MS)) return;
  throw new Error(`${DATABASE_DOWN_MESSAGE} (sem resposta em ${host}:${port})`);
}
