import type { DbClient } from './db-client';
import { assertUuid } from './errors';

/** Tipos de cardápio aceitos pelo banco (ck_stores_menu_type). */
export type MenuType = 'burger' | 'acai' | 'meal_box' | 'pizza' | 'snack_bar' | 'other';

/** Canais de venda da loja; o "mínimo de um canal" (D-02) é validado no Zod e no caso de uso. */
export type StoreChannels = {
  readonly ifood: boolean;
  readonly whatsapp: boolean;
  readonly counter: boolean;
};

/** Dados da loja no cadastro (passos 1 e 2 do onboarding). */
export type NewStoreInput = {
  readonly name: string;
  readonly city: string;
  readonly menuType: MenuType;
  readonly channels: StoreChannels;
};

/** Loja como o app a enxerga. */
export type StoreRecord = {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly menuType: MenuType;
  readonly channels: StoreChannels;
  readonly onboardingCompletedAt: Date | null;
  /** Data do cadastro (`created_at`) no fuso de São Paulo, `AAAA-MM-DD`: início do 1º plano. */
  readonly createdDate: string;
};

type StoreRow = {
  id: string;
  name: string;
  city: string;
  menu_type: MenuType;
  has_ifood_channel: boolean;
  has_whatsapp_channel: boolean;
  has_counter_channel: boolean;
  onboarding_completed_at: Date | null;
  created_date: string;
};

// Sem cláusula de retorno no INSERT: devolver a linha aplicaria a política stores_select, que só
// passa depois do vínculo de dono (Pitfall 4 da RESEARCH). Por isso o UUID é gerado no app.
const INSERT_STORE_SQL = `
  INSERT INTO public.stores
    (id, name, city, menu_type, has_ifood_channel, has_whatsapp_channel, has_counter_channel)
  VALUES ($1, $2, $3, $4, $5, $6, $7)`;

// Never name auth.* in SQL sent by the app: Postgres resolves the name as audry_app, which has
// no USAGE on schema auth (owned by supabase_admin; `postgres` cannot grant it, so the GRANT in
// migration 20261211130000 is a silent no-op). Policies may call auth.uid() because their OIDs
// are bound at CREATE POLICY time. is_store_member runs the same membership predicate as definer.
const FIND_STORE_FOR_MEMBER_SQL = `
  SELECT s.id, s.name, s.city, s.menu_type, s.has_ifood_channel, s.has_whatsapp_channel,
         s.has_counter_channel, s.onboarding_completed_at,
         to_char(s.created_at AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS created_date
  FROM public.stores AS s
  WHERE s.id = $1
    AND private.is_store_member(s.id)`;

/**
 * Grava a loja com o UUID gerado pelo chamador (crypto.randomUUID()).
 * Exemplo: await insertStore(tx, storeId, { name, city, menuType: 'burger', channels });
 */
export async function insertStore(
  tx: DbClient,
  storeId: string,
  store: NewStoreInput,
): Promise<void> {
  await tx.query(INSERT_STORE_SQL, [storeId, ...profileValues(store)]);
}

// Mesma ordem de colunas no INSERT e no UPDATE do perfil ($2 a $7).
function profileValues(store: NewStoreInput): readonly unknown[] {
  const { channels } = store;
  return [
    store.name,
    store.city,
    store.menuType,
    channels.ifood,
    channels.whatsapp,
    channels.counter,
  ];
}

// Filtro de membro + RLS (stores_update USING e WITH CHECK): loja alheia afeta 0 linhas.
const UPDATE_STORE_PROFILE_SQL = `
  UPDATE public.stores
  SET name = $2, city = $3, menu_type = $4, has_ifood_channel = $5, has_whatsapp_channel = $6,
      has_counter_channel = $7, updated_at = now()
  WHERE id = $1 AND private.is_store_member(id)`;

/**
 * Troca nome, cidade, cardápio e canais da loja (Minha loja e passo 1 com a loja criada). Devolve
 * false para loja alheia ou inexistente, sem diferença (a API responde o mesmo 404, CONTA-12).
 * Id fora do formato UUID lança InvalidUuidError antes de ir ao banco.
 * Exemplo: const updated = await withUserTx(db, userId, (tx) => updateStoreProfile(tx, storeId, profile));
 */
