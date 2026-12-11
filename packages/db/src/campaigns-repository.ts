import type { DbClient } from './db-client';
import { assertUuid } from './errors';

/** Tipos de promoção aceitos pelo banco (ck_store_campaigns_type). */
export type CampaignTypeValue = 'coupon' | 'item_discount' | 'free_delivery' | 'menu_percentage';

/**
 * Campos gravados de uma promoção (D-04). No máximo um entre `discountAmountCents` e
 * `discountRate` (texto decimal do `numeric(7,4)`, `'0.1000'` = 10%); datas `AAAA-MM-DD` ou null;
 * `weekdays` de 0 (domingo) a 6 (sábado), sempre explícitos.
 */
export type CampaignFields = {
  readonly campaignType: CampaignTypeValue;
  readonly discountAmountCents: number | null;
  readonly discountRate: string | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly weekdays: readonly number[];
};

/** Promoção como o app a lê: os campos e o id. */
export type CampaignRecord = CampaignFields & { readonly id: string };

type CampaignDbRow = {
  id: string;
  campaign_type: CampaignTypeValue;
  discount_amount_cents: string | null;
  discount_rate: string | null;
  start_date: string | null;
  end_date: string | null;
  weekdays: number[];
};

// Datas, taxa e centavos voltam como texto (o `pg` traria `date` no fuso do processo e `bigint`
// já é texto); a conversão para número fica em toCampaignRecord, com checagem de inteiro seguro.
const SELECT_CAMPAIGNS_SQL = `
  SELECT c.id, c.campaign_type, c.discount_amount_cents::text AS discount_amount_cents,
         c.discount_rate::text AS discount_rate,
         to_char(c.start_date, 'YYYY-MM-DD') AS start_date,
         to_char(c.end_date, 'YYYY-MM-DD') AS end_date,
         COALESCE(array_agg(w.weekday ORDER BY w.weekday) FILTER (WHERE w.weekday IS NOT NULL),
                  '{}'::smallint[]) AS weekdays
  FROM public.store_campaigns AS c
  LEFT JOIN public.store_campaign_weekdays AS w
    ON w.campaign_id = c.id AND w.store_id = c.store_id
  WHERE c.store_id = $1
    AND private.is_store_member(c.store_id)`;

const LIST_CAMPAIGNS_SQL = `${SELECT_CAMPAIGNS_SQL}
  GROUP BY c.id
  ORDER BY c.created_at, c.id`;

const FIND_CAMPAIGN_SQL = `${SELECT_CAMPAIGNS_SQL}
    AND c.id = $2
  GROUP BY c.id`;

// Sem cláusula de retorno: o UUID vem do chamador (mesmo padrão de insertStore).
const INSERT_CAMPAIGN_SQL = `
  INSERT INTO public.store_campaigns
    (id, store_id, campaign_type, discount_amount_cents, discount_rate, start_date, end_date)
  VALUES ($1, $2, $3, $4::bigint, $5::numeric, $6::date, $7::date)`;

const UPDATE_CAMPAIGN_SQL = `
  UPDATE public.store_campaigns
  SET campaign_type = $3, discount_amount_cents = $4::bigint, discount_rate = $5::numeric,
      start_date = $6::date, end_date = $7::date, updated_at = now()
  WHERE id = $1 AND store_id = $2`;

const INSERT_WEEKDAYS_SQL = `
  INSERT INTO public.store_campaign_weekdays (store_id, campaign_id, weekday)
  SELECT $1, $2, day FROM unnest($3::smallint[]) AS day`;

const DELETE_WEEKDAYS_SQL =
  'DELETE FROM public.store_campaign_weekdays WHERE campaign_id = $1 AND store_id = $2';

const END_CAMPAIGN_SQL = `
  UPDATE public.store_campaigns SET end_date = $3::date, updated_at = now()
  WHERE id = $1 AND store_id = $2`;

// Os dias caem junto pela FK composta com ON DELETE CASCADE.
const DELETE_CAMPAIGN_SQL = 'DELETE FROM public.store_campaigns WHERE id = $1 AND store_id = $2';

const COUNT_CAMPAIGNS_SQL = `
  SELECT count(*)::int AS total FROM public.store_campaigns
  WHERE store_id = $1 AND private.is_store_member(store_id)`;

// Aberta = sem fim ou com fim hoje ou depois (MAX_OPEN_CAMPAIGNS_PER_STORE na API).
const COUNT_OPEN_CAMPAIGNS_SQL = `${COUNT_CAMPAIGNS_SQL}
    AND (end_date IS NULL OR end_date >= $2::date)`;

/**
 * Promoções da loja com os dias, da mais antiga para a mais nova. Filtro de membro + RLS: loja
 * alheia devolve lista vazia.
 * Exemplo: const campaigns = await withUserTx(db, userId, (tx) => listCampaigns(tx, storeId));
 */
export async function listCampaigns(tx: DbClient, storeId: string): Promise<CampaignRecord[]> {
  assertUuid('storeId', storeId);
  const { rows } = await tx.query<CampaignDbRow>(LIST_CAMPAIGNS_SQL, [storeId]);
  return rows.map(toCampaignRecord);
}

/**
 * Uma promoção pela cadeia loja → promoção (os dois ids juntos), ou null se não existe, é de outra
 * loja ou a loja não é do usuário.
 * Exemplo: const campaign = await findCampaign(tx, storeId, campaignId);
 */
