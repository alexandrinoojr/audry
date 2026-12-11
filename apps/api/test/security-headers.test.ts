import { ApiErrorBodySchema } from '@audry/contracts/api-error';
import type { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createConfigLoader } from '../src/shared/config';
import { RateLimitedError, ValidationError } from '../src/shared/errors';
import type { AppEnv } from '../src/shared/http/app-env';
import { buildValidTestEnv, withoutKey } from './fakes/fake-env';
import { RecordingLogger } from './fakes/recording-logger';

const INTERNAL_DETAIL = 'detalhe-interno-que-nao-pode-vazar';

/** Rotas só de teste (via deps.extraRoutes) para provocar 422, 429 e 500. */
function registerFailingRoutes(app: Hono<AppEnv>): void {
  app.get('/api/v1/test/validation', () => {
    throw new ValidationError({ name: 'Informe o nome' }, 'name vazio; esperado string não vazia');
  });
  app.get('/api/v1/test/rate-limited', () => {
    throw new RateLimitedError(30, 'limite de 5/min excedido para o IP de teste');
  });
  app.get('/api/v1/test/boom', () => {
    throw new Error(INTERNAL_DETAIL);
  });
}

function buildTestApp(logger = new RecordingLogger()) {
  return createApp({
    configLoader: createConfigLoader(),
    logger,
    extraRoutes: registerFailingRoutes,
  });
}

async function requestPath(path: string, env = buildValidTestEnv()): Promise<Response> {
  return buildTestApp().request(path, {}, env);
}

const STATUS_CASES = [
  { label: '200', path: '/api/v1/health', status: 200 },
  { label: '404', path: '/api/v1/nao-existe', status: 404 },
  { label: '422', path: '/api/v1/test/validation', status: 422 },
  { label: '500', path: '/api/v1/test/boom', status: 500 },
] as const;

describe('headers de segurança em todo status de /api/* (FUND-05)', () => {
  it.each(STATUS_CASES)('$label: status esperado', async ({ path, status }) => {
    expect((await requestPath(path)).status).toBe(status);
  });

  it.each(STATUS_CASES)('$label: no-store, nosniff, HSTS, DENY e CSP none', async ({ path }) => {
    const headers = (await requestPath(path)).headers;

    expect(headers.get('cache-control')).toBe('no-store');
    expect(headers.get('x-content-type-options')).toBe('nosniff');
    expect(headers.get('strict-transport-security')).toBe('max-age=31536000; includeSubDomains');
    expect(headers.get('x-frame-options')).toBe('DENY');
    expect(headers.get('content-security-policy')).toBe(
      "default-src 'none'; frame-ancestors 'none'",
    );
  });

  it.each(STATUS_CASES)('$label: referrer, COOP, CORP e permissions', async ({ path }) => {
    const headers = (await requestPath(path)).headers;

    expect(headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(headers.get('cross-origin-opener-policy')).toBe('same-origin');
    expect(headers.get('cross-origin-resource-policy')).toBe('same-origin');
    expect(headers.get('permissions-policy')).toBe(
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    );
  });

  it.each(STATUS_CASES)('$label: sem nenhum header de CORS', async ({ path }) => {
    const response = await requestPath(path);

    expect(response.headers.get('access-control-allow-origin')).toBeNull();
    expect(response.headers.get('access-control-allow-credentials')).toBeNull();
  });

  it('500 de config inválida também sai com no-store e CSP', async () => {
    const response = await requestPath(
      '/api/v1/health',
      withoutKey(buildValidTestEnv(), 'APP_ENV'),
    );

    expect(response.status).toBe(500);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('content-security-policy')).toBe(
      "default-src 'none'; frame-ancestors 'none'",
    );
  });
});

describe('envelope de erro', () => {
  it('erro inesperado: 500 INTERNAL_ERROR com traceId, sem stack nem mensagem', async () => {
    const response = await requestPath('/api/v1/test/boom');
    const text = await response.text();

    expect(JSON.parse(text)).toEqual({
      error: { code: 'INTERNAL_ERROR', traceId: expect.any(String) },
    });
    expect(text).not.toContain(INTERNAL_DETAIL);
    expect(text).not.toContain('at ');
  });

  it('erro inesperado é logado como unhandled_error com o código, sem a mensagem', async () => {
    const logger = new RecordingLogger();
    await buildTestApp(logger).request('/api/v1/test/boom', {}, buildValidTestEnv());

    expect(logger.entries.map((entry) => `${entry.event}:${entry.fields.code}`)).toEqual([
      'unhandled_error:INTERNAL_ERROR',
    ]);
    expect(logger.serialized()).not.toContain(INTERNAL_DETAIL);
  });

  it('ValidationError: 422 VALIDATION_FAILED com fields públicos e sem a mensagem interna', async () => {
    const text = await (await requestPath('/api/v1/test/validation')).text();

    expect(JSON.parse(text).error).toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: { name: 'Informe o nome' },
    });
    expect(text).not.toContain('esperado string');
  });

  it('RateLimitedError: 429 RATE_LIMITED com Retry-After', async () => {
    const response = await requestPath('/api/v1/test/rate-limited');

    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('30');
  });

  it('traceId vem do cf-ray quando existir', async () => {
    const init = { headers: { 'cf-ray': '8f00aa11bb22cc33-GRU' } };
    const response = await buildTestApp().request('/api/v1/nao-existe', init, buildValidTestEnv());

    const body = ApiErrorBodySchema.parse(await response.json());

    expect(body.error.traceId).toBe('8f00aa11bb22cc33-GRU');
  });
});
