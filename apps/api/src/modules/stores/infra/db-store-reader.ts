import { selectEffectiveIfoodPlan } from '@audry/auditoria/effective-ifood-plan';
import type { IfoodPlanView } from '@audry/contracts/ifood-plan';
import type { StoreSummary } from '@audry/contracts/store';
import { countCampaigns } from '@audry/db/campaigns-repository';
import type { DbClient } from '@audry/db/db-client';
import { type IfoodPlanRecord, listIfoodPlans } from '@audry/db/ifood-plans-repository';
import { readStoreSummary, type StoreRecord } from '@audry/db/stores-repository';
import { withUserTx } from '@audry/db/with-user-tx';
import type { Clock } from '../../../shared/clock';
import { todayInSaoPaulo } from '../../../shared/time/sao-paulo-date';
import type { StoreReader } from '../application/store-reader';

/**
 * StoreReader pelo Postgres: `readStoreSummary`, o histórico do plano e o total de promoções
 * dentro de `withUserTx` (filtro de membro + RLS). O plano vigente é o de hoje em São Paulo, escolhido por
 * `selectEffectiveIfoodPlan` (packages/auditoria), nunca por view com regra.
 * Exemplo: createDbStoreReader(requestDb.get, systemClock).readSummary(userId, storeId)
 */
export function createDbStoreReader(getDb: () => Promise<DbClient>, clock: Clock): StoreReader {
  return {
    async readSummary(userId, storeId) {
      const db = await getDb();
      return withUserTx(db, userId, (tx) => readSummaryInTx(tx, storeId, todayInSaoPaulo(clock)));
    },
  };
}

async function readSummaryInTx(
  tx: DbClient,
  storeId: string,
  today: string,
): Promise<StoreSummary | null> {
  const store = await readStoreSummary(tx, storeId);
  if (store === null) return null;
  const plans = await listIfoodPlans(tx, storeId);
  const campaignCount = await countCampaigns(tx, storeId);
  return toStoreSummary(store, effectivePlan(plans, today), campaignCount);
}

function effectivePlan(plans: readonly IfoodPlanRecord[], today: string): IfoodPlanView | null {
  const effective = selectEffectiveIfoodPlan(plans, today);
  return effective === null ? null : { ...effective };
}

function toStoreSummary(
  store: StoreRecord,
  ifoodPlan: IfoodPlanView | null,
  campaignCount: number,
): StoreSummary {
  return {
    id: store.id,
    name: store.name,
    city: store.city,
    menuType: store.menuType,
    channels: { ...store.channels },
    onboardingCompletedAt: store.onboardingCompletedAt?.toISOString() ?? null,
    ifoodPlan,
    campaignCount,
  };
}
