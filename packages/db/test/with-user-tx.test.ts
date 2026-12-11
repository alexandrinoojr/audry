import { describe, expect, it } from 'vitest';
import { InvalidUuidError, StoreAlreadyExistsError } from '../src/errors';
import { withUserTx } from '../src/with-user-tx';
import { RecordingDbClient } from './fakes/recording-db-client';

const USER_ID = '4f9c1f8e-2b7a-4c1d-9e3f-0a1b2c3d4e5f';

describe('withUserTx', () => {
  it('emite BEGIN, set_config das claims, o trabalho e COMMIT, nessa ordem', async () => {
    const db = new RecordingDbClient();

    const result = await withUserTx(db, USER_ID, async (tx) => {
      await tx.query('SELECT 1 AS work');
      return 'feito';
    });

    expect(result).toBe('feito');
    expect(db.statementKinds()).toEqual(['BEGIN', 'SELECT', 'SELECT', 'COMMIT']);
    expect(db.queries[1]?.text).toContain("set_config('request.jwt.claims'");
    expect(db.queries[1]?.text).toContain("set_config('request.jwt.claim.sub'");
    expect(db.queries[2]?.text).toBe('SELECT 1 AS work');
  });

  it('passa as claims como parâmetros (sub e role authenticated), nunca no texto do SQL', async () => {
    const db = new RecordingDbClient();

    await withUserTx(db, USER_ID, async () => undefined);

    const [claimsJson, sub] = db.queries[1]?.values ?? [];
    expect(JSON.parse(String(claimsJson))).toEqual({ sub: USER_ID, role: 'authenticated' });
    expect(sub).toBe(USER_ID);
    expect(db.queries[1]?.text).not.toContain(USER_ID);
  });

  it('dá ROLLBACK e relança o mesmo erro quando o trabalho falha', async () => {
    const db = new RecordingDbClient();
    const failure = new StoreAlreadyExistsError('aaaaaaaa-0000-4000-8000-000000000000');

    await expect(
      withUserTx(db, USER_ID, async () => {
        throw failure;
      }),
    ).rejects.toBe(failure);
    expect(db.statementKinds()).toEqual(['BEGIN', 'SELECT', 'ROLLBACK']);
  });

  it('se o próprio ROLLBACK falha, ainda relança o erro original', async () => {
    const db = new RecordingDbClient().failOn('ROLLBACK', new Error('connection lost'));
    const failure = new Error('falha do trabalho');

    await expect(
      withUserTx(db, USER_ID, async () => {
        throw failure;
      }),
    ).rejects.toBe(failure);
  });

  it('recusa userId que não é UUID, com o valor recebido na mensagem, sem tocar no banco', async () => {
    const db = new RecordingDbClient();

    await expect(withUserTx(db, "x' OR '1'='1", async () => undefined)).rejects.toThrow(
      InvalidUuidError,
    );
    await expect(withUserTx(db, 'nao-sou-uuid', async () => undefined)).rejects.toThrow(
      /userId must be a UUID .*received "nao-sou-uuid"/,
    );
    expect(db.queries).toHaveLength(0);
  });
});

describe('StoreAlreadyExistsError', () => {
  it('carrega o código da API e o id da loja existente', () => {
    const error = new StoreAlreadyExistsError('bbbbbbbb-0000-4000-8000-000000000000');

    expect(error.code).toBe('STORE_ALREADY_EXISTS');
    expect(error.existingStoreId).toBe('bbbbbbbb-0000-4000-8000-000000000000');
    expect(error.message).toContain('bbbbbbbb-0000-4000-8000-000000000000');
  });
});
