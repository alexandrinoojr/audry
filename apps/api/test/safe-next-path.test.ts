import { describe, expect, it } from 'vitest';
import { toSafeNextPath } from '../src/modules/auth/domain/safe-next-path';

describe('toSafeNextPath (T-01-26, skill seguranca §5.2)', () => {
  it.each(['/cadastro/1', '/minha-loja#plano', '/minha-loja?aba=plano', '/'])(
    'aceita %s',
    (path) => {
      expect(toSafeNextPath(path)).toBe(path);
    },
  );

  it.each([
    ['//evil.com', 'protocol-relative'],
    ['/\\evil.com', 'barra invertida'],
    ['https://evil.com', 'URL absoluta'],
    ['javascript:alert(1)', 'esquema'],
    ['', 'vazio'],
    ['cadastro/1', 'sem barra inicial'],
    ['/cadastro\n/1', 'quebra de linha'],
    ['/\t/evil.com', 'tab'],
    ['/a\u0000b', 'caractere nulo'],
    [`/${'a'.repeat(200)}`, 'mais de 200 caracteres'],
  ])('recusa %j (%s) e devolve /', (raw) => {
    expect(toSafeNextPath(raw)).toBe('/');
  });

  it('sem valor devolve /', () => {
    expect(toSafeNextPath(undefined)).toBe('/');
  });
});
