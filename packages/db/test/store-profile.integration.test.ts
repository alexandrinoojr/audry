import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { InvalidUuidError } from '../src/errors';
import type { PgDbConnection } from '../src/pg-db-client';
import { type NewStoreInput, readStoreSummary, updateStoreProfile } from '../src/stores-repository';
import { openAdminClient } from './helpers/admin-client';
import { asUser } from './helpers/as-user';
import { deleteTestUsers, seedTwoStores, type TwoStoresSeed } from './helpers/seed-two-stores';

// PATCH /api/v1/stores/:storeId/settings grava por aqui (edição do perfil da loja, decisão do dono
// em 2026-12-12). A RLS (stores_update) e o filtro de membro têm de deixar a loja de B intacta.
let admin: PgDbConnection;
let seed: TwoStoresSeed;

const EDITED_PROFILE: NewStoreInput = {
  name: 'Loja A Renomeada',
  city: 'Outra Cidade',
  menuType: 'acai',
  channels: { ifood: false, whatsapp: true, counter: true },
};

beforeAll(async () => {
  admin = await openAdminClient();
  seed = await seedTwoStores(admin.db);
});

afterAll(async () => {
  await deleteTestUsers(admin.db, [seed.userA, seed.userB]);
  await admin.close();
});

describe('updateStoreProfile como audry_app', () => {
  it('A troca nome, cidade, cardápio e canais da própria loja', async () => {
    const store = await asUser(seed.userA, async (tx) => {
      expect(await updateStoreProfile(tx, seed.storeA, EDITED_PROFILE)).toBe(true);
      return readStoreSummary(tx, seed.storeA);
    });

    expect(store).toMatchObject({ id: seed.storeA, ...EDITED_PROFILE });
  });

  it('A não altera a loja de B: false e a loja de B continua igual', async () => {
    const updated = await asUser(seed.userA, (tx) =>
      updateStoreProfile(tx, seed.storeB, EDITED_PROFILE),
    );
    const storeB = await asUser(seed.userB, (tx) => readStoreSummary(tx, seed.storeB));

    expect(updated).toBe(false);
    expect(storeB).toMatchObject({ name: 'Loja B', menuType: 'burger' });
  });

  it('loja inexistente também volta false', async () => {
    expect(
      await asUser(seed.userA, (tx) => updateStoreProfile(tx, randomUUID(), EDITED_PROFILE)),
    ).toBe(false);
  });

  it('id fora do formato UUID é recusado antes de ir ao banco', async () => {
    await expect(
      asUser(seed.userA, (tx) => updateStoreProfile(tx, 'nao-e-uuid', EDITED_PROFILE)),
    ).rejects.toBeInstanceOf(InvalidUuidError);
  });
});
