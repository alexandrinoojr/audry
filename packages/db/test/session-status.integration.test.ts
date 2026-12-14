import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PgDbConnection } from '../src/pg-db-client';
import { isSessionActive } from '../src/session-status-repository';
import { openAdminClient, openAppClient } from './helpers/admin-client';
import { createTestUser, deleteTestUsers } from './helpers/seed-two-stores';

// Decisão 4 do dono: a API confere, por requisição, se a sessão do JWT ainda existe.
// Decisão de 13/12/2026: e se ainda tem refresh token não revogado (reuso derruba o access na hora).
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

/**
 * Sessão como o GoTrue cria no login (como `postgres`): linha em auth.sessions e um refresh token
 * não revogado (esquema antigo de refresh, migration 20261213120000). notAfter null = sem limite.
 */
async function insertSession(notAfter: Date | null): Promise<string> {
  const sessionId = randomUUID();
  await admin.db.query(
    `INSERT INTO auth.sessions (id, user_id, created_at, updated_at, not_after)
     VALUES ($1, $2, now(), now(), $3)`,
    [sessionId, userId, notAfter],
  );
  await insertRefreshToken(sessionId);
  return sessionId;
}

/** Refresh token ativo da sessão, como a rotação do GoTrue grava (revoked = false). */
async function insertRefreshToken(sessionId: string): Promise<void> {
  await admin.db.query(
    `INSERT INTO auth.refresh_tokens (token, user_id, revoked, created_at, updated_at, session_id)
     VALUES ($1, $2, false, now(), now(), $3)`,
    [randomUUID(), userId, sessionId],
  );
}

/** O que o GoTrue faz ao detectar reuso (refresh_token_already_used): revoga todos os tokens. */
async function revokeRefreshTokens(sessionId: string): Promise<void> {
  await admin.db.query('UPDATE auth.refresh_tokens SET revoked = true WHERE session_id = $1', [
    sessionId,
  ]);
}

describe('private.is_session_active como audry_app', () => {
  it('true para a sessão com refresh válido; false depois que ela some (logout)', async () => {
    const sessionId = await insertSession(null);

    expect(await isSessionActive(app.db, sessionId)).toBe(true);

    await admin.db.query('DELETE FROM auth.sessions WHERE id = $1', [sessionId]);
    expect(await isSessionActive(app.db, sessionId)).toBe(false);
  });

  it('false depois que o reuso de refresh revoga os tokens; a linha da sessão continua', async () => {
    const sessionId = await insertSession(null);
    await insertRefreshToken(sessionId);
    expect(await isSessionActive(app.db, sessionId)).toBe(true);

    await revokeRefreshTokens(sessionId);

    expect(await isSessionActive(app.db, sessionId)).toBe(false);
  });

  it('true enquanto sobrar um refresh não revogado (rotação normal revoga só o antigo)', async () => {
    const sessionId = await insertSession(null);
    await revokeRefreshTokens(sessionId);
    await insertRefreshToken(sessionId);

    expect(await isSessionActive(app.db, sessionId)).toBe(true);
  });

  it('false para sessão que existe mas nunca teve refresh token', async () => {
    const sessionId = randomUUID();
    await admin.db.query(
      `INSERT INTO auth.sessions (id, user_id, created_at, updated_at) VALUES ($1, $2, now(), now())`,
      [sessionId, userId],
    );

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
