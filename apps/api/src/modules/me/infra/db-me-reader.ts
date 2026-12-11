import type { DbClient } from '@audry/db/db-client';
import { findOwnedStoreId, findStoreForMember } from '@audry/db/stores-repository';
import { withUserTx } from '@audry/db/with-user-tx';
import type { MeReader, MeSnapshot } from '../application/me-reader';

/**
 * MeReader pelo Postgres: numa transação com a identidade do usuário (RLS), acha a loja de que
 * ele é dono e lê o resumo só se ele for membro (filtro explícito + RLS).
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
  if (storeId === null) return { store: null };
  const store = await findStoreForMember(tx, storeId);
  return { store: store === null ? null : { id: store.id, name: store.name } };
}
