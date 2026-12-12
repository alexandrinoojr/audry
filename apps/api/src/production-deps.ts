import { createPgDbClient } from '@audry/db/pg-db-client';
import type { AppDeps } from './app';
import type { TokenVerifier } from './modules/auth/application/token-verifier';
import { createDbSessionStatus } from './modules/auth/infra/db-session-status';
import { createGotrueRestGateway } from './modules/auth/infra/gotrue-rest-gateway';
import { createJwksTokenVerifier } from './modules/auth/infra/jwks-token-verifier';
import { createDbMeReader } from './modules/me/infra/db-me-reader';
import { createDbStoreCreator } from './modules/onboarding/infra/db-store-creator';
import { createDbCampaignStore } from './modules/stores/infra/db-campaign-store';
import { createDbIfoodPlanStore } from './modules/stores/infra/db-ifood-plan-store';
import { createDbOnboardingCompleter } from './modules/stores/infra/db-onboarding-completer';
import { createDbStoreProfileUpdater } from './modules/stores/infra/db-store-profile-updater';
import { createDbStoreReader } from './modules/stores/infra/db-store-reader';
import { systemClock } from './shared/clock';
import { createConfigLoader } from './shared/config';
import { openRequestDb } from './shared/db/request-db';
import { workerFetch } from './shared/http/fetch-like';
import type { RequestScope, RequestServices } from './shared/http/request-services';
import { createJsonLogger } from './shared/logger';
import { createDurableObjectRateLimitStore } from './shared/rate-limit/durable-object-rate-limit-store';

// Um verificador por isolate: o JWKS baixado fica em cache entre requisições (Pattern 3).
// A URL só é conhecida na primeira requisição (vem do env), por isso o cache é preguiçoso.
let isolateTokenVerifier: {
  readonly supabaseUrl: string;
  readonly verifier: TokenVerifier;
} | null = null;

function getIsolateTokenVerifier(supabaseUrl: string): TokenVerifier {
  if (isolateTokenVerifier?.supabaseUrl !== supabaseUrl) {
    isolateTokenVerifier = { supabaseUrl, verifier: createJwksTokenVerifier({ supabaseUrl }) };
  }
  return isolateTokenVerifier.verifier;
}

/**
 * Serviços reais de uma requisição: GoTrue REST, JWKS, Postgres pelo Hyperdrive (um `pg` Client
 * por requisição, aberto só quando alguém consulta, fechado depois da resposta) e os limites no
 * Durable Object `AuthThrottle`.
 * Exemplo: createProductionRequestServices({ env, config })
 */
export function createProductionRequestServices({ env, config }: RequestScope): RequestServices {
  const requestDb = openRequestDb(() => createPgDbClient(env.HYPERDRIVE.connectionString));
  return {
    authGateway: createGotrueRestGateway({
      supabaseUrl: config.SUPABASE_URL,
      publishableKey: config.SUPABASE_PUBLISHABLE_KEY,
      fetchImpl: workerFetch,
    }),
    tokenVerifier: getIsolateTokenVerifier(config.SUPABASE_URL),
    sessionStatus: createDbSessionStatus(requestDb.get),
    meReader: createDbMeReader(requestDb.get),
    storeCreator: createDbStoreCreator(requestDb.get),
    storeReader: createDbStoreReader(requestDb.get, systemClock),
    ifoodPlanStore: createDbIfoodPlanStore(requestDb.get),
    campaignStore: createDbCampaignStore(requestDb.get),
    onboardingCompleter: createDbOnboardingCompleter(requestDb.get),
    storeProfileUpdater: createDbStoreProfileUpdater(requestDb.get),
    rateLimitStore: createDurableObjectRateLimitStore(env.AUTH_THROTTLE),
    release: requestDb.release,
  };
}

/**
 * Dependências reais do Worker. Os testes montam as suas com `buildTestDeps` (fakes nomeados).
 * Exemplo: const app = createApp(createProductionDeps());
 */
export function createProductionDeps(): AppDeps {
  return {
    configLoader: createConfigLoader(),
    logger: createJsonLogger(),
    clock: systemClock,
    createRequestServices: createProductionRequestServices,
  };
}
