import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DbClient, DbQueryResult } from '../src/db-client';
import type { PgDbConnection } from '../src/pg-db-client';
import { findStoreForMember } from '../src/stores-repository';
import { openAdminClient } from './helpers/admin-client';
import { asUser } from './helpers/as-user';
import { deleteTestUsers, seedTwoStores, type TwoStoresSeed } from './helpers/seed-two-stores';

// CONTA-12 / T-01-07 e T-01-08: rodando como audry_app com as claims do usuário A, nada da loja B
// pode ser lido, alterado, apagado ou "adotado". Resultado aceito: 0 linhas ou erro do banco.
const PERMISSION_DENIED = '42501';
const UNIQUE_VIOLATION = '23505';

type AccessOutcome = { readonly rowCount: number } | { readonly sqlState: string };

async function attempt(
  userId: string,
  operation: (tx: DbClient) => Promise<DbQueryResult<unknown>>,
): Promise<AccessOutcome> {
  try {
    const result = await asUser(userId, operation);
    return { rowCount: result.rowCount };
  } catch (error) {
    return { sqlState: String((error as { code?: unknown }).code) };
  }
}

function expectNoAccess(outcome: AccessOutcome): void {
  if ('rowCount' in outcome) {
    expect(outcome.rowCount).toBe(0);
    return;
  }
  expect(outcome.sqlState).toBe(PERMISSION_DENIED);
}

let admin: PgDbConnection;
let seed: TwoStoresSeed;

beforeAll(async () => {
  admin = await openAdminClient();
  seed = await seedTwoStores(admin.db);
});

afterAll(async () => {
  await deleteTestUsers(admin.db, [seed.userA, seed.userB]);
  await admin.close();
});

describe('isolamento entre lojas como audry_app (CONTA-12)', () => {
  it('A lê a própria loja (prova que auth.uid() funciona para audry_app, suposição A5)', async () => {
    const store = await asUser(seed.userA, (tx) => findStoreForMember(tx, seed.storeA));

    expect(store?.id).toBe(seed.storeA);
    expect(store?.name).toBe('Loja A');
  });

  it('B lê a própria loja (o 0 linhas de A abaixo não é banco vazio)', async () => {
    const store = await asUser(seed.userB, (tx) => findStoreForMember(tx, seed.storeB));

    expect(store?.id).toBe(seed.storeB);
  });

  it('A não lê a loja B, nem pelo repositório', async () => {
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query('SELECT id FROM public.stores WHERE id = $1', [seed.storeB]),
      ),
    );
    expect(await asUser(seed.userA, (tx) => findStoreForMember(tx, seed.storeB))).toBeNull();
  });

  it('A não altera a loja B', async () => {
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query("UPDATE public.stores SET name = 'invadida' WHERE id = $1", [seed.storeB]),
      ),
    );
  });

  it('A não apaga a loja B', async () => {
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query('DELETE FROM public.stores WHERE id = $1', [seed.storeB]),
      ),
    );
  });

  it('A não lê os vínculos da loja B', async () => {
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query('SELECT id FROM public.store_members WHERE store_id = $1', [seed.storeB]),
      ),
    );
  });

  it('A não lê, não altera e não apaga o perfil do dono da loja B', async () => {
    const byUser = [seed.userB];
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query('SELECT id FROM public.profiles WHERE id = $1', byUser),
      ),
    );
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query("UPDATE public.profiles SET full_name = 'x' WHERE id = $1", byUser),
      ),
    );
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query('DELETE FROM public.profiles WHERE id = $1', byUser),
      ),
    );
  });

  it('A não apaga vínculos da loja B', async () => {
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query('DELETE FROM public.store_members WHERE store_id = $1', [seed.storeB]),
      ),
    );
  });

  it('A não se vincula à loja B como dono (índice de dono único) nem como membro (política)', async () => {
    const asOwner = await attempt(seed.userA, (tx) =>
      tx.query(
        "INSERT INTO public.store_members (store_id, profile_id, role) VALUES ($1, $2, 'owner')",
        [seed.storeB, seed.userA],
      ),
    );
    const asMember = await attempt(seed.userA, (tx) =>
      tx.query(
        "INSERT INTO public.store_members (store_id, profile_id, role) VALUES ($1, $2, 'member')",
        [seed.storeB, seed.userA],
      ),
    );

    expect(asOwner).toEqual({ sqlState: UNIQUE_VIOLATION });
    expect(asMember).toEqual({ sqlState: PERMISSION_DENIED });
  });

  it('A não cria vínculo em nome de B', async () => {
    const outcome = await attempt(seed.userA, (tx) =>
      tx.query(
        "INSERT INTO public.store_members (store_id, profile_id, role) VALUES ($1, $2, 'owner')",
        [seed.storeA, seed.userB],
      ),
    );

    expect(outcome).toEqual({ sqlState: PERMISSION_DENIED });
  });
});
