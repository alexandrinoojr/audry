import type { DbClient } from './db-client';
import { assertUuid } from './errors';

// As duas GUCs, porque o nome lido por auth.uid() mudou entre versões do Supabase
// (request.jwt.claim.sub antigo e request.jwt.claims novo; Pattern 5 da RESEARCH).
// O terceiro argumento `true` faz o valor valer só dentro desta transação.
const SET_USER_CLAIMS_SQL =
  "SELECT set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)";

/**
 * Roda `work` numa transação em que a RLS enxerga `userId` como auth.uid().
 * COMMIT no sucesso; ROLLBACK e relança no erro. Toda consulta de loja passa por aqui.
 * Exemplo: const store = await withUserTx(db, userId, (tx) => findStoreForMember(tx, storeId));
 */
export async function withUserTx<Result>(
  db: DbClient,
  userId: string,
  work: (tx: DbClient) => Promise<Result>,
): Promise<Result> {
  assertUuid('userId', userId);
  await db.query('BEGIN');
  try {
    await db.query(SET_USER_CLAIMS_SQL, [buildUserClaims(userId), userId]);
    const result = await work(db);
    await db.query('COMMIT');
    return result;
  } catch (error) {
    // Se a conexão caiu, o ROLLBACK também falha; o erro original é o que explica a causa.
    await db.query('ROLLBACK').catch(() => undefined);
    throw error;
  }
}

function buildUserClaims(userId: string): string {
  return JSON.stringify({ sub: userId, role: 'authenticated' });
}