export async function findCampaign(
  tx: DbClient,
  storeId: string,
  campaignId: string,
): Promise<CampaignRecord | null> {
  assertChain(storeId, campaignId);
  const { rows } = await tx.query<CampaignDbRow>(FIND_CAMPAIGN_SQL, [storeId, campaignId]);
  const row = rows[0];
  return row === undefined ? null : toCampaignRecord(row);
}

/**
 * Grava a promoção e os dias na mesma transação, com o UUID gerado pelo chamador. A RLS recusa
 * loja alheia (SQLSTATE 42501).
 * Exemplo: await insertCampaign(tx, storeId, { id: crypto.randomUUID(), ...fields });
 */
export async function insertCampaign(
  tx: DbClient,
  storeId: string,
  campaign: CampaignRecord,
): Promise<void> {
  assertChain(storeId, campaign.id);
  await tx.query(INSERT_CAMPAIGN_SQL, [campaign.id, storeId, ...columnValues(campaign)]);
  await insertWeekdays(tx, storeId, campaign.id, campaign.weekdays);
}

/**
 * Troca os campos e os dias da promoção (apaga e insere os dias na mesma transação). Devolve
 * false se a promoção não é dessa loja ou não existe (nada muda).
 * Exemplo: if (!(await updateCampaign(tx, storeId, campaignId, fields))) throw notFound();
 */
export async function updateCampaign(
  tx: DbClient,
  storeId: string,
  campaignId: string,
  fields: CampaignFields,
): Promise<boolean> {
  assertChain(storeId, campaignId);
  const values = [campaignId, storeId, ...columnValues(fields)];
  const { rowCount } = await tx.query(UPDATE_CAMPAIGN_SQL, values);
  if (rowCount === 0) return false;
  await tx.query(DELETE_WEEKDAYS_SQL, [campaignId, storeId]);
  await insertWeekdays(tx, storeId, campaignId, fields.weekdays);
  return true;
}

/**
 * Encerra a promoção gravando o fim (`AAAA-MM-DD`). Devolve false fora da cadeia loja → promoção.
 * Exemplo: await endCampaign(tx, storeId, campaignId, '2026-12-11');
 */
export async function endCampaign(
  tx: DbClient,
  storeId: string,
  campaignId: string,
  endDate: string,
): Promise<boolean> {
  assertChain(storeId, campaignId);
  const { rowCount } = await tx.query(END_CAMPAIGN_SQL, [campaignId, storeId, endDate]);
  return rowCount > 0;
}

/**
 * Apaga a promoção de vez (os dias caem em cascata). Devolve false fora da cadeia loja → promoção.
 * Exemplo: if (!(await deleteCampaign(tx, storeId, campaignId))) throw notFound();
 */
export async function deleteCampaign(
  tx: DbClient,
  storeId: string,
  campaignId: string,
): Promise<boolean> {
  assertChain(storeId, campaignId);
  const { rowCount } = await tx.query(DELETE_CAMPAIGN_SQL, [campaignId, storeId]);
  return rowCount > 0;
}

/**
 * Quantas promoções a loja tem cadastradas (linha "Promoções" da Início).
 * Exemplo: const total = await countCampaigns(tx, storeId);
 */
export async function countCampaigns(tx: DbClient, storeId: string): Promise<number> {
  assertUuid('storeId', storeId);
  return readTotal(tx, COUNT_CAMPAIGNS_SQL, [storeId]);
}

/**
 * Quantas promoções da loja seguem abertas em `today` (sem fim ou com fim hoje ou depois).
 * Exemplo: const open = await countOpenCampaigns(tx, storeId, '2026-12-11');
 */
export async function countOpenCampaigns(
  tx: DbClient,
  storeId: string,
  today: string,
): Promise<number> {
  assertUuid('storeId', storeId);
  return readTotal(tx, COUNT_OPEN_CAMPAIGNS_SQL, [storeId, today]);
}

async function readTotal(tx: DbClient, sql: string, values: readonly unknown[]): Promise<number> {
  const { rows } = await tx.query<{ total: number }>(sql, values);
  return rows[0]?.total ?? 0;
}

async function insertWeekdays(
  tx: DbClient,
  storeId: string,
  campaignId: string,
  weekdays: readonly number[],
): Promise<void> {
  await tx.query(INSERT_WEEKDAYS_SQL, [storeId, campaignId, [...weekdays]]);
}

function assertChain(storeId: string, campaignId: string): void {
  assertUuid('storeId', storeId);
  assertUuid('campaignId', campaignId);
}

function columnValues(fields: CampaignFields): readonly unknown[] {
  const amount = fields.discountAmountCents === null ? null : String(fields.discountAmountCents);
  return [fields.campaignType, amount, fields.discountRate, fields.startDate, fields.endDate];
}

function toCampaignRecord(row: CampaignDbRow): CampaignRecord {
  return {
    id: row.id,
    campaignType: row.campaign_type,
    discountAmountCents: toSafeCents(row.discount_amount_cents),
    discountRate: row.discount_rate,
    startDate: row.start_date,
    endDate: row.end_date,
    weekdays: row.weekdays.map(Number),
  };
}

function toSafeCents(text: string | null): number | null {
  if (text === null) return null;
  const cents = Number(text);
  if (!Number.isSafeInteger(cents)) {
    throw new Error(`discount_amount_cents ${text} is not a safe integer; expected cents`);
  }
  return cents;
}
