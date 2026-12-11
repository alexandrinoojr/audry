import { describe, expect, it } from 'vitest';
import { decodeBase64Url, encodeBase64Url } from '../src/shared/security/base64url';
import { createCsrfToken, verifyCsrfToken } from '../src/shared/security/csrf-token';

const KEY = 'chave-csrf-de-teste-'.padEnd(48, 'x');
const SESSION_A = '22222222-2222-4222-8222-222222222222';
const SESSION_B = '44444444-4444-4444-8444-444444444444';

describe('createCsrfToken / verifyCsrfToken', () => {
  it('o token da sessão confere com a mesma sessão e a mesma chave', async () => {
    const token = await createCsrfToken(SESSION_A, KEY);

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(await verifyCsrfToken(SESSION_A, token, KEY)).toBe(true);
  });

  it('é determinístico por sessão (o front pode pedir de novo ao /me)', async () => {
    expect(await createCsrfToken(SESSION_A, KEY)).toBe(await createCsrfToken(SESSION_A, KEY));
  });

  it('não vale para outra sessão nem com outra chave', async () => {
    const token = await createCsrfToken(SESSION_A, KEY);

    expect(await verifyCsrfToken(SESSION_B, token, KEY)).toBe(false);
    expect(await verifyCsrfToken(SESSION_A, token, `${KEY}y`)).toBe(false);
  });

  it.each(['', 'a', 'não-base64!', 'x'.repeat(43)])(
    'recusa token malformado "%s"',
    async (token) => {
      expect(await verifyCsrfToken(SESSION_A, token, KEY)).toBe(false);
    },
  );
});

describe('base64url', () => {
  it('codifica sem padding e com o alfabeto de URL, e volta igual', () => {
    const bytes = new Uint8Array([251, 255, 191, 0, 1]);
    const text = encodeBase64Url(bytes);

    expect(text).toBe('-_-_AAE');
    expect(decodeBase64Url(text)).toEqual(bytes);
  });

  it('devolve null para texto fora do alfabeto ou com tamanho impossível', () => {
    expect(decodeBase64Url('a+b/')).toBeNull();
    expect(decodeBase64Url('abcde')).toBeNull();
  });
});
