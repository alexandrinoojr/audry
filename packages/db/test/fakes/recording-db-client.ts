import type { DbClient, DbQueryResult } from '../../src/db-client';

/** Uma chamada recebida pelo fake: o SQL e os parâmetros, na ordem em que chegaram. */
export type RecordedQuery = {
  readonly text: string;
  readonly values: readonly unknown[];
};

type ProgrammedReply = {
  readonly matches: (text: string) => boolean;
  readonly rows?: readonly unknown[];
  readonly error?: Error;
};

/**
 * DbClient falso: grava todo SQL recebido e devolve respostas programadas por trecho de SQL.
 * Sem resposta programada, devolve 0 linhas. Para testes unitários sem banco.
 * Exemplo: const db = new RecordingDbClient().failOn('SELECT 1', new Error('x'));
 */
export class RecordingDbClient implements DbClient {
  readonly queries: RecordedQuery[] = [];
  private readonly replies: ProgrammedReply[] = [];

  /** Programa as linhas devolvidas para o primeiro SQL que contém `fragment`. */
  replyWith(fragment: string, rows: readonly unknown[]): this {
    this.replies.push({ matches: (text) => text.includes(fragment), rows });
    return this;
  }

  /** Programa um erro para o SQL que contém `fragment` (simula falha do banco). */
  failOn(fragment: string, error: Error): this {
    this.replies.push({ matches: (text) => text.includes(fragment), error });
    return this;
  }

  async query<Row>(text: string, values?: readonly unknown[]): Promise<DbQueryResult<Row>> {
    this.queries.push({ text, values: values ?? [] });
    const reply = this.replies.find((candidate) => candidate.matches(text));
    if (reply?.error !== undefined) throw reply.error;
    const rows = [...(reply?.rows ?? [])] as Row[];
    return { rows, rowCount: rows.length };
  }

  /** Só o começo de cada SQL (primeira palavra-chave), para conferir a ordem dos comandos. */
  statementKinds(): string[] {
    return this.queries.map((query) => query.text.trim().split(/\s+/)[0] ?? '');
  }
}
