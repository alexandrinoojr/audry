import pg from 'pg';
import type { DbClient, DbQueryResult } from './db-client';

/** Conexão aberta: o cliente do projeto e o fechamento explícito (o Worker fecha no waitUntil). */
export type PgDbConnection = {
  readonly db: DbClient;
  close(): Promise<void>;
};

/**
 * Abre UMA conexão `pg` (um Client por requisição, Pattern 5 da RESEARCH) e a embrulha no DbClient.
 * Exemplo: const { db, close } = await createPgDbClient(env.HYPERDRIVE.connectionString);
 */
export async function createPgDbClient(connectionString: string): Promise<PgDbConnection> {
  const client = new pg.Client({ connectionString });
  await client.connect();
  return {
    db: wrapPgClient(client),
    close: () => client.end(),
  };
}

function wrapPgClient(client: pg.Client): DbClient {
  return {
    async query<Row>(text: string, values?: readonly unknown[]): Promise<DbQueryResult<Row>> {
      const result = await client.query(text, values === undefined ? [] : [...values]);
      return { rows: result.rows as Row[], rowCount: result.rowCount ?? 0 };
    },
  };
}
