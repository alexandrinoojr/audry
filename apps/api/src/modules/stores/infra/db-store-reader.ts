import type { StoreSummary } from '@audry/contracts/store';
import type { DbClient } from '@audry/db/db-client';
import { readStoreSummary, type StoreRecord } from '@audry/db/stores-repository';
import { withUserTx } from '@audry/db/with-user-tx';
import type { StoreReader } from '../application/store-reader';

/**
 * StoreReader pelo Postgres: `readStoreSummary` dentro de `withUserTx` (filtro de membro + RLS).
 * Exemplo: createDbStoreReader(requestDb.get).readSummary(userId, storeId)
 */
export function createDbStoreReader(getDb: () => Promise<DbClient>): StoreReader {
  return {
    async readSummary(userId, storeId) {
      const db = await getDb();
      const store = await withUserTx(db, userId, (tx) => readStoreSummary(tx, storeId));
      return store === null ? null : toStoreSummary(store);
    },
  };
}

function toStoreSummary(store: StoreRecord): StoreSummary {
  return {
    id: store.id,
    name: store.name,
    city: store.city,
    menuType: store.menuType,
    channels: { ...store.channels },
    onboardingCompletedAt: store.onboardingCompletedAt?.toISOString() ?? null,
  };
}
