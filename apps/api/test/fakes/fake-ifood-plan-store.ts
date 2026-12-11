import type { IfoodPlanPeriod } from '@audry/auditoria/effective-ifood-plan';
import type {
  IfoodPlanStore,
  IfoodPlanTx,
} from '../../src/modules/stores/application/ifood-plan-store';

type FakePlanStore = {
  readonly ownerId: string;
  readonly createdDate: string;
  readonly plans: IfoodPlanPeriod[];
};

/**
 * IfoodPlanStore falso em memória: cada loja tem um dono e uma data de cadastro; só o dono a
 * enxerga (como a RLS). O upsert segue o ON CONFLICT (store_id, valid_from_date) do banco.
 * Exemplo: store.addStore(OWNER_IDENTITY.userId, storeId, '2026-12-01'); store.plansOf(storeId)
 */
export class FakeIfoodPlanStore implements IfoodPlanStore {
  private readonly stores = new Map<string, FakePlanStore>();

  addStore(ownerId: string, storeId: string, createdDate: string): void {
    this.stores.set(storeId, { ownerId, createdDate, plans: [] });
  }

  /** Histórico gravado, ordenado por data (para o teste conferir). */
  plansOf(storeId: string): IfoodPlanPeriod[] {
    const plans = this.stores.get(storeId)?.plans ?? [];
    return [...plans].sort((a, b) => a.validFromDate.localeCompare(b.validFromDate));
  }

  async inStoreTx<Result>(
    userId: string,
    storeId: string,
    work: (tx: IfoodPlanTx) => Promise<Result>,
  ): Promise<Result> {
    const entry = this.stores.get(storeId);
    return work(entry?.ownerId === userId ? this.bind(storeId, entry) : HIDDEN_STORE_TX);
  }

  private bind(storeId: string, entry: FakePlanStore): IfoodPlanTx {
    return {
      readStoreCreatedDate: async () => entry.createdDate,
      listPlans: async () => this.plansOf(storeId),
      upsertPlan: async (plan) => upsertByDate(entry.plans, plan),
    };
  }
}

function upsertByDate(plans: IfoodPlanPeriod[], plan: IfoodPlanPeriod): void {
  const index = plans.findIndex((existing) => existing.validFromDate === plan.validFromDate);
  if (index === -1) plans.push({ ...plan });
  else plans[index] = { ...plan };
}

// Loja alheia ou inexistente: a RLS esconde a loja e recusa a escrita.
const HIDDEN_STORE_TX: IfoodPlanTx = {
  readStoreCreatedDate: async () => null,
  listPlans: async () => [],
  upsertPlan: async (plan) => {
    throw new Error(`RLS: write to a store not visible to this user; got ${JSON.stringify(plan)}`);
  },
};
