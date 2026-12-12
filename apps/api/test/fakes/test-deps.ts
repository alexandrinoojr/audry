import type { Hono } from 'hono';
import { type AppDeps, createApp } from '../../src/app';
import type { VerifiedAccessToken } from '../../src/modules/auth/application/token-verifier';
import { createConfigLoader } from '../../src/shared/config';
import type { AppEnv } from '../../src/shared/http/app-env';
import type { RequestServices } from '../../src/shared/http/request-services';
import { createCsrfToken } from '../../src/shared/security/csrf-token';
import { FakeAuthGateway } from './fake-auth-gateway';
import { FakeCampaignStore } from './fake-campaign-store';
import { FakeClock } from './fake-clock';
import { buildValidTestEnv, type TestEnv } from './fake-env';
import { FakeExecutionContext } from './fake-execution-context';
import { FakeIfoodPlanStore } from './fake-ifood-plan-store';
import { FakeMeReader } from './fake-me-reader';
import { FakeOnboardingCompleter } from './fake-onboarding-completer';
import { FakeSessionStatus } from './fake-session-status';
import { FakeStoreCreator } from './fake-store-creator';
import { FakeStoreProfileUpdater } from './fake-store-profile-updater';
import { FakeStoreReader } from './fake-store-reader';
import { FakeTokenVerifier } from './fake-token-verifier';
import { InMemoryRateLimitStore } from './in-memory-rate-limit-store';
import { RecordingLogger } from './recording-logger';

/** Origem do app no env de teste (está no ALLOWED_ORIGINS de buildValidTestEnv). */
export const APP_TEST_ORIGIN = 'http://localhost:8787';

/** Dono fictício com UUIDs válidos (RFC 9562 v4). */
export const OWNER_IDENTITY: VerifiedAccessToken = {
  userId: '11111111-1111-4111-8111-111111111111',
  sessionId: '22222222-2222-4222-8222-222222222222',
  email: 'dono@exemplo.com',
};

/** Os fakes por trás de uma API de teste, para o teste preparar e conferir. */
export type TestFakes = {
  readonly logger: RecordingLogger;
  readonly authGateway: FakeAuthGateway;
  readonly tokenVerifier: FakeTokenVerifier;
  readonly sessionStatus: FakeSessionStatus;
  readonly meReader: FakeMeReader;
  readonly storeCreator: FakeStoreCreator;
  readonly storeReader: FakeStoreReader;
  readonly ifoodPlanStore: FakeIfoodPlanStore;
  readonly campaignStore: FakeCampaignStore;
  readonly onboardingCompleter: FakeOnboardingCompleter;
  readonly storeProfileUpdater: FakeStoreProfileUpdater;
  /** Relógio do limitador e de tudo que depende da hora; o teste avança com advanceSeconds. */
  readonly clock: FakeClock;
  readonly rateLimitStore: InMemoryRateLimitStore;
};

export function buildTestFakes(): TestFakes {
  const clock = new FakeClock();
  return {
    clock,
    rateLimitStore: new InMemoryRateLimitStore(clock),
    logger: new RecordingLogger(),
    authGateway: new FakeAuthGateway(),
    tokenVerifier: new FakeTokenVerifier(),
    sessionStatus: new FakeSessionStatus(),
    meReader: new FakeMeReader(),
    storeCreator: new FakeStoreCreator(),
    storeReader: new FakeStoreReader(),
    ifoodPlanStore: new FakeIfoodPlanStore(),
    campaignStore: new FakeCampaignStore(),
    onboardingCompleter: new FakeOnboardingCompleter(),
    storeProfileUpdater: new FakeStoreProfileUpdater(),
  };
}

/**
 * AppDeps de teste: config real, logger que grava e serviços falsos nomeados (nada de stub inline).
 * Exemplo: const app = createApp(buildTestDeps({ extraRoutes }, fakes));
 */
export function buildTestDeps(overrides: Partial<AppDeps> = {}, fakes = buildTestFakes()): AppDeps {
  const services: RequestServices = { ...fakes, release: () => null };
  return {
    configLoader: createConfigLoader(),
    logger: fakes.logger,
    clock: fakes.clock,
    createRequestServices: () => services,
    ...overrides,
  };
}

/** Headers que o app manda nas rotas antes do login (Origin, X-Audry-Client, JSON). */
export function preLoginHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    origin: APP_TEST_ORIGIN,
    'x-audry-client': 'web',
    'content-type': 'application/json',
    ...extra,
  };
}

/**
 * Headers de uma mutação com sessão (`protectedMutation`): Origin, JSON, X-CSRF-Token ligado à
 * sessão do dono e o Cookie do access. Exemplo: await mutationHeaders(api.signIn())
 */
export async function mutationHeaders(cookie: string): Promise<Record<string, string>> {
  const csrfKey = buildValidTestEnv().CSRF_SIGNING_KEY ?? '';
  return {
    origin: APP_TEST_ORIGIN,
    'content-type': 'application/json',
    'x-csrf-token': await createCsrfToken(OWNER_IDENTITY.sessionId, csrfKey),
    cookie,
  };
}

/** Set-Cookie do cookie `name` (nome exato), ou null. Exemplo: findSetCookie(res, '__Host-audry-at') */
export function findSetCookie(response: Response, name: string): string | null {
  return response.headers.getSetCookie().find((header) => header.startsWith(`${name}=`)) ?? null;
}

/**
 * API de teste: app com fakes, env válido e um FakeExecutionContext por requisição, já esperado.
 * Exemplo: const api = new TestApi(); const cookie = api.signIn(); await api.request('/api/v1/me', { headers: { cookie } });
 */
export class TestApi {
  readonly fakes: TestFakes;
  readonly app: Hono<AppEnv>;
  readonly env: TestEnv = buildValidTestEnv();

  constructor(overrides: Partial<AppDeps> = {}) {
    this.fakes = buildTestFakes();
    this.app = createApp(buildTestDeps(overrides, this.fakes));
  }

  async request(path: string, init: RequestInit = {}): Promise<Response> {
    const executionCtx = new FakeExecutionContext();
    const response = await this.app.request(path, init, this.env, executionCtx);
    await executionCtx.settle();
    return response;
  }

  /** Deixa `accessToken` válido e a sessão ativa; devolve o header Cookie do access. */
  signIn(identity: VerifiedAccessToken = OWNER_IDENTITY, accessToken = 'at-owner'): string {
    this.fakes.tokenVerifier.accept(accessToken, identity);
    this.fakes.sessionStatus.activate(identity.sessionId);
    return `__Host-audry-at=${accessToken}`;
  }
}
