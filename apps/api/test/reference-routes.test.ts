import { IfoodReferencePlansSchema } from '@audry/contracts/ifood-plan';
import { describe, expect, it } from 'vitest';
import { TestApi } from './fakes/test-deps';

const REFERENCE_PATH = '/api/v1/reference/ifood-plans';

describe('GET /api/v1/reference/ifood-plans (D-06)', () => {
  it('sem sessão → 401', async () => {
    const response = await new TestApi().request(REFERENCE_PATH);

    expect(response.status).toBe(401);
  });

  it('com sessão → Básico 0.1200 e Entrega 0.2300, no contrato', async () => {
    const api = new TestApi();
    const response = await api.request(REFERENCE_PATH, { headers: { cookie: api.signIn() } });

    expect(response.status).toBe(200);
    expect(IfoodReferencePlansSchema.parse(await response.json())).toEqual({
      plans: [
        { planType: 'basic', commissionRate: '0.1200' },
        { planType: 'delivery', commissionRate: '0.2300' },
      ],
    });
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
