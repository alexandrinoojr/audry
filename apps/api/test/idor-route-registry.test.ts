import { randomUUID } from 'node:crypto';
import type { StoreSummary } from '@audry/contracts/store';
import type { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import type { AppDeps } from '../src/app';
import type { AppEnv } from '../src/shared/http/app-env';
import { mutationHeaders, TestApi } from './fakes/test-deps';

// T-01-47 (CONTA-12): varre o registro de rotas do Hono (`app.routes`) e exige o mesmo 404
// NOT_FOUND em TODA rota com :storeId, chamada com sessão, Origin, JSON, CSRF e corpo válidos. Uma
// rota nova com :storeId entra sozinha na varredura; se for mutação, o teste falha até ganhar um
// corpo válido em VALID_BODIES (sem corpo válido, um 422 esconderia a falta de checagem da loja).
const OTHER_OWNER_ID = '66666666-6666-4666-8666-666666666666';
const OTHER_STORE_ID = '77777777-7777-4777-8777-777777777777';
const OTHER_CAMPAIGN_ID = '55555555-5555-4555-8555-555555555555';
/** Rotas com :storeId das plans 01-11 a 01-14; a varredura não pode achar menos que isso. */
const MIN_STORE_ROUTES = 9;

type RouteKey = `${string} ${string}`;
type StoreRoute = { readonly method: string; readonly path: string };
type ParamIds = Readonly<Record<string, string>>;

const COUPON = {
  campaignType: 'coupon',
  discount: { kind: 'amount', amountCents: 1000 },
  weekdays: [0, 1, 2, 3, 4, 5, 6],
};

const VALID_BODIES: Readonly<Record<RouteKey, unknown>> = {
  'PUT /api/v1/stores/:storeId/ifood-plan': { planType: 'delivery', commissionRate: '0.2300' },
  'POST /api/v1/stores/:storeId/campaigns': COUPON,
  'PATCH /api/v1/stores/:storeId/campaigns/:campaignId': COUPON,
  'POST /api/v1/stores/:storeId/campaigns/:campaignId/end': {},
  'DELETE /api/v1/stores/:storeId/campaigns/:campaignId': {},
  'POST /api/v1/stores/:storeId/onboarding/complete': {},
  'PATCH /api/v1/stores/:storeId/settings': {
    name: 'Loja do Outro Dono',
    city: 'Campinas',
    menuType: 'burger',
    channels: { ifood: true, whatsapp: false, counter: false },
  },
};

/**
 * Rotas com `:storeId` no registro do Hono, sem repetição (cada middleware da cadeia aparece como
 * uma entrada própria) e sem os `use` (método ALL).
 * Exemplo: listStoreRoutes(app).map((route) => `${route.method} ${route.path}`)
 */
function listStoreRoutes(app: Hono<AppEnv>): StoreRoute[] {
  const keys = new Set<RouteKey>();
  for (const route of app.routes) {
    if (route.method === 'ALL' || !route.path.includes(':storeId')) continue;
    keys.add(`${route.method} ${route.path}`);
  }
  return [...keys].map((key) => {
    const [method = '', path = ''] = key.split(' ');
    return { method, path };
  });
}

/** Troca cada `:param` do caminho pelo id do mapa (ou um UUID aleatório se o mapa não tiver). */
function fillPath(path: string, ids: ParamIds): string {
  return path.replace(/:(\w+)/g, (_match, name: string) => ids[name] ?? randomUUID());
}

async function callRoute(api: TestApi, route: StoreRoute, ids: ParamIds): Promise<Response> {
  const url = fillPath(route.path, ids);
  if (route.method === 'GET') return api.request(url, { headers: { cookie: api.signIn() } });
  const key: RouteKey = `${route.method} ${route.path}`;
  if (!(key in VALID_BODIES)) {
    throw new Error(`no valid body for "${key}"; add one to VALID_BODIES (expected JSON object)`);
  }
  const headers = await mutationHeaders(api.signIn());
  const body = JSON.stringify(VALID_BODIES[key]);
  return api.request(url, { method: route.method, headers, body });
}

async function errorCode(response: Response): Promise<string | null> {
  const body = (await response.json().catch(() => null)) as { error?: { code?: string } } | null;
  return body?.error?.code ?? null;
}

/**
 * Chama cada rota com :storeId e devolve as exceções no formato `MÉTODO caminho → status código`.
 * Exemplo: expect(await sweepStoreRoutes(api, ids)).toEqual([])
 */
async function sweepStoreRoutes(api: TestApi, ids: ParamIds): Promise<string[]> {
  const failures: string[] = [];
  for (const route of listStoreRoutes(api.app)) {
    const response = await callRoute(api, route, ids);
    const code = await errorCode(response);
    if (response.status === 404 && code === 'NOT_FOUND') continue;
    failures.push(`${route.method} ${route.path} → ${response.status} ${code ?? '(sem código)'}`);
  }
  return failures;
}

function otherOwnerSummary(): StoreSummary {
  return {
    id: OTHER_STORE_ID,
    name: 'Loja do Outro Dono',
    city: 'Campinas',
    menuType: 'burger',
    channels: { ifood: true, whatsapp: false, counter: false },
    onboardingCompletedAt: null,
    ifoodPlan: null,
    campaignCount: 1,
  };
}

/** API em que a loja OTHER_STORE_ID (e a promoção dela) existe em todos os fakes, de OUTRO dono. */
function apiWithOtherOwnersStore(overrides: Partial<AppDeps> = {}): TestApi {
  const api = new TestApi(overrides);
  const { fakes } = api;
  fakes.storeReader.addStore(OTHER_OWNER_ID, otherOwnerSummary());
  fakes.ifoodPlanStore.addStore(OTHER_OWNER_ID, OTHER_STORE_ID, '2026-12-01');
  fakes.campaignStore.addStore(OTHER_OWNER_ID, OTHER_STORE_ID);
  fakes.campaignStore.seed(OTHER_STORE_ID, {
    id: OTHER_CAMPAIGN_ID,
    campaignType: 'free_delivery',
    discountAmountCents: null,
    discountRate: null,
    startDate: null,
    endDate: null,
    weekdays: [1, 2, 3, 4, 5],
  });
  fakes.onboardingCompleter.addStore(OTHER_OWNER_ID, OTHER_STORE_ID);
  fakes.storeProfileUpdater.addStore(OTHER_OWNER_ID, OTHER_STORE_ID);
  return api;
}

const OTHER_OWNER_IDS: ParamIds = { storeId: OTHER_STORE_ID, campaignId: OTHER_CAMPAIGN_ID };

describe('registro de rotas com :storeId (CONTA-12, T-01-47)', () => {
  it('acha pelo menos as rotas de loja das plans 01-11 a 01-14', () => {
    const keys = listStoreRoutes(new TestApi().app).map((r) => `${r.method} ${r.path}`);

    expect(keys.length).toBeGreaterThanOrEqual(MIN_STORE_ROUTES);
    expect(keys).toContain('GET /api/v1/stores/:storeId');
    expect(keys).toContain('GET /api/v1/stores/:storeId/campaigns');
    for (const key of Object.keys(VALID_BODIES)) expect(keys).toContain(key);
  });

  it('loja e promoção de outro dono → 404 NOT_FOUND em todas as rotas', async () => {
    const api = apiWithOtherOwnersStore();

    expect(await sweepStoreRoutes(api, OTHER_OWNER_IDS)).toEqual([]);
  });

  it('dados do outro dono continuam intactos depois da varredura', async () => {
    const api = apiWithOtherOwnersStore();
    await sweepStoreRoutes(api, OTHER_OWNER_IDS);
    const { fakes } = api;

    expect(fakes.ifoodPlanStore.plansOf(OTHER_STORE_ID)).toEqual([]);
    expect(fakes.campaignStore.campaignsOf(OTHER_STORE_ID).map((c) => c.endDate)).toEqual([null]);
    expect(fakes.onboardingCompleter.isCompleted(OTHER_STORE_ID)).toBe(false);
    expect(fakes.storeProfileUpdater.profileOf(OTHER_STORE_ID)).toBeNull();
  });

  it('ids aleatórios (lojas que não existem) → o mesmo 404 em todas as rotas', async () => {
    const api = new TestApi();

    expect(await sweepStoreRoutes(api, { storeId: randomUUID() })).toEqual([]);
  });

  it('acusa uma rota com :storeId que responde 200 (a varredura não passa vazia)', async () => {
    const leaky = (app: Hono<AppEnv>) => {
      app.get('/api/v1/stores/:storeId/leaky', (c) => c.json({ ok: true }, 200));
    };
    const api = apiWithOtherOwnersStore({ extraRoutes: leaky });

    expect(await sweepStoreRoutes(api, OTHER_OWNER_IDS)).toEqual([
      'GET /api/v1/stores/:storeId/leaky → 200 (sem código)',
    ]);
  });
});
