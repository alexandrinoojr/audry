import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// O _headers é servido pela camada de Static Assets do Worker (FUND-05). Repetir um header em
// duas regras concatena os valores com vírgula, por isso Cache-Control só pode estar em /assets/*.
const HEADERS_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', '_headers');

const EXPECTED_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://lh3.googleusercontent.com; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

type HeaderRule = { readonly path: string; readonly headers: Map<string, string> };

/** Lê o formato do _headers: linha sem recuo = caminho; linha recuada = "Nome: valor". */
function parseHeadersFile(text: string): HeaderRule[] {
  const rules: HeaderRule[] = [];
  for (const line of text.split(/\r?\n/).filter((entry) => entry.trim().length > 0)) {
    const current = rules.at(-1);
    if (!/^\s/.test(line)) rules.push({ path: line.trim(), headers: new Map() });
    else if (current !== undefined) {
      const separator = line.indexOf(':');
      current.headers.set(
        line.slice(0, separator).trim().toLowerCase(),
        line.slice(separator + 1).trim(),
      );
    }
  }
  return rules;
}

function readRules(): HeaderRule[] {
  return parseHeadersFile(readFileSync(HEADERS_PATH, 'utf8'));
}

function ruleFor(path: string): HeaderRule {
  const rule = readRules().find((entry) => entry.path === path);
  if (rule === undefined) throw new Error(`regra ${path} ausente em ${HEADERS_PATH}`);
  return rule;
}

describe('apps/web/public/_headers', () => {
  it('a regra /* tem a CSP exata da skill seguranca', () => {
    expect(ruleFor('/*').headers.get('content-security-policy')).toBe(EXPECTED_CSP);
  });

  it('a regra /* tem HSTS, nosniff, DENY, Referrer, Permissions, COOP e CORP', () => {
    const headers = ruleFor('/*').headers;

    expect(headers.get('strict-transport-security')).toBe('max-age=31536000; includeSubDomains');
    expect(headers.get('x-content-type-options')).toBe('nosniff');
    expect(headers.get('x-frame-options')).toBe('DENY');
    expect(headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(headers.get('permissions-policy')).toBe(
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    );
    expect(headers.get('cross-origin-opener-policy')).toBe('same-origin');
    expect(headers.get('cross-origin-resource-policy')).toBe('same-origin');
  });

  it('Cache-Control só aparece na regra /assets/*', () => {
    const withCache = readRules().filter((rule) => rule.headers.has('cache-control'));

    expect(withCache.map((rule) => rule.path)).toEqual(['/assets/*']);
    expect(ruleFor('/assets/*').headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable',
    );
  });

  it('nenhuma regra libera unsafe-inline nem unsafe-eval', () => {
    const text = readFileSync(HEADERS_PATH, 'utf8');

    expect(text).not.toContain('unsafe-inline');
    expect(text).not.toContain('unsafe-eval');
  });
});

describe('parseHeadersFile', () => {
  it('agrupa headers recuados sob o caminho anterior', () => {
    const rules = parseHeadersFile('/a\n  X-Test: 1\n/b\n  X-Other: 2\n');

    expect(rules.map((rule) => [rule.path, [...rule.headers]])).toEqual([
      ['/a', [['x-test', '1']]],
      ['/b', [['x-other', '2']]],
    ]);
  });
});
