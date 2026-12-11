import { describe, expect, it } from 'vitest';
import { InvalidUuidError } from '../src/errors';
import { isSessionActive } from '../src/session-status-repository';
import { RecordingDbClient } from './fakes/recording-db-client';

const SESSION_ID = '0f0e0d0c-0b0a-4908-8706-050403020100';

describe('isSessionActive (sem banco)', () => {
  it('pergunta à função do banco com o id como parâmetro e devolve o booleano', async () => {
    const db = new RecordingDbClient().replyWith('is_session_active', [{ active: true }]);

    expect(await isSessionActive(db, SESSION_ID)).toBe(true);
    expect(db.queries).toEqual([
      { text: 'SELECT private.is_session_active($1) AS active', values: [SESSION_ID] },
    ]);
  });

  it('sem linha ou com false, a sessão não está ativa (falha fechada)', async () => {
    expect(await isSessionActive(new RecordingDbClient(), SESSION_ID)).toBe(false);
    const inactive = new RecordingDbClient().replyWith('is_session_active', [{ active: false }]);
    expect(await isSessionActive(inactive, SESSION_ID)).toBe(false);
  });

  it('recusa sessionId que não é UUID antes de ir ao banco', async () => {
    const db = new RecordingDbClient();

    await expect(isSessionActive(db, 'sessao-falsa')).rejects.toThrow(InvalidUuidError);
    expect(db.queries).toHaveLength(0);
  });
});
