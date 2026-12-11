import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createConfigLoader } from '../src/shared/config';
import { buildValidTestEnv } from './fakes/fake-env';
import { RecordingLogger } from './fakes/recording-logger';

function buildTestApp() {
  return createApp({ configLoader: createConfigLoader(), logger: new RecordingLogger() });
}

describe('GET /api/v1/health', () => {
  it('responde 200 { status: ok } com env válido', async () => {
    const response = await buildTestApp().request('/api/v1/health', {}, buildValidTestEnv());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
  });

  it('sai com no-store e os headers de segurança da API', async () => {
    const response = await buildTestApp().request('/api/v1/health', {}, buildValidTestEnv());

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('strict-transport-security')).toBe(
      'max-age=31536000; includeSubDomains',
    );
    expect(response.headers.get('content-security-policy')).toBe(
      "default-src 'none'; frame-ancestors 'none'",
    );
  });

  it('rota inexistente em /api responde 404 NOT_FOUND com traceId e no-store', async () => {
    const response = await buildTestApp().request('/api/v1/nao-existe', {}, buildValidTestEnv());
    const body = (await response.json()) as { error: { code: string; traceId: string } };

    expect(response.status).toBe(404);
    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.error.traceId.length).toBeGreaterThan(0);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
