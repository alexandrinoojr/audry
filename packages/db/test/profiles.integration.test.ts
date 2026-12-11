import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PgDbConnection } from '../src/pg-db-client';
import { type ProfileInput, upsertProfile } from '../src/profiles-repository';
import { withUserTx } from '../src/with-user-tx';
import { openAdminClient, openAppClient } from './helpers/admin-client';
import { createTestUser, deleteTestUsers } from './helpers/seed-two-stores';

// CONTA-03: Google e link mágico do mesmo e-mail caem no mesmo auth.users.id (vinculação de
// identidades do Supabase); a base disso no banco é o upsert idempotente do perfil por id.
let admin: PgDbConnection;
let userId: string;

beforeAll(async () => {
  admin = await openAdminClient();
  userId = await createTestUser(admin.db);
});

afterAll(async () => {
  await deleteTestUsers(admin.db, [userId]);
  await admin.close();
});

async function upsertAsApp(profile: ProfileInput): Promise<void> {
  const app = await openAppClient();
  try {
    await withUserTx(app.db, profile.userId, (tx) => upsertProfile(tx, profile));
  } finally {
    await app.close();
  }
}

describe('upsertProfile como audry_app', () => {
  it('duas chamadas com o mesmo userId deixam 1 perfil, com o e-mail e o nome mais recentes', async () => {
    await upsertAsApp({ userId, email: 'primeiro@audry.test', fullName: null });
    await upsertAsApp({ userId, email: 'segundo@audry.test', fullName: 'Dono Teste' });

    const { rows } = await admin.db.query<{ email: string; full_name: string | null }>(
      'SELECT email, full_name FROM public.profiles WHERE id = $1',
      [userId],
    );
    expect(rows).toEqual([{ email: 'segundo@audry.test', full_name: 'Dono Teste' }]);
  });

  it('não grava perfil de outro usuário (a RLS só aceita o próprio id)', async () => {
    const otherUser = await createTestUser(admin.db);
    const app = await openAppClient();
    try {
      await expect(
        withUserTx(app.db, userId, (tx) =>
          upsertProfile(tx, { userId: otherUser, email: 'x@audry.test', fullName: null }),
        ),
      ).rejects.toMatchObject({ code: '42501' });
    } finally {
      await app.close();
      await deleteTestUsers(admin.db, [otherUser]);
    }
  });
});
