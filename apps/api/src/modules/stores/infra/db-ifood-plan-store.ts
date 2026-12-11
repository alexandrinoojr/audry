import type { DbClient } from '@audry/db/db-client';
import { listIfoodPlans, upsertIfoodPlan } from '@audry/db/ifood-plans-repository';
import { readStoreSummary } from '@audry/db/stores-repository';
import { withUserTx } from '@audry/db/with-user-tx';
import type { IfoodPlanStore, IfoodPlanTx } from '../application/ifood-plan-store';

/**
 * IfoodPlanStore pelo Postgres: cada `inStoreTx` é uma `withUserTx` (RLS por
 * `private.is_store_member`), e as operações ficam presas ao `storeId` da rota.
 * Exemplo: createDbIfoodPlanStore(requestDb.get).inStoreTx(userId, storeId, work)
 */
export function createDbIfoodPlanStore(getDb: () => Promise<DbClient>): IfoodPlanStore {
  return {
    async inStoreTx(userId, storeId, work) {
      const db = await getDb();
      return withUserTx(db, userId, (tx) => work(bindStoreTx(tx, storeId)));
    },
  };
}

function bindStoreTx(tx: DbClient, storeId: string): IfoodPlanTx {
  return {
    async readStoreCreatedDate() {
      const store = await readStoreSummary(tx, storeId);
      return store?.createdDate ?? null;
    },
    listPlans: () => listIfoodPlans(tx, storeId),
    upsertPlan: (plan) => upsertIfoodPlan(tx, { storeId, ...plan }),
  };
}
