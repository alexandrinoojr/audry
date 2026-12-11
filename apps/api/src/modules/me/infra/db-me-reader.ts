import type { DbClient } from '@audry/db/db-client';
import { listIfoodPlans } from '@audry/db/ifood-plans-repository';
import { findOwnedStoreId, findStoreForMember } from '@audry/db/stores-repository';
import { withUserTx } from '@audry/db/with-user-tx';
import type { MeReader, MeSnapshot } from '../application/me-reader';
import { nextOnboardingStep } from '../application/next-onboarding-step';

/**
 * MeReader pelo Postgres: numa transação com a identidade do usuário (RLS), acha a loja de que
 * ele é dono, lê o resumo só se ele for membro (filtro explícito + RLS) e calcula o próximo passo
 * do cadastro a partir de `onboarding_completed_at` e de haver plano gravado.
 * Exemplo: createDbMeReader(requestDb.get).readMe(userId)
 */
export function createDbMeReader(getDb: () => Promise<DbClient>): MeReader {
  return {
    async readMe(userId) {
      return withUserTx(await getDb(), userId, (tx) => readSnapshot(tx, userId));
    },
  };
}

async function readSnapshot(tx: DbClient, userId: string): Promise<MeSnapshot> {
  const storeId = await findOwnedStoreId(tx, userId);
  const store = storeId === null ? null : await findStoreForMember(tx, storeId);
  if (store === null) return { store: null, nextStep: nextOnboardingStep(NO_STORE) };
  const onboardingCompleted = store.onboardingCompletedAt !== null;
  const hasPlan = (await listIfoodPlans(tx, store.id)).length > 0;
  return {
    store: { id: store.id, name: store.name },
    nextStep: nextOnboardingStep({ hasStore: true, hasPlan, onboardingCompleted }),
  };
}

const NO_STORE = { hasStore: false, hasPlan: false, onboardingCompleted: false } as const;
