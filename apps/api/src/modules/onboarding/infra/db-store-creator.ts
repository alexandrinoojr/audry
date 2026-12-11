import type { DbClient } from '@audry/db/db-client';
import { StoreAlreadyExistsError } from '@audry/db/errors';
import { createStoreWithOwner } from '@audry/db/onboarding-repository';
import { ConflictError } from '../../../shared/errors';
import type { StoreCreator } from '../application/store-creator';

/**
 * StoreCreator pelo Postgres: `createStoreWithOwner` (perfil + loja + vínculo, em `withUserTx`,
 * sem trigger). `StoreAlreadyExistsError` vira 409 STORE_ALREADY_EXISTS.
 * Exemplo: createDbStoreCreator(requestDb.get).create(userId, profile, input)
 */
export function createDbStoreCreator(getDb: () => Promise<DbClient>): StoreCreator {
  return {
    async create(userId, profile, input) {
      const db = await getDb();
      const store = await createStoreWithOwner(db, { userId, ...profile, store: input }).catch(
        rethrowAsConflict,
      );
      return { id: store.id, name: store.name };
    },
  };
}

function rethrowAsConflict(error: unknown): never {
  if (!(error instanceof StoreAlreadyExistsError)) throw error;
  throw new ConflictError('STORE_ALREADY_EXISTS', error.message);
}
