import type { DbClient } from './db-client';
import { StoreAlreadyExistsError } from './errors';
import { lockProfile, upsertProfile } from './profiles-repository';
import {
  findOwnedStoreId,
  findStoreForMember,
  insertOwnerMembership,
  insertStore,
  type NewStoreInput,
  type StoreRecord,
} from './stores-repository';
import { withUserTx } from './with-user-tx';

/** Entrada do onboarding: identidade do JWT verificado + dados da loja do formulário. */
export type CreateStoreWithOwnerInput = {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string | null;
  readonly store: NewStoreInput;
};

/**
 * Cria perfil, loja e vínculo de dono numa transação só, sem trigger (skill database §0).
 * Se um passo falha, nada fica gravado. Uma segunda loja para a mesma conta lança
 * StoreAlreadyExistsError, também com chamadas simultâneas (lockProfile serializa).
 * Exemplo: const store = await createStoreWithOwner(db, { userId, email, fullName: null, store });
 */
export async function createStoreWithOwner(
  db: DbClient,
  input: CreateStoreWithOwnerInput,
): Promise<StoreRecord> {
  return withUserTx(db, input.userId, async (tx) => {
    await upsertProfile(tx, { userId: input.userId, email: input.email, fullName: input.fullName });
    await lockProfile(tx, input.userId);
    await rejectSecondStore(tx, input.userId);
    const storeId = crypto.randomUUID();
    await insertStore(tx, storeId, input.store);
    await insertOwnerMembership(tx, storeId, input.userId);
    return readCreatedStore(tx, storeId);
  });
}

async function rejectSecondStore(tx: DbClient, userId: string): Promise<void> {
  const existingStoreId = await findOwnedStoreId(tx, userId);
  if (existingStoreId !== null) throw new StoreAlreadyExistsError(existingStoreId);
}

async function readCreatedStore(tx: DbClient, storeId: string): Promise<StoreRecord> {
  const store = await findStoreForMember(tx, storeId);
  if (store === null) {
    throw new Error(
      `store ${storeId} not visible to its owner right after onboarding; expected 1 row`,
    );
  }
  return store;
}
