import { randomUUID } from 'node:crypto';
import type { DbClient } from '../../src/db-client';

// instance_id padrão do GoTrue local; o resto das colunas de auth.users tem DEFAULT ou aceita NULL.
const DEFAULT_INSTANCE_ID = '00000000-0000-0000-0000-000000000000';

/** Dois donos, cada um com a sua loja: o cenário mínimo para provar o isolamento A→B. */
export type TwoStoresSeed = {
  readonly userA: string;
  readonly userB: string;
  readonly storeA: string;
  readonly storeB: string;
};

/**
 * Cria um usuário em auth.users (como `postgres`) com e-mail fictício e único do domínio .test.
 * Exemplo: const userId = await createTestUser(admin.db);
 */
export async function createTestUser(admin: DbClient): Promise<string> {
  const userId = randomUUID();
  await admin.query(
    `INSERT INTO auth.users (id, instance_id, aud, role, email, created_at, updated_at)
     VALUES ($1, $2, 'authenticated', 'authenticated', $3, now(), now())`,
    [userId, DEFAULT_INSTANCE_ID, `${userId}@audry.test`],
  );
  return userId;
}

/**
 * Apaga as lojas dos usuários e os próprios usuários (perfis e vínculos caem em cascata).
 * Exemplo: afterAll(() => deleteTestUsers(admin.db, [seed.userA, seed.userB]));
 */
export async function deleteTestUsers(admin: DbClient, userIds: readonly string[]): Promise<void> {
  await admin.query(
    `DELETE FROM public.stores
     WHERE id IN (SELECT store_id FROM public.store_members WHERE profile_id = ANY($1::uuid[]))`,
    [userIds],
  );
  await admin.query('DELETE FROM auth.users WHERE id = ANY($1::uuid[])', [userIds]);
}

/**
 * Cria (como `postgres`, sem RLS) os usuários A e B, perfis, lojas A e B e vínculos de dono.
 * Exemplo: const seed = await seedTwoStores(admin.db);
 */
export async function seedTwoStores(admin: DbClient): Promise<TwoStoresSeed> {
  const userA = await createTestUser(admin);
  const userB = await createTestUser(admin);
  const storeA = await seedOwnedStore(admin, userA, 'Loja A');
  const storeB = await seedOwnedStore(admin, userB, 'Loja B');
  return { userA, userB, storeA, storeB };
}

async function seedOwnedStore(admin: DbClient, userId: string, storeName: string): Promise<string> {
  const storeId = randomUUID();
  await admin.query('INSERT INTO public.profiles (id, email) VALUES ($1, $2)', [
    userId,
    `${userId}@audry.test`,
  ]);
  await admin.query(
    `INSERT INTO public.stores (id, name, city, menu_type, has_ifood_channel)
     VALUES ($1, $2, 'Cidade Teste', 'burger', true)`,
    [storeId, storeName],
  );
  await admin.query(
    "INSERT INTO public.store_members (store_id, profile_id, role) VALUES ($1, $2, 'owner')",
    [storeId, userId],
  );
  return storeId;
}
