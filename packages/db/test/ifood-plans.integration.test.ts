import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DbClient, DbQueryResult } from '../src/db-client';
import { listIfoodPlans, upsertIfoodPlan } from '../src/ifood-plans-repository';
import type { PgDbConnection } from '../src/pg-db-client';
import { readStoreSummary } from '../src/stores-repository';
import { openAdminClient } from './helpers/admin-client';
import { asUser } from './helpers/as-user';
import { deleteTestUsers, seedTwoStores, type TwoStoresSeed } from './helpers/seed-two-stores';

// CONTA-07 / D-09 e T-01-41, T-01-43: histórico do plano por loja, sob RLS como audry_app.
// Resultado aceito para acesso negado: 0 linhas ou erro do banco (42501).
const PERMISSION_DENIED = '42501';
const CHECK_VIOLATION = '23514';
const SEEDED_DATE = '2026-01-10';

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

// Linha gravada como `postgres` (sem RLS), que fica até o fim da suíte.
async function seedPlanRow(admin: DbClient, storeId: string): Promise<void> {
  await admin.query(
    `INSERT INTO public.store_ifood_plans (store_id, plan_type, commission_rate, valid_from_date)
     VALUES ($1, 'basic', 0.12, $2)`,
    [storeId, SEEDED_DATE],
  );
}

async function countPlanRows(storeId: string): Promise<number> {
  const { rows } = await admin.db.query<{ total: number }>(
    'SELECT count(*)::int AS total FROM public.store_ifood_plans WHERE store_id = $1',
    [storeId],
  );
  return rows[0]?.total ?? -1;
}

let admin: PgDbConnection;
let seed: TwoStoresSeed;

beforeAll(async () => {
  admin = await openAdminClient();
  seed = await seedTwoStores(admin.db);
  await seedPlanRow(admin.db, seed.storeA);
  await seedPlanRow(admin.db, seed.storeB);
});

afterAll(async () => {
  await deleteTestUsers(admin.db, [seed.userA, seed.userB]);
  await admin.close();
});

describe('histórico do plano do iFood (D-09)', () => {
  it('trocar de plano grava linha nova e mantém a antiga', async () => {
    const plans = await asUser(seed.userA, async (tx) => {
      await upsertIfoodPlan(tx, {
        storeId: seed.storeA,
        planType: 'delivery',
        commissionRate: '0.23',
        validFromDate: '2026-12-11',
      });
      return listIfoodPlans(tx, seed.storeA);
    });

    expect(plans).toEqual([
      { planType: 'basic', commissionRate: '0.1200', validFromDate: SEEDED_DATE },
      { planType: 'delivery', commissionRate: '0.2300', validFromDate: '2026-12-11' },
    ]);
  });

  it('salvar de novo na mesma data atualiza a linha do dia (uma linha só)', async () => {
    const plans = await asUser(seed.userA, async (tx) => {
      const row = { storeId: seed.storeA, validFromDate: '2026-12-11' } as const;
      await upsertIfoodPlan(tx, { ...row, planType: 'basic', commissionRate: '0.1200' });
      await upsertIfoodPlan(tx, { ...row, planType: 'delivery', commissionRate: '0.2750' });
      return listIfoodPlans(tx, seed.storeA);
    });

    expect(plans.filter((plan) => plan.validFromDate === '2026-12-11')).toEqual([
      { planType: 'delivery', commissionRate: '0.2750', validFromDate: '2026-12-11' },
    ]);
    expect(plans).toHaveLength(2);
  });

  it('o banco recusa comissão fora de 0 a 1 (CHECK)', async () => {
    for (const commissionRate of ['1.5', '-0.1']) {
      const state = await sqlStateOf(() =>
        asUser(seed.userA, (tx) =>
          upsertIfoodPlan(tx, {
            storeId: seed.storeA,
            planType: 'basic',
            commissionRate,
            validFromDate: '2026-12-12',
          }),
        ),
      );
      expect(state).toBe(CHECK_VIOLATION);
    }
  });

  it('readStoreSummary traz a data do cadastro no fuso de São Paulo', async () => {
    const store = await asUser(seed.userA, (tx) => readStoreSummary(tx, seed.storeA));
    const { rows } = await admin.db.query<{ created_date: string }>(
      `SELECT to_char(created_at AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS created_date
       FROM public.stores WHERE id = $1`,
      [seed.storeA],
    );

    expect(store?.createdDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(store?.createdDate).toBe(rows[0]?.created_date);
  });
});

describe('isolamento de store_ifood_plans como audry_app (CONTA-12, T-01-41)', () => {
  it('A não lê o plano da loja B, nem pelo repositório', async () => {
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query('SELECT id FROM public.store_ifood_plans WHERE store_id = $1', [seed.storeB]),
      ),
    );
    expect(await asUser(seed.userA, (tx) => listIfoodPlans(tx, seed.storeB))).toEqual([]);
  });

  it('A não grava plano na loja B', async () => {
    const state = await sqlStateOf(() =>
      asUser(seed.userA, (tx) =>
        upsertIfoodPlan(tx, {
          storeId: seed.storeB,
          planType: 'delivery',
          commissionRate: '0.2300',
          validFromDate: '2026-12-11',
        }),
      ),
    );

    expect(state).toBe(PERMISSION_DENIED);
  });

  it('A não altera nem apaga o plano da loja B', async () => {
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query('UPDATE public.store_ifood_plans SET commission_rate = 0.5 WHERE store_id = $1', [
          seed.storeB,
        ]),
      ),
    );
    expectNoAccess(
      await attempt(seed.userA, (tx) =>
        tx.query('DELETE FROM public.store_ifood_plans WHERE store_id = $1', [seed.storeB]),
      ),
    );
    expect(await countPlanRows(seed.storeB)).toBe(1);
  });

  it('A não move a própria linha para a loja B (WITH CHECK)', async () => {
    const outcome = await attempt(seed.userA, (tx) =>
      tx.query('UPDATE public.store_ifood_plans SET store_id = $1 WHERE store_id = $2', [
        seed.storeB,
        seed.storeA,
      ]),
    );

    expect(outcome).toEqual({ sqlState: PERMISSION_DENIED });
  });

  it('nem o dono apaga a própria linha do histórico (sem política de DELETE)', async () => {
    const outcome = await attempt(seed.userA, (tx) =>
      tx.query('DELETE FROM public.store_ifood_plans WHERE store_id = $1', [seed.storeA]),
    );

    expectNoAccess(outcome);
    expect(await countPlanRows(seed.storeA)).toBe(1);
  });
});
