import type { DbClient } from './db-client';
import { assertUuid } from './errors';

/** Tipos de plano aceitos pelo banco (ck_store_ifood_plans_plan_type). */
export type IfoodPlanTypeValue = 'basic' | 'delivery';

/**
 * Uma linha do histórico do plano (D-09). `commissionRate` é texto decimal (`'0.2300'`) para não
 * perder precisão do `numeric(7,4)`; `validFromDate` é `AAAA-MM-DD` (fuso de São Paulo).
 */
export type IfoodPlanRecord = {
  readonly planType: IfoodPlanTypeValue;
  readonly commissionRate: string;
  readonly validFromDate: string;
};

/** O que se grava: a linha do histórico de uma loja. */
export type IfoodPlanRow = IfoodPlanRecord & { readonly storeId: string };

type IfoodPlanDbRow = {
  plan_type: IfoodPlanTypeValue;
  commission_rate: string;
  valid_from_date: string;
};

// Taxa e data voltam como texto: o `pg` converteria `date` para Date no fuso do processo e a taxa
// já é string, mas o cast deixa o contrato explícito e independente do parser.
const LIST_IFOOD_PLANS_SQL = `
  SELECT p.plan_type, p.commission_rate::text AS commission_rate,
         to_char(p.valid_from_date, 'YYYY-MM-DD') AS valid_from_date
  FROM public.store_ifood_plans AS p
  WHERE p.store_id = $1
    AND private.is_store_member(p.store_id)
  ORDER BY p.valid_from_date`;

// Mesmo dia → atualiza a linha do dia; outra data → linha nova. Nada é apagado (D-09).
const UPSERT_IFOOD_PLAN_SQL = `
  INSERT INTO public.store_ifood_plans (store_id, plan_type, commission_rate, valid_from_date)
  VALUES ($1, $2, $3::numeric, $4::date)
  ON CONFLICT (store_id, valid_from_date) DO UPDATE
    SET plan_type = EXCLUDED.plan_type,
        commission_rate = EXCLUDED.commission_rate,
        updated_at = now()`;

/**
 * Histórico do plano da loja, da data mais antiga para a mais nova. Filtro de membro + RLS: loja
 * alheia devolve lista vazia.
 * Exemplo: const periods = await withUserTx(db, userId, (tx) => listIfoodPlans(tx, storeId));
 */
export async function listIfoodPlans(tx: DbClient, storeId: string): Promise<IfoodPlanRecord[]> {
  assertUuid('storeId', storeId);
  const { rows } = await tx.query<IfoodPlanDbRow>(LIST_IFOOD_PLANS_SQL, [storeId]);
  return rows.map(toIfoodPlanRecord);
}

/**
 * Grava a linha do plano: `ON CONFLICT (store_id, valid_from_date)` atualiza a linha da mesma
 * data; outra data vira linha nova. A RLS recusa loja alheia (SQLSTATE 42501).
 * Exemplo: await upsertIfoodPlan(tx, { storeId, planType: 'delivery', commissionRate: '0.2300', validFromDate: '2026-12-11' });
 */
export async function upsertIfoodPlan(tx: DbClient, row: IfoodPlanRow): Promise<void> {
  assertUuid('storeId', row.storeId);
  await tx.query(UPSERT_IFOOD_PLAN_SQL, [
    row.storeId,
    row.planType,
    row.commissionRate,
    row.validFromDate,
  ]);
}

function toIfoodPlanRecord(row: IfoodPlanDbRow): IfoodPlanRecord {
  return {
    planType: row.plan_type,
    commissionRate: row.commission_rate,
    validFromDate: row.valid_from_date,
  };
}
