import type { DbClient } from '@audry/db/db-client';
import type { PgDbConnection } from '@audry/db/pg-db-client';

/** Abre uma conexão nova (em produção, `createPgDbClient(env.HYPERDRIVE.connectionString)`). */
export type DbConnector = () => Promise<PgDbConnection>;

/**
 * Banco de UMA requisição (Pattern 5 da RESEARCH): a conexão só abre na primeira consulta e é a
 * mesma até o fim; `release()` devolve o fechamento para o `waitUntil`, ou null se nada abriu
 * (rotas como /health não pagam conexão).
 */
export type RequestDb = {
  readonly get: () => Promise<DbClient>;
  readonly release: () => Promise<void> | null;
};

/**
 * Cria o banco da requisição sobre um conector. Falha de conexão não fica em cache: quem chamar
 * de novo tenta de novo.
 * Exemplo: const requestDb = openRequestDb(() => createPgDbClient(env.HYPERDRIVE.connectionString));
 */
export function openRequestDb(connect: DbConnector): RequestDb {
  let opening: Promise<PgDbConnection> | null = null;
  return {
    get: async () => {
      opening ??= connect().catch((error: unknown) => {
        opening = null;
        throw error;
      });
      return (await opening).db;
    },
    release: () => (opening === null ? null : closeQuietly(opening)),
  };
}

// O fechamento roda depois da resposta; uma falha aqui não tem a quem ser devolvida.
async function closeQuietly(opening: Promise<PgDbConnection>): Promise<void> {
  try {
    await (await opening).close();
  } catch {
    // Conexão que nem abriu ou já caiu: nada a fechar.
  }
}
