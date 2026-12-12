import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseJsonc } from '../../scripts/lib/dev-targets.mjs';

type WranglerEnv = {
  name?: string;
  main?: string;
  workers_dev?: boolean;
  preview_urls?: boolean;
  assets?: { directory?: string; run_worker_first?: string[] };
  vars?: Record<string, string>;
  hyperdrive?: Array<{ binding: string; id: string; localConnectionString?: string }>;
  durable_objects?: { bindings: Array<{ name: string; class_name: string }> };
  migrations?: Array<{ tag: string; new_sqlite_classes?: string[] }>;
};
type WranglerConfig = WranglerEnv & { env?: Record<string, WranglerEnv> };

const API_CONFIG_URL = new URL('../../apps/api/wrangler.jsonc', import.meta.url);
const SITE_CONFIG_URL = new URL('../../apps/site/wrangler.jsonc', import.meta.url);

// Padrões de valor com cara de segredo (ameaça T-01-51): chaves do Supabase e base64 longo.
const SECRET_LOOKING_PATTERNS: readonly RegExp[] = [
  /sb_secret_/,
  /sb_publishable_/,
  /eyJ[A-Za-z0-9_-]{10,}/,
  /[A-Za-z0-9+/]{40,}={0,2}/,
];

function readText(url: URL): string {
  return readFileSync(fileURLToPath(url), 'utf8');
}

function readDevEnv(url: URL): WranglerEnv {
  const devEnv = (parseJsonc(readText(url)) as WranglerConfig).env?.dev;
  if (devEnv === undefined) throw new Error(`${url.pathname} sem env.dev`);
  return devEnv;
}

describe('apps/api/wrangler.jsonc env.dev', () => {
  const devEnv = readDevEnv(API_CONFIG_URL);

  it('publica o Worker audry-dev em workers.dev, sem preview URLs', () => {
    expect(devEnv.name).toBe('audry-dev');
    expect(devEnv.workers_dev).toBe(true);
    expect(devEnv.preview_urls).toBe(false);
  });

  it('serve app e /api/* na mesma origem (D-12)', () => {
    expect(devEnv.assets?.directory).toBe('../web/dist');
    expect(devEnv.assets?.run_worker_first).toEqual(['/api/*']);
  });

  it('tem APP_ENV dev e ALLOWED_ORIGINS igual ao APP_ORIGIN', () => {
    expect(devEnv.vars?.APP_ENV).toBe('dev');
    expect(devEnv.vars?.ALLOWED_ORIGINS).toBe(devEnv.vars?.APP_ORIGIN);
    expect(devEnv.vars?.SUPABASE_URL).toMatch(/^https:\/\//);
  });

  it('repete o Hyperdrive (sem conexão local) e o Durable Object AUTH_THROTTLE', () => {
    expect(devEnv.hyperdrive?.[0]?.binding).toBe('HYPERDRIVE');
    expect(devEnv.hyperdrive?.[0]?.localConnectionString).toBeUndefined();
    expect(devEnv.durable_objects?.bindings).toEqual([
      { name: 'AUTH_THROTTLE', class_name: 'AuthThrottle' },
    ]);
    expect(devEnv.migrations?.[0]?.new_sqlite_classes).toEqual(['AuthThrottle']);
  });
});

describe('apps/site/wrangler.jsonc', () => {
  const config = parseJsonc(readText(SITE_CONFIG_URL)) as WranglerConfig;

  it('é um Worker só de assets (sem main) servindo ./dist', () => {
    expect(config.main).toBeUndefined();
    expect(config.assets?.directory).toBe('./dist');
  });

  it('tem env.dev audry-site-dev em workers.dev', () => {
    const devEnv = readDevEnv(SITE_CONFIG_URL);

    expect(devEnv.name).toBe('audry-site-dev');
    expect(devEnv.workers_dev).toBe(true);
    expect(devEnv.main).toBeUndefined();
  });
});

describe('nenhum segredo nos wrangler.jsonc', () => {
  it.each([
    ['apps/api/wrangler.jsonc', API_CONFIG_URL],
    ['apps/site/wrangler.jsonc', SITE_CONFIG_URL],
  ])('%s não tem valor com cara de chave', (_name, url) => {
    const text = readText(url);
    for (const pattern of SECRET_LOOKING_PATTERNS) {
      expect(text, `padrão ${pattern} encontrado`).not.toMatch(pattern);
    }
  });

  it('o detector pega uma chave publicável e um base64 longo gerados na hora', () => {
    const fakeBase64 = Buffer.from('x'.repeat(48)).toString('base64');
    const samples = [`sb_${'publishable'}_abc`, fakeBase64];

    for (const sample of samples) {
      expect(SECRET_LOOKING_PATTERNS.some((pattern) => pattern.test(sample))).toBe(true);
    }
  });
});
