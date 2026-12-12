import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type CampaignRecord,
  countCampaigns,
  countOpenCampaigns,
  deleteCampaign,
  endCampaign,
  findCampaign,
  insertCampaign,
  listCampaigns,
  updateCampaign,
} from '../src/campaigns-repository';
import type { DbClient, DbQueryResult } from '../src/db-client';
import type { PgDbConnection } from '../src/pg-db-client';
import { findStoreForMember, markOnboardingCompleted } from '../src/stores-repository';
import { openAdminClient } from './helpers/admin-client';
import { asUser } from './helpers/as-user';
import { deleteTestUsers, seedTwoStores, type TwoStoresSeed } from './helpers/seed-two-stores';

// CONTA-08 / D-04 e T-01-44: promoções por loja, sob RLS como audry_app, com a cadeia
// loja → promoção. Resultado aceito para acesso negado: 0 linhas ou erro do banco (42501).
const PERMISSION_DENIED = '42501';
const FOREIGN_KEY_VIOLATION = '23503';
const CHECK_VIOLATION = '23514';
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

type AccessOutcome = { readonly rowCount: number } | { readonly sqlState: string };

async function attempt(
  userId: string,
  operation: (tx: DbClient) => Promise<DbQueryResult<unknown>>,
): Promise<AccessOutcome> {
  try {
    return { rowCount: (await asUser(userId, operation)).rowCount };
  } catch (error) {
    return { sqlState: String((error as { code?: unknown }).code) };
  }
}

function expectNoAccess(outcome: AccessOutcome): void {
  if ('rowCount' in outcome) expect(outcome.rowCount).toBe(0);
  else expect(outcome.sqlState).toBe(PERMISSION_DENIED);
}

async function sqlStateOf(work: () => Promise<unknown>): Promise<string | null> {
  try {
    await work();
    return null;
  } catch (error) {
    return String((error as { code?: unknown }).code);
  }
}

function coupon(overrides: Partial<CampaignRecord> = {}): CampaignRecord {
  return {
    id: randomUUID(),
    campaignType: 'coupon',
    discountAmountCents: 1000,
    discountRate: null,
    startDate: null,
    endDate: null,
    weekdays: ALL_DAYS,
    ...overrides,
  };
}

// Promoção gravada como `postgres` (sem RLS), que fica até o fim da suíte.
async function seedCampaign(admin: DbClient, storeId: string): Promise<string> {
  const campaignId = randomUUID();
  await admin.query(
    `INSERT INTO public.store_campaigns (id, store_id, campaign_type, discount_rate)
     VALUES ($1, $2, 'menu_percentage', 0.1)`,
    [campaignId, storeId],
  );
  await admin.query(
    `INSERT INTO public.store_campaign_weekdays (store_id, campaign_id, weekday)
     VALUES ($1, $2, 0), ($1, $2, 6)`,
    [storeId, campaignId],
  );
  return campaignId;
}

async function countRows(table: string, storeId: string): Promise<number> {
  const { rows } = await admin.db.query<{ total: number }>(
    `SELECT count(*)::int AS total FROM public.${table} WHERE store_id = $1`,
    [storeId],
  );
  return rows[0]?.total ?? -1;
}

let admin: PgDbConnection;
let seed: TwoStoresSeed;
let campaignA: string;
let campaignB: string;

beforeAll(async () => {
  admin = await openAdminClient();
  seed = await seedTwoStores(admin.db);
  campaignA = await seedCampaign(admin.db, seed.storeA);
  campaignB = await seedCampaign(admin.db, seed.storeB);
});

afterAll(async () => {
  await deleteTestUsers(admin.db, [seed.userA, seed.userB]);
  await admin.close();
});

describe('promoções da loja (CONTA-08, D-04)', () => {
  it('grava e lê de volta com os dias em linhas explícitas, na ordem do cadastro', async () => {
    const created = coupon({ startDate: '2026-12-01', endDate: '2026-12-31' });
    const campaigns = await asUser(seed.userA, async (tx) => {
      await insertCampaign(tx, seed.storeA, created);
      return listCampaigns(tx, seed.storeA);
    });

    expect(campaigns).toEqual([
      {
        id: campaignA,
        campaignType: 'menu_percentage',
        discountAmountCents: null,
        discountRate: '0.1000',
        startDate: null,
        endDate: null,
        weekdays: [0, 6],
      },
      { ...created, weekdays: [...ALL_DAYS] },
    ]);
  });

  it('editar troca campos e dias; encerrar grava o fim; contagens de abertas e total', async () => {
    const result = await asUser(seed.userA, async (tx) => {
      const created = coupon();
      await insertCampaign(tx, seed.storeA, created);
      await updateCampaign(tx, seed.storeA, created.id, {
        ...created,
        campaignType: 'free_delivery',
        discountAmountCents: null,
        weekdays: [1, 2],
      });
      await endCampaign(tx, seed.storeA, campaignA, '2026-12-10');
      return {
        updated: await findCampaign(tx, seed.storeA, created.id),
        open: await countOpenCampaigns(tx, seed.storeA, '2026-12-11'),
        total: await countCampaigns(tx, seed.storeA),
      };
    });

    expect(result.updated?.campaignType).toBe('free_delivery');
    expect(result.updated?.discountAmountCents).toBeNull();
    expect(result.updated?.weekdays).toEqual([1, 2]);
    expect(result).toMatchObject({ open: 1, total: 2 });
  });

  it('remover apaga a promoção e os dias (cascade)', async () => {
    const removed = await asUser(seed.userA, async (tx) => {
      const ok = await deleteCampaign(tx, seed.storeA, campaignA);
      const { rows } = await tx.query<{ total: number }>(
        'SELECT count(*)::int AS total FROM public.store_campaign_weekdays WHERE campaign_id = $1',
        [campaignA],
      );
      return { ok, weekdays: rows[0]?.total };
    });

    expect(removed).toEqual({ ok: true, weekdays: 0 });
  });

  it('o banco recusa valor duplo, taxa fora de 0 a 1 e fim antes do início (CHECK)', async () => {
    const invalid = [
      coupon({ discountRate: '0.1000' }),
      coupon({ discountAmountCents: null, discountRate: '1.5' }),
      coupon({ startDate: '2026-12-10', endDate: '2026-12-01' }),
    ];
    for (const campaign of invalid) {
      const state = await sqlStateOf(() =>
        asUser(seed.userA, (tx) => insertCampaign(tx, seed.storeA, campaign)),
      );
      expect(state).toBe(CHECK_VIOLATION);
    }
  });

  it('markOnboardingCompleted grava a conclusão uma vez só', async () => {
    const dates = await asUser(seed.userA, async (tx) => {
      await markOnboardingCompleted(tx, seed.storeA);
      const first = (await findStoreForMember(tx, seed.storeA))?.onboardingCompletedAt;
      await markOnboardingCompleted(tx, seed.storeA);
      const second = (await findStoreForMember(tx, seed.storeA))?.onboardingCompletedAt;
      return { first, second };
    });

    expect(dates.first).toBeInstanceOf(Date);
    expect(dates.second).toEqual(dates.first);
  });
});

