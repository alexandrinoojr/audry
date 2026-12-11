import type { DbClient } from '@audry/db/db-client';
import { markOnboardingCompleted, readStoreSummary } from '@audry/db/stores-repository';
import { withUserTx } from '@audry/db/with-user-tx';
import type { OnboardingCompleter } from '../application/complete-onboarding';

/**
 * OnboardingCompleter pelo Postgres: numa `withUserTx`, confere que a loja é do usuário (filtro de
 * membro + RLS) e grava `onboarding_completed_at` só se ainda nulo.
 * Exemplo: createDbOnboardingCompleter(requestDb.get).complete(userId, storeId)
 */
export function createDbOnboardingCompleter(getDb: () => Promise<DbClient>): OnboardingCompleter {
  return {
    async complete(userId, storeId) {
      const db = await getDb();
      return withUserTx(db, userId, async (tx) => {
        if ((await readStoreSummary(tx, storeId)) === null) return false;
        await markOnboardingCompleted(tx, storeId);
        return true;
      });
    },
  };
}
