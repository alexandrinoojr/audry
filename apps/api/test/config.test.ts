import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createConfigLoader, parseConfig, parseOriginList } from '../src/shared/config';
import {
  buildValidTestEnv,
  REQUIRED_CONFIG_KEYS,
  type TestEnv,
  withoutKey,
} from './fakes/fake-env';
import { RecordingLogger } from './fakes/recording-logger';
import { buildTestDeps } from './fakes/test-deps';

type ErrorBody = { error: { code: string; traceId: string } };

/** Resume o log em uma linha (nível:evento:chaves) para comparar sem ambiguidade. */
function summarizeLog(logger: RecordingLogger): string {
  return logger.entries
    .map((entry) => `${entry.level}:${entry.event}:${(entry.fields.invalidKeys ?? []).join(',')}`)
    .join('|');
}

async function requestHealth(env: TestEnv, logger: RecordingLogger): Promise<Response> {
  const app = createApp(buildTestDeps({ configLoader: createConfigLoader(), logger }));
  return app.request('/api/v1/health', {}, env);
}

describe('config falha fechada (FUND-04)', () => {
  it('env completo: GET /api/v1/health responde 200', async () => {
    const response = await requestHealth(buildValidTestEnv(), new RecordingLogger());

    expect(response.status).toBe(200);
  });

  it.each(REQUIRED_CONFIG_KEYS)('sem %s: 500 CONFIG_INVALID com traceId', async (key) => {
    const response = await requestHealth(
      withoutKey(buildValidTestEnv(), key),
      new RecordingLogger(),
    );
    const body = (await response.json()) as ErrorBody;

    expect(response.status).toBe(500);
    expect(body.error.code).toBe('CONFIG_INVALID');
    expect(body.error.traceId.length).toBeGreaterThan(0);
  });

  it.each(REQUIRED_CONFIG_KEYS)('sem %s: o log guarda só o nome da chave', async (key) => {
    const logger = new RecordingLogger();
    await requestHealth(withoutKey(buildValidTestEnv(), key), logger);

    expect(summarizeLog(logger)).toBe(`error:config_invalid:${key}`);
  });

  it('valor inválido: loga o nome da chave e nunca o valor', async () => {
    const logger = new RecordingLogger();
    const env = { ...buildValidTestEnv(), CSRF_SIGNING_KEY: 'curto-demais-valor-ruim' };
    await requestHealth(env, logger);

    expect(logger.serialized()).toContain('CSRF_SIGNING_KEY');
    for (const value of Object.values(env)) expect(logger.serialized()).not.toContain(value);
  });
});

describe('parseConfig', () => {
  it('normaliza ALLOWED_ORIGINS por URL.origin', () => {
    const env = {
      ...buildValidTestEnv(),
      ALLOWED_ORIGINS: ' http://localhost:8787/ ,http://a.test/x ',
    };
    const result = parseConfig(env);

    expect(result.ok && result.config.allowedOrigins).toEqual([
      'http://localhost:8787',
      'http://a.test',
    ]);
  });

  it('ALLOWED_ORIGINS com entrada que não é URL é inválido', () => {
    const result = parseConfig({
      ...buildValidTestEnv(),
      ALLOWED_ORIGINS: 'http://ok.test,nao-e-url',
    });

    expect(result).toEqual({ ok: false, invalidKeys: ['ALLOWED_ORIGINS'] });
  });

  it('ignora bindings extras do env (ASSETS, HYPERDRIVE)', () => {
    const result = parseConfig({ ...buildValidTestEnv(), ASSETS: {}, HYPERDRIVE: {} });

    expect(result.ok).toBe(true);
  });
});

describe('parseOriginList', () => {
  it('lista só com vírgulas é inválida', () => {
    expect(parseOriginList(' , ,')).toBeNull();
  });
});

describe('createConfigLoader', () => {
  it('guarda o resultado da primeira carga (cache por isolate)', () => {
    const loader = createConfigLoader();
    const first = loader.load(buildValidTestEnv());

    expect(loader.load({})).toBe(first);
  });
});
