import { createPgDbClient, type PgDbConnection } from '../../src/pg-db-client';
import { resolveLocalDatabaseUrls } from './local-database-urls';

/**
 * Conexão como `postgres` (dono do schema, ignora a RLS): só para preparar e limpar dados de teste.
 * Nunca use nas asserções de acesso; para isso existe asUser (papel audry_app).
 * Exemplo: const admin = await openAdminClient(); ... await admin.close();
 */
export function openAdminClient(): Promise<PgDbConnection> {
  return createPgDbClient(resolveLocalDatabaseUrls(process.env).admin);
}

/**
 * Conexão como audry_app sem transação aberta (para casos de uso que fazem o próprio COMMIT).
 * Exemplo: const app = await openAppClient(); await createStoreWithOwner(app.db, input);
 */
export function openAppClient(): Promise<PgDbConnection> {
  return createPgDbClient(resolveLocalDatabaseUrls(process.env).app);
}
