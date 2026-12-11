import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { StoreAlreadyExistsError } from '../src/errors';
import { type CreateStoreWithOwnerInput, createStoreWithOwner } from '../src/onboarding-repository';
import type { PgDbConnection } from '../src/pg-db-client';
import type { MenuType } from '../src/stores-repository';
import { openAdminClient, openAppClient } from './helpers/admin-client';
import { asUser } from './helpers/as-user';
import { createTestUser, deleteTestUsers } from './helpers/seed-two-stores';

// D-05, CONTA-06, T-01-11: onboarding atômico, serializado e de uma loja por conta.
const CHECK_VIOLATION = '23514';
const PERMISSION_DENIED = '42501';

let admin: PgDbConnection;
const createdUsers: string[] = [];

beforeAll(async () => {
  admin = await openAdminClient();
});

afterAll(async () => {
  await deleteTestUsers(admin.db, createdUsers);
  await admin.close();
});

async function newUser(): Promise<string> {
  const userId = await createTestUser(admin.db);
  createdUsers.push(userId);
  return userId;
}

function onboardingInput(userId: string, menuType: MenuType = 'burger'): CreateStoreWithOwnerInput {
  return {
    userId,
    email: `${userId}@audry.test`,
    fullName: 'Dono Teste',
    store: {
      name: 'Lanchonete Teste',
      city: 'Cidade Teste',
      menuType,
      channels: { ifood: true, whatsapp: true, counter: false },
    },
  };
}

/** Roda o onboarding numa conexão própria como audry_app (o caso de uso faz o próprio COMMIT). */
async function onboardAsApp(input: CreateStoreWithOwnerInput): Promise<string> {
  const app = await openAppClient();
  try {
    return (await createStoreWithOwner(app.db, input)).id;
  } finally {
    await app.close();
  }
}

async function countRowsOf(
  userId: string,
): Promise<{ profiles: number; stores: number; owners: number }> {
  const { rows } = await admin.db.query<{ profiles: number; stores: number; owners: number }>(
    `SELECT
       (SELECT count(*)::int FROM public.profiles WHERE id = $1) AS profiles,
       (SELECT count(*)::int FROM public.stores AS s
          JOIN public.store_members AS sm ON sm.store_id = s.id WHERE sm.profile_id = $1) AS stores,
       (SELECT count(*)::int FROM public.store_members WHERE profile_id = $1 AND role = 'owner') AS owners`,
    [userId],
  );
  return rows[0] ?? { profiles: -1, stores: -1, owners: -1 };
}

describe('createStoreWithOwner como audry_app', () => {
  it('cria 1 perfil, 1 loja e 1 vínculo de dono e devolve a loja', async () => {
    const userId = await newUser();

    const storeId = await onboardAsApp(onboardingInput(userId));

    expect(storeId).toMatch(/^[0-9a-f-]{36}$/);
    expect(await countRowsOf(userId)).toEqual({ profiles: 1, stores: 1, owners: 1 });
  });

  it('com menu_type fora da lista, nada fica gravado (nem o perfil)', async () => {
    const userId = await newUser();
    const invalidMenuType: string = 'sushi';

    await expect(
      onboardAsApp(onboardingInput(userId, invalidMenuType as MenuType)),
    ).rejects.toMatchObject({ code: CHECK_VIOLATION });
    expect(await countRowsOf(userId)).toEqual({ profiles: 0, stores: 0, owners: 0 });
  });

  it('segunda loja para a mesma conta: StoreAlreadyExistsError e continua 1 loja', async () => {
    const userId = await newUser();
    await onboardAsApp(onboardingInput(userId));

    await expect(onboardAsApp(onboardingInput(userId))).rejects.toBeInstanceOf(
      StoreAlreadyExistsError,
    );
    expect(await countRowsOf(userId)).toEqual({ profiles: 1, stores: 1, owners: 1 });
  });

  it('duas chamadas simultâneas da mesma conta resultam em exatamente 1 loja', async () => {
    const userId = await newUser();

    const outcomes = await Promise.allSettled([
      onboardAsApp(onboardingInput(userId)),
      onboardAsApp(onboardingInput(userId)),
    ]);

    const rejected = outcomes.filter((outcome) => outcome.status === 'rejected');
    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(StoreAlreadyExistsError);
    expect(await countRowsOf(userId)).toEqual({ profiles: 1, stores: 1, owners: 1 });
  });

  it('trocar o store_id do próprio vínculo para a loja de outro dono não altera nenhuma linha', async () => {
    const userA = await newUser();
    const userB = await newUser();
    await onboardAsApp(onboardingInput(userA));
    const storeB = await onboardAsApp(onboardingInput(userB));

    const outcome = await asUser(userA, (tx) =>
      tx.query('UPDATE public.store_members SET store_id = $1 WHERE profile_id = $2', [
        storeB,
        userA,
      ]),
    ).then(
      (result) => ({ rowCount: result.rowCount }),
      (error: { code?: string }) => ({ sqlState: error.code }),
    );

    expect([{ rowCount: 0 }, { sqlState: PERMISSION_DENIED }]).toContainEqual(outcome);
  });
});
