import { describe, expect, it } from 'vitest';
import {
  deriveSiteOrigin,
  extractDevTargets,
  findExampleValues,
  findMalformedValues,
  parseJsonc,
  readDevTargets,
  stripJsonComments,
  ZERO_HYPERDRIVE_ID,
} from '../../scripts/lib/dev-targets.mjs';

type DevValues = {
  appOrigin: string;
  supabaseUrl: string;
  hyperdriveId: string;
  allowedOrigins?: string;
};

const EXAMPLE_VALUES: DevValues = {
  appOrigin: 'https://audry-dev.SUBDOMINIO.workers.dev',
  supabaseUrl: 'https://REF.supabase.co',
  hyperdriveId: ZERO_HYPERDRIVE_ID,
};

// Valores fictícios bem formados (não são de conta nenhuma).
const REAL_VALUES: DevValues = {
  appOrigin: 'https://audry-dev.time-ficticio.workers.dev',
  supabaseUrl: 'https://abcdefghijklmnopqrst.supabase.co',
  hyperdriveId: '0123456789abcdef0123456789abcdef',
};

/** Monta um wrangler.jsonc mínimo, com comentários, para o env.dev com os valores dados. */
function apiConfigText(values: DevValues): string {
  const devEnv = {
    name: 'audry-dev',
    hyperdrive: [{ binding: 'HYPERDRIVE', id: values.hyperdriveId }],
    vars: {
      APP_ENV: 'dev',
      APP_ORIGIN: values.appOrigin,
      ALLOWED_ORIGINS: values.allowedOrigins ?? values.appOrigin,
      SUPABASE_URL: values.supabaseUrl,
    },
  };
  return `{\n  // comentário de linha\n  /* bloco */ "name": "audry",\n  "env": { "dev": ${JSON.stringify(devEnv)} }\n}`;
}

describe('stripJsonComments / parseJsonc', () => {
  it('remove comentários de linha e de bloco e preserva // dentro de strings', () => {
    const text = '{\n  // nota\n  "url": "https://x.dev", /* outro */ "n": 1\n}';

    expect(parseJsonc(text)).toEqual({ url: 'https://x.dev', n: 1 });
  });

  it('preserva aspas escapadas dentro de strings', () => {
    expect(parseJsonc('{ "a": "diz \\"oi\\" // não é comentário" }')).toEqual({
      a: 'diz "oi" // não é comentário',
    });
  });

  it('lança quando um comentário de bloco não fecha', () => {
    expect(() => stripJsonComments('{ /* aberto ')).toThrow(/sem fechamento/);
  });
});

describe('deriveSiteOrigin', () => {
  it('troca audry-dev por audry-site-dev no mesmo subdomínio', () => {
    expect(deriveSiteOrigin('https://audry-dev.time.workers.dev')).toBe(
      'https://audry-site-dev.time.workers.dev',
    );
  });
});

describe('extractDevTargets', () => {
  it('lança quando o wrangler.jsonc não tem env.dev', () => {
    expect(() => extractDevTargets({ name: 'audry' })).toThrow(/env\.dev/);
  });
});

describe('findExampleValues e findMalformedValues', () => {
  it('lista os três valores de exemplo', () => {
    const targets = extractDevTargets(parseJsonc(apiConfigText(EXAMPLE_VALUES)));

    expect(findExampleValues(targets)).toHaveLength(3);
    expect(findMalformedValues(targets)).toEqual([]);
  });

  it('acusa ALLOWED_ORIGINS diferente do APP_ORIGIN', () => {
    const values = { ...REAL_VALUES, allowedOrigins: 'https://outro.workers.dev' };
    const targets = extractDevTargets(parseJsonc(apiConfigText(values)));

    expect(findMalformedValues(targets).join(' ')).toMatch(/ALLOWED_ORIGINS/);
  });
});

describe('readDevTargets', () => {
  it('recusa os valores de exemplo listando SUBDOMINIO, REF e o id zerado', () => {
    const run = () => readDevTargets(apiConfigText(EXAMPLE_VALUES));

    expect(run).toThrow(/SUBDOMINIO/);
    expect(run).toThrow(/REF/);
    expect(run).toThrow(new RegExp(ZERO_HYPERDRIVE_ID));
  });

  it('com allowExamples (dry-run) aceita os exemplos e deriva o site', () => {
    const targets = readDevTargets(apiConfigText(EXAMPLE_VALUES), { allowExamples: true });

    expect(targets.siteOrigin).toBe('https://audry-site-dev.SUBDOMINIO.workers.dev');
  });

  it('aceita valores bem formados', () => {
    expect(readDevTargets(apiConfigText(REAL_VALUES))).toEqual({
      appOrigin: REAL_VALUES.appOrigin,
      siteOrigin: 'https://audry-site-dev.time-ficticio.workers.dev',
      supabaseUrl: REAL_VALUES.supabaseUrl,
      allowedOrigins: REAL_VALUES.appOrigin,
      hyperdriveId: REAL_VALUES.hyperdriveId,
    });
  });

  it.each([
    ['APP_ORIGIN', { appOrigin: 'http://audry-dev.time.workers.dev' }],
    ['APP_ORIGIN', { appOrigin: 'https://outro.time.workers.dev' }],
    ['SUPABASE_URL', { supabaseUrl: 'https://abcdefghijklmnopqrst.supabase.co/' }],
    ['id do Hyperdrive', { hyperdriveId: 'nao-hex' }],
  ])('recusa %s mal formado mesmo com allowExamples', (field, override) => {
    const values = { ...REAL_VALUES, ...override };

    expect(() => readDevTargets(apiConfigText(values), { allowExamples: true })).toThrow(
      new RegExp(`${field} mal formado`),
    );
  });
});