export async function updateStoreProfile(
  tx: DbClient,
  storeId: string,
  profile: NewStoreInput,
): Promise<boolean> {
  assertUuid('storeId', storeId);
  const { rowCount } = await tx.query(UPDATE_STORE_PROFILE_SQL, [
    storeId,
    ...profileValues(profile),
  ]);
  return rowCount > 0;
}

/**
 * Vincula o usuário como dono da loja (a RLS só aceita role 'owner' para o próprio usuário).
 * Exemplo: await insertOwnerMembership(tx, storeId, userId);
 */
export async function insertOwnerMembership(
  tx: DbClient,
  storeId: string,
  userId: string,
): Promise<void> {
  await tx.query(
    "INSERT INTO public.store_members (store_id, profile_id, role) VALUES ($1, $2, 'owner')",
    [storeId, userId],
  );
}

/**
 * Id da loja de que o usuário é dono, ou null se ele ainda não tem loja.
 * Exemplo: const existing = await findOwnedStoreId(tx, userId);
 */
export async function findOwnedStoreId(tx: DbClient, userId: string): Promise<string | null> {
  const { rows } = await tx.query<{ store_id: string }>(
    "SELECT store_id FROM public.store_members WHERE profile_id = $1 AND role = 'owner' LIMIT 1",
    [userId],
  );
  return rows[0]?.store_id ?? null;
}

/**
 * Lê a loja só se o usuário da transação for membro dela: filtro explícito por membro + RLS
 * (defesa em profundidade contra IDOR). Devolve null para loja alheia ou inexistente.
 * Exemplo: const store = await findStoreForMember(tx, storeId);
 */
export async function findStoreForMember(
  tx: DbClient,
  storeId: string,
): Promise<StoreRecord | null> {
  const { rows } = await tx.query<StoreRow>(FIND_STORE_FOR_MEMBER_SQL, [storeId]);
  const row = rows[0];
  return row === undefined ? null : toStoreRecord(row);
}

/**
 * Resumo da loja para a Início e Minha loja (`GET /api/v1/stores/:storeId`), lido dentro de
 * `withUserTx`: filtro pelo id + membro + RLS, então loja alheia ou inexistente devolve null
 * (a API responde 404 igual nos dois casos, CONTA-12). Id fora do formato UUID lança
 * InvalidUuidError antes de ir ao banco (a rota já devolve 404 antes disso).
 * Exemplo: const store = await withUserTx(db, userId, (tx) => readStoreSummary(tx, storeId));
 */
export async function readStoreSummary(tx: DbClient, storeId: string): Promise<StoreRecord | null> {
  assertUuid('storeId', storeId);
  return findStoreForMember(tx, storeId);
}

// Só grava se ainda nulo: concluir de novo não muda a data da primeira conclusão.
const MARK_ONBOARDING_COMPLETED_SQL = `
  UPDATE public.stores SET onboarding_completed_at = now(), updated_at = now()
  WHERE id = $1 AND onboarding_completed_at IS NULL AND private.is_store_member(id)`;

/**
 * Marca o cadastro da loja como concluído (passo 3, D-01/D-03); a guarda passa a levar à Início.
 * Idempotente. Loja alheia: o filtro de membro e a RLS fazem o UPDATE afetar 0 linhas.
 * Exemplo: await withUserTx(db, userId, (tx) => markOnboardingCompleted(tx, storeId));
 */
export async function markOnboardingCompleted(tx: DbClient, storeId: string): Promise<void> {
  assertUuid('storeId', storeId);
  await tx.query(MARK_ONBOARDING_COMPLETED_SQL, [storeId]);
}

function toStoreRecord(row: StoreRow): StoreRecord {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    menuType: row.menu_type,
    channels: {
      ifood: row.has_ifood_channel,
      whatsapp: row.has_whatsapp_channel,
      counter: row.has_counter_channel,
    },
    onboardingCompletedAt: row.onboarding_completed_at,
    createdDate: row.created_date,
  };
}
