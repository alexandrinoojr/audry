import type { DbClient } from './db-client';
import { assertUuid } from './errors';

/**
 * true se a sessão do Supabase Auth (session_id do JWT) ainda existe e não passou do not_after.
 * Roda fora de withUserTx: a função private.is_session_active não depende das claims.
 * A API chama em toda requisição autenticada para o logout valer na hora (decisão 4 do dono).
 * Exemplo: if (!(await isSessionActive(db, claims.session_id))) throw new SessionExpiredError();
 */
export async function isSessionActive(db: DbClient, sessionId: string): Promise<boolean> {
  assertUuid('sessionId', sessionId);
  const { rows } = await db.query<{ active: boolean }>(
    'SELECT private.is_session_active($1) AS active',
    [sessionId],
  );
  return rows[0]?.active === true;
}