describe('isolamento das promoções como audry_app (CONTA-12, T-01-44)', () => {
  it('A não lê promoções nem dias da loja B, nem pelo repositório', async () => {
    for (const table of ['store_campaigns', 'store_campaign_weekdays']) {
      expectNoAccess(
        await attempt(seed.userA, (tx) =>
          tx.query(`SELECT id FROM public.${table} WHERE store_id = $1`, [seed.storeB]),
        ),
      );
    }
    expect(await asUser(seed.userA, (tx) => listCampaigns(tx, seed.storeB))).toEqual([]);
    expect(await asUser(seed.userA, (tx) => findCampaign(tx, seed.storeB, campaignB))).toBeNull();
  });

  it('A não altera nem apaga promoções e dias da loja B', async () => {
    for (const table of ['store_campaigns', 'store_campaign_weekdays']) {
      expectNoAccess(
        await attempt(seed.userA, (tx) =>
          tx.query(`UPDATE public.${table} SET updated_at = now() WHERE store_id = $1`, [
            seed.storeB,
          ]),
        ),
      );
      expectNoAccess(
        await attempt(seed.userA, (tx) =>
          tx.query(`DELETE FROM public.${table} WHERE store_id = $1`, [seed.storeB]),
        ),
      );
    }
    expect(await countRows('store_campaigns', seed.storeB)).toBe(1);
    expect(await countRows('store_campaign_weekdays', seed.storeB)).toBe(2);
  });

  it('pelo repositório, a cadeia loja → promoção não alcança a promoção de B', async () => {
    const outcome = await asUser(seed.userA, async (tx) => ({
      ended: await endCampaign(tx, seed.storeA, campaignB, '2026-12-11'),
      updated: await updateCampaign(tx, seed.storeA, campaignB, coupon()),
      deleted: await deleteCampaign(tx, seed.storeA, campaignB),
    }));

    expect(outcome).toEqual({ ended: false, updated: false, deleted: false });
    expect(await countRows('store_campaigns', seed.storeB)).toBe(1);
  });

  it('A não grava promoção na loja B', async () => {
    const state = await sqlStateOf(() =>
      asUser(seed.userA, (tx) => insertCampaign(tx, seed.storeB, coupon())),
    );

    expect(state).toBe(PERMISSION_DENIED);
  });

  it('dia com store_id de A apontando para a promoção de B falha pela FK composta', async () => {
    const state = await sqlStateOf(() =>
      asUser(seed.userA, (tx) =>
        tx.query(
          `INSERT INTO public.store_campaign_weekdays (store_id, campaign_id, weekday)
           VALUES ($1, $2, 3)`,
          [seed.storeA, campaignB],
        ),
      ),
    );

    expect(state).toBe(FOREIGN_KEY_VIOLATION);
  });

  it('A não move a própria promoção para a loja B (WITH CHECK)', async () => {
    const outcome = await attempt(seed.userA, async (tx) => {
      const own = coupon();
      await insertCampaign(tx, seed.storeA, own);
      await tx.query('DELETE FROM public.store_campaign_weekdays WHERE campaign_id = $1', [own.id]);
      return tx.query('UPDATE public.store_campaigns SET store_id = $1 WHERE id = $2', [
        seed.storeB,
        own.id,
      ]);
    });

    expect(outcome).toEqual({ sqlState: PERMISSION_DENIED });
  });

  it('A não conclui o cadastro da loja B', async () => {
    await asUser(seed.userA, (tx) => markOnboardingCompleted(tx, seed.storeB));
    const { rows } = await admin.db.query<{ completed: Date | null }>(
      'SELECT onboarding_completed_at AS completed FROM public.stores WHERE id = $1',
      [seed.storeB],
    );

    expect(rows[0]?.completed).toBeNull();
  });
});
