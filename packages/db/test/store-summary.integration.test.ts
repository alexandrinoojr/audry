import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PgDbConnection } from '../src/pg-db-client';
import { readStoreSummary } from '../src/stores-repository';
import { openAdminClient } from './helpers/admin-client';
import { asUser } from './helpers/as-user';
import { deleteTestUsers, seedTwoStores, type TwoStoresSeed } from './helpers/seed-two-stores';

// T-01-37: GET /api/v1/stores/:storeId lê por aqui. Loja de outro dono e loja inexistente têm de
// voltar iguais (null), para a API responder o mesmo 404 nos dois casos.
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

describe('readStoreSummary como audry_app (CONTA-12)', () => {
  it('A lê o resumo da própria loja', async () => {
    const store = await asUser(seed.userA, (tx) => readStoreSummary(tx, seed.storeA));

    expect(store).toMatchObject({
      id: seed.storeA,
      name: 'Loja A',
      city: 'Cidade Teste',
      menuType: 'burger',
      channels: { ifood: true, whatsapp: false, counter: false },
      onboardingCompletedAt: null,
    });
  });

  it('A lendo a loja de B recebe null', async () => {
    expect(await asUser(seed.userA, (tx) => readStoreSummary(tx, seed.storeB))).toBeNull();
  });

  it('loja inexistente também volta null', async () => {
    expect(await asUser(seed.userA, (tx) => readStoreSummary(tx, randomUUID()))).toBeNull();
  });
});
