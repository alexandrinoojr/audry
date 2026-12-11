import type { DbClient } from '@audry/db/db-client';
import { isSessionActive } from '@audry/db/session-status-repository';
import type { SessionStatus } from '../application/session-status';

/**
 * SessionStatus pelo Postgres: `private.is_session_active` (migration 20261211130300) lê
 * `auth.sessions` como definer; o SQL do app nunca nomeia `auth.*` (regra do 01-03).
 * Exemplo: createDbSessionStatus(requestDb.get).isActive(sessionId)
 */
export function createDbSessionStatus(getDb: () => Promise<DbClient>): SessionStatus {
  return {
    async isActive(sessionId) {
      return isSessionActive(await getDb(), sessionId);
    },
  };
}
