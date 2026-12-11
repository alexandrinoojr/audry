import { describe, expect, it } from 'vitest';
import {
  assertCookiesCleared,
  assertSessionCookie,
  clientHeaders,
  findSetCookie,
  smokeEmail,
  smokeIp,
  webHeaders,
} from '../../scripts/smoke/flows/auth.mjs';

const ACCESS_SET_COOKIE =
  '__Host-audry-at=x; Max-Age=900; Path=/; HttpOnly; Secure; SameSite=Strict';

function responseWithCookies(cookies: string[]): Response {
  const headers = new Headers();
  for (const cookie of cookies) headers.append('set-cookie', cookie);
  return new Response(null, { status: 204, headers });
}

describe('helpers do fluxo auth do smoke', () => {
  it('webHeaders manda Origin do app, X-Audry-Client, IP da execução e JSON, e aceita extras', () => {
    const headers = webHeaders({ 'x-csrf-token': 't' });

    expect(headers).toEqual({
      origin: 'http://localhost:8787',
      'x-audry-client': 'web',
      'cf-connecting-ip': clientHeaders()['cf-connecting-ip'],
      'content-type': 'application/json',
      'x-csrf-token': 't',
    });
    expect(headers['cf-connecting-ip']).toMatch(/^198\.1[89]\.\d{1,3}\.\d{1,3}$/);
  });

  it('clientHeaders não manda content-type e deixa trocar o IP', () => {
    expect(clientHeaders()).not.toHaveProperty('content-type');
    expect(clientHeaders({ 'cf-connecting-ip': '198.18.0.1' })['cf-connecting-ip']).toBe(
      '198.18.0.1',
    );
  });

  it('smokeIp gera IP da faixa de teste 198.18.0.0/15', () => {
    const octets = smokeIp().split('.').map(Number);

    expect(octets.slice(0, 2)).toEqual([198, 18]);
    expect(octets[2]).toBeLessThan(256);
    expect(octets[3]).toBeGreaterThan(0);
    expect(octets[3]).toBeLessThan(255);
  });

  it('smokeEmail gera endereço fictício de example.com com o rótulo', () => {
    expect(smokeEmail('login')).toMatch(/^smoke\+\d+-login@example\.com$/);
  });

  it('findSetCookie acha pelo nome exato', () => {
    const response = responseWithCookies([ACCESS_SET_COOKIE]);

    expect(findSetCookie(response, '__Host-audry-at')).toBe(ACCESS_SET_COOKIE);
    expect(findSetCookie(response, '__Secure-audry-rt')).toBeNull();
  });

  it('assertSessionCookie aceita as flags certas e recusa Domain ou falta de HttpOnly', () => {
    expect(() => assertSessionCookie(ACCESS_SET_COOKIE, '__Host-audry-at', '/')).not.toThrow();
    expect(() =>
      assertSessionCookie(`${ACCESS_SET_COOKIE}; Domain=example.com`, '__Host-audry-at', '/'),
    ).toThrow(/Domain/);
    expect(() =>
      assertSessionCookie(ACCESS_SET_COOKIE.replace('; HttpOnly', ''), '__Host-audry-at', '/'),
    ).toThrow(/httponly/);
  });

  it('assertCookiesCleared exige Max-Age=0 nos dois cookies', () => {
    const cleared = responseWithCookies([
      '__Host-audry-at=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Strict',
      '__Secure-audry-rt=; Max-Age=0; Path=/api/v1/auth/refresh; HttpOnly; Secure; SameSite=Strict',
    ]);

    expect(() => assertCookiesCleared(cleared)).not.toThrow();
    expect(() => assertCookiesCleared(responseWithCookies([ACCESS_SET_COOKIE]))).toThrow(
      /não foi apagado/,
    );
  });
});
