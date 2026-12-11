import type { DbClient } from '../../src/db-client';
import { withUserTx } from '../../src/with-user-tx';
import { openAppClient } from './admin-client';

/** Sinal interno: faz withUserTx dar ROLLBACK depois que o trabalho do teste terminou. */
class RollbackAfterTest extends Error {
  constructor() {
    super('rollback requested by asUser after the test work finished');
    this.name = 'RollbackAfterTest';
  }
}

/**
 * Roda `work` como o papel audry_app com as claims do usuário (o mesmo caminho do Worker) e
 * SEMPRE desfaz tudo no fim, para o teste não deixar rastro. Erros do banco (ex.: SQLSTATE 42501)
 * chegam ao teste intactos.
 * Exemplo: const { rows } = await asUser(userA, (tx) => tx.query('SELECT id FROM public.stores'));
 */
export async function asUser<Result>(
  userId: string,
  work: (tx: DbClient) => Promise<Result>,
): Promise<Result> {
  const { db, close } = await openAppClient();
  const box: { result?: Result } = {};
  try {
    await withUserTx(db, userId, async (tx) => {
      box.result = await work(tx);
      throw new RollbackAfterTest();
    });
  } catch (error) {
    if (!(error instanceof RollbackAfterTest)) throw error;
  } finally {
    await close();
  }
  return box.result as Result;
}
