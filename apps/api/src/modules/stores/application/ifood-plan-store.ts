import type { IfoodPlanPeriod } from '@audry/auditoria/effective-ifood-plan';

/**
 * Operações do plano do iFood dentro de UMA transação com a identidade do usuário (RLS), já presas
 * a uma loja. Tudo que o caso de uso lê e grava passa por aqui.
 */
export interface IfoodPlanTx {
  /** Data do cadastro da loja (`AAAA-MM-DD`, São Paulo), ou null se a loja não é visível (404). */
  readStoreCreatedDate(): Promise<string | null>;
  /** Histórico do plano da loja, da data mais antiga para a mais nova. */
  listPlans(): Promise<IfoodPlanPeriod[]>;
  /** Grava a linha; a mesma data atualiza a linha do dia, outra data vira linha nova (D-09). */
  upsertPlan(plan: IfoodPlanPeriod): Promise<void>;
}

/**
 * Abre a transação do plano de uma loja. Implementação real: `createDbIfoodPlanStore`
 * (withUserTx + RLS); testes: `FakeIfoodPlanStore`.
 * Exemplo: await store.inStoreTx(userId, storeId, async (tx) => tx.listPlans());
 */
export interface IfoodPlanStore {
  inStoreTx<Result>(
    userId: string,
    storeId: string,
    work: (tx: IfoodPlanTx) => Promise<Result>,
  ): Promise<Result>;
}
