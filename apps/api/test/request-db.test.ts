import type { DbClient, DbQueryResult } from '@audry/db/db-client';
import type { PgDbConnection } from '@audry/db/pg-db-client';
import { describe, expect, it } from 'vitest';
import { openRequestDb } from '../src/shared/db/request-db';

/** Conector falso: conta aberturas e fechamentos; pode falhar a primeira abertura. */
class FakeDbConnector {
  opened = 0;
  closed = 0;
  failuresLeft = 0;

  readonly connect = async (): Promise<PgDbConnection> => {
    this.opened += 1;
    if (this.failuresLeft > 0) {
      this.failuresLeft -= 1;
      throw new Error('connection refused by fake connector');
    }
    return { db: new SilentDbClient(), close: async () => this.recordClose() };
  };

  private recordClose(): void {
    this.closed += 1;
  }
}

class SilentDbClient implements DbClient {
  async query<Row>(): Promise<DbQueryResult<Row>> {
    return { rows: [], rowCount: 0 };
  }
}

describe('openRequestDb (Pattern 5: um Client por requisição)', () => {
  it('não abre conexão se ninguém consulta, e release devolve null', () => {
    const connector = new FakeDbConnector();
    const requestDb = openRequestDb(connector.connect);

    expect(requestDb.release()).toBeNull();
    expect(connector.opened).toBe(0);
  });

  it('abre uma vez só por requisição e fecha no release', async () => {
    const connector = new FakeDbConnector();
    const requestDb = openRequestDb(connector.connect);
    const [first, second] = await Promise.all([requestDb.get(), requestDb.get()]);
    await requestDb.release();

    expect(first).toBe(second);
    expect(connector.opened).toBe(1);
    expect(connector.closed).toBe(1);
  });

  it('falha de conexão não fica em cache: a próxima chamada tenta de novo', async () => {
    const connector = new FakeDbConnector();
    connector.failuresLeft = 1;
    const requestDb = openRequestDb(connector.connect);

    await expect(requestDb.get()).rejects.toThrow(/connection refused/);
    await expect(requestDb.get()).resolves.toBeInstanceOf(SilentDbClient);
    expect(connector.opened).toBe(2);
  });
});
