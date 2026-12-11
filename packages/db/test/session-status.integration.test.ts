import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PgDbConnection } from '../src/pg-db-client';
import { isSessionActive } from '../src/session-status-repository';
import { openAdminClient, openAppClient } from './helpers/admin-client';
import { createTestUser, deleteTestUsers } from './helpers/seed-two-stores';

// Decisão 4 do dono: a API confere, por requisição, se a sessão do JWT ainda existe.
let admin: PgDbConnection;
let app: PgDbConnection;
let userId: string;

beforeAll(async () => {
  admin = await openAdminClient();
  app = await openAppClient();
  userId = await createTestUser(admin.db);
});

afterAll(async () => {
  await app.close();
  await deleteTestUsers(admin.db, [userId]);
  await admin.close();
});

/** Linha mínima em auth.sessions (como `postgres`); notAfter null = sessão sem limite. */
async function insertSession(notAfter: Date | null): Promise<string> {
  const sessionId = randomUUID();
  await admin.db.query(
    `INSERT INTO auth.sessions (id, user_id, created_at, updated_at, not_after)
     VALUES ($1, $2, now(), now(), $3)`,
    [sessionId, userId, notAfter],
  );
  return sessionId;
}

describe('private.is_session_active como audry_app', () => {
  it('true para a sessão que existe; false depois que ela some (logout)', async () => {
    const sessionId = await insertSession(null);

    expect(await isSessionActive(app.db, sessionId)).toBe(true);

    await admin.db.query('DELETE FROM auth.sessions WHERE id = $1', [sessionId]);
    expect(await isSessionActive(app.db, sessionId)).toBe(false);
  });

  it('false para um UUID que nunca foi sessão', async () => {
    expect(await isSessionActive(app.db, randomUUID())).toBe(false);
  });

  it('false para sessão com not_after no passado (time-box vencido)', async () => {
    const sessionId = await insertSession(new Date(Date.now() - 60_000));

    expect(await isSessionActive(app.db, sessionId)).toBe(false);
  });

  it('só audry_app executa a função; anon e authenticated não', async () => {
    const { rows } = await admin.db.query<{ role_name: string; allowed: boolean }>(
      `SELECT r.role_name,
              has_function_privilege(r.role_name, 'private.is_session_active(uuid)', 'EXECUTE') AS allowed
       FROM unnest(ARRAY['audry_app', 'anon', 'authenticated']) AS r(role_name)`,
    );

    expect(rows).toEqual([
      { role_name: 'audry_app', allowed: true },
      { role_name: 'anon', allowed: false },
      { role_name: 'authenticated', allowed: false },
    ]);
  });
});
