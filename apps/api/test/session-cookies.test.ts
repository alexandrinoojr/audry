import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { normalizeEmail } from '../src/modules/auth/domain/normalize-email';
import {
  clearSessionCookies,
  readAccessCookie,
  readRefreshCookie,
  writeSessionCookies,
} from '../src/modules/auth/domain/session-cookies';

const TOKENS = { accessToken: 'at-1', refreshToken: 'rt-1', expiresInSeconds: 900 };

/** App mínimo que só grava, apaga ou lê os cookies, para olhar o Set-Cookie cru. */
function buildCookieApp(): Hono {
  const app = new Hono();
  app.get('/write', (c) => {
    writeSessionCookies(c, TOKENS);
    return c.body(null, 204);
  });
  app.get('/clear', (c) => {
    clearSessionCookies(c);
    return c.body(null, 204);
  });
  app.get('/read', (c) =>
    c.json({ access: readAccessCookie(c) ?? null, refresh: readRefreshCookie(c) ?? null }),
  );
  return app;
}

async function setCookies(path: string): Promise<string[]> {
  return (await buildCookieApp().request(path)).headers.getSetCookie();
}

function attributesOf(header: string | undefined): string[] {
  return (header ?? '').split(';').map((part) => part.trim().toLowerCase());
}

describe('cookies de sessão (T-01-17, Pitfall 2)', () => {
  it('access: __Host-, HttpOnly, Secure, Strict, Path=/, 900 s, sem Domain', async () => {
    const [access] = await setCookies('/write');
    const attributes = attributesOf(access);

    expect(access?.startsWith('__Host-audry-at=at-1;')).toBe(true);
    expect(attributes).toEqual(
      expect.arrayContaining(['httponly', 'secure', 'samesite=strict', 'path=/', 'max-age=900']),
    );
    expect(attributes.some((attr) => attr.startsWith('domain='))).toBe(false);
  });

  it('refresh: __Secure-, HttpOnly, Secure, Strict, Path do refresh, 30 dias, sem Domain', async () => {
    const [, refresh] = await setCookies('/write');
    const attributes = attributesOf(refresh);

    expect(refresh?.startsWith('__Secure-audry-rt=rt-1;')).toBe(true);
    expect(attributes).toEqual(
      expect.arrayContaining([
        'httponly',
        'secure',
        'samesite=strict',
        'path=/api/v1/auth/refresh',
        'max-age=2592000',
      ]),
    );
    expect(attributes.some((attr) => attr.startsWith('domain='))).toBe(false);
  });

  it('apagar repete prefixo e Path, com Max-Age=0', async () => {
    const [access, refresh] = await setCookies('/clear');

    expect(access).toMatch(/^__Host-audry-at=;/);
    expect(attributesOf(access)).toEqual(expect.arrayContaining(['max-age=0', 'path=/']));
    expect(refresh).toMatch(/^__Secure-audry-rt=;/);
    expect(attributesOf(refresh)).toEqual(
      expect.arrayContaining(['max-age=0', 'path=/api/v1/auth/refresh']),
    );
  });

  it('lê só os nomes com prefixo; vazio conta como ausente', async () => {
    const app = buildCookieApp();
    const prefixed = await app.request('/read', {
      headers: { cookie: '__Host-audry-at=at-1; __Secure-audry-rt=rt-1' },
    });
    const unprefixed = await app.request('/read', {
      headers: { cookie: 'audry-at=at-1; __Secure-audry-rt=' },
    });

    expect(await prefixed.json()).toEqual({ access: 'at-1', refresh: 'rt-1' });
    expect(await unprefixed.json()).toEqual({ access: null, refresh: null });
  });
});

describe('normalizeEmail', () => {
  it('tira espaços e passa para minúsculas, sem mexer nos pontos', () => {
    expect(normalizeEmail('  Dono.Loja@Gmail.COM ')).toBe('dono.loja@gmail.com');
  });
});
