import type { DbClient } from '@audry/db/db-client';
import { updateStoreProfile } from '@audry/db/stores-repository';
import { withUserTx } from '@audry/db/with-user-tx';
import type { StoreProfileUpdater } from '../application/update-store-profile';

/**
 * StoreProfileUpdater pelo Postgres: `updateStoreProfile` dentro de `withUserTx` (filtro de
 * membro + política stores_update). Loja alheia ou inexistente afeta 0 linhas e devolve false.
 * Exemplo: createDbStoreProfileUpdater(requestDb.get).update(userId, storeId, input)
 */
export function createDbStoreProfileUpdater(getDb: () => Promise<DbClient>): StoreProfileUpdater {
  return {
    async update(userId, storeId, input) {
      const db = await getDb();
      return withUserTx(db, userId, (tx) => updateStoreProfile(tx, storeId, input));
    },
  };
}
