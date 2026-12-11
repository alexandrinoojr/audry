import { describe, expect, it } from 'vitest';
import { toSafeNextPath } from '../src/lib/safe-next-path';

describe('toSafeNextPath (mesma regra do Worker)', () => {
  it.each([
    ['/', '/'],
    ['/minha-loja', '/minha-loja'],
    ['/cadastro/2?x=1', '/cadastro/2?x=1'],
  ])('aceita o caminho interno %s', (raw, expected) => {
    expect(toSafeNextPath(raw)).toBe(expected);
  });

  it.each([
    '//evil.com',
    '/\\evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    'minha-loja',
    '/a\nb',
    `/${'a'.repeat(200)}`,
  ])('recusa %s e devolve /', (raw) => {
    expect(toSafeNextPath(raw)).toBe('/');
  });

  it('sem next devolve /', () => {
    expect(toSafeNextPath(null)).toBe('/');
    expect(toSafeNextPath(undefined)).toBe('/');
  });
});
