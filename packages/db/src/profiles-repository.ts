import type { DbClient } from './db-client';

/** Dados do perfil vindos do JWT verificado (nunca do corpo da requisição). */
export type ProfileInput = {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string | null;
};

const UPSERT_PROFILE_SQL = `
  INSERT INTO public.profiles (id, email, full_name)
  VALUES ($1, $2, $3)
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, updated_at = now()`;

/**
 * Cria ou atualiza o perfil do usuário pelo id de auth.users. Idempotente: Google e link mágico
 * do mesmo e-mail caem no mesmo auth.users.id, logo no mesmo perfil (CONTA-03).
 * Roda dentro de withUserTx (a RLS só aceita o próprio id).
 * Exemplo: await upsertProfile(tx, { userId, email: 'dono@exemplo.com', fullName: null });
 */
export async function upsertProfile(tx: DbClient, profile: ProfileInput): Promise<void> {
  await tx.query(UPSERT_PROFILE_SQL, [profile.userId, profile.email, profile.fullName]);
}

/**
 * Trava a linha do perfil até o fim da transação: serializa onboardings simultâneos da mesma conta.
 * Exemplo: await lockProfile(tx, userId);
 */
export async function lockProfile(tx: DbClient, userId: string): Promise<void> {
  await tx.query('SELECT id FROM public.profiles WHERE id = $1 FOR UPDATE', [userId]);
}
