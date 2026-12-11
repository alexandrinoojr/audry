/** Resultado de uma consulta: só as linhas e a contagem, sem tipos da biblioteca `pg`. */
export type DbQueryResult<Row> = {
  readonly rows: Row[];
  readonly rowCount: number;
};

/**
 * Interface do projeto para falar com o Postgres. A biblioteca `pg` fica atrás dela
 * (pg-db-client.ts), e os testes unitários usam o fake RecordingDbClient.
 * Todo SQL é parametrizado: valores vão sempre em `values` ($1, $2...), nunca concatenados.
 *
 * Exemplo: const { rows } = await db.query<{ id: string }>('SELECT id FROM public.stores WHERE id = $1', [storeId]);
 */
export interface DbClient {
  query<Row>(text: string, values?: readonly unknown[]): Promise<DbQueryResult<Row>>;
}
