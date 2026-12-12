import { describe, expect, it } from 'vitest';
import {
  assertGoogleStart,
  assertNoindex,
  assertRobotsDisallowAll,
  parseRemoteTargets,
} from '../../scripts/smoke-remote.mjs';

const TARGETS = {
  appOrigin: 'https://audry-dev.time-ficticio.workers.dev',
  siteOrigin: 'https://audry-site-dev.time-ficticio.workers.dev',
  supabaseUrl: 'https://abcdefghijklmnopqrst.supabase.co',
};
const FLOW_COOKIE = '__Host-audry-flow=v; Max-Age=600; Path=/; HttpOnly; Secure; SameSite=Lax';

/** Resposta do google/start como o Worker devolve, com Location e cookie ajustáveis. */
function googleStartResponse(redirectTo: string, cookie: string = FLOW_COOKIE): Response {
  const location = new URL(`${TARGETS.supabaseUrl}/auth/v1/authorize`);
  location.searchParams.set('provider', 'google');
  location.searchParams.set('redirect_to', redirectTo);
  const headers = new Headers({ location: location.toString() });
  headers.append('set-cookie', cookie);
  return new Response(null, { status: 302, headers });
}

describe('parseRemoteTargets', () => {
  it('lê --app, --site e --supabase como origens https', () => {
    const argv = ['--app', `${TARGETS.appOrigin}/`, '--site', TARGETS.siteOrigin];
    argv.push('--supabase', TARGETS.supabaseUrl);

    expect(parseRemoteTargets(argv, () => '')).toEqual(TARGETS);
  });

  it('recusa URL http e argumento faltando', () => {
    expect(() => parseRemoteTargets(['--app', 'http://x.dev'], () => '')).toThrow(/--app inválido/);
    expect(() => parseRemoteTargets(['--app', TARGETS.appOrigin], () => '')).toThrow(/faltam/);
  });

  it('--from-config recusa o env.dev ainda com valores de exemplo', () => {
    const config = JSON.stringify({
      env: {
        dev: {
          hyperdrive: [{ id: '0'.repeat(32) }],
          vars: {
            APP_ORIGIN: 'https://audry-dev.SUBDOMINIO.workers.dev',
            ALLOWED_ORIGINS: 'https://audry-dev.SUBDOMINIO.workers.dev',
            SUPABASE_URL: 'https://REF.supabase.co',
          },
        },
      },
    });

    expect(() => parseRemoteTargets(['--from-config'], () => config)).toThrow(/SUBDOMINIO/);
  });
});

describe('assertGoogleStart', () => {
  it('aceita o 302 para o authorize com redirect_to no callback do APP_ORIGIN', () => {
    const response = googleStartResponse(`${TARGETS.appOrigin}/api/v1/auth/callback`);

    expect(() => assertGoogleStart(response, TARGETS)).not.toThrow();
  });

  it('recusa redirect_to apontando para outra origem', () => {
    const response = googleStartResponse('https://evil.example/api/v1/auth/callback');

    expect(() => assertGoogleStart(response, TARGETS)).toThrow(/redirect_to/);
  });

  it('recusa cookie de fluxo sem SameSite=Lax', () => {
    const cookie = '__Host-audry-flow=v; Path=/; HttpOnly; Secure; SameSite=Strict';
    const response = googleStartResponse(`${TARGETS.appOrigin}/api/v1/auth/callback`, cookie);

    expect(() => assertGoogleStart(response, TARGETS)).toThrow(/samesite=lax/);
  });
});

describe('assertNoindex e assertRobotsDisallowAll', () => {
  it('aceita noindex e Disallow: /', () => {
    expect(() => assertNoindex('noindex, nofollow')).not.toThrow();
    expect(() => assertRobotsDisallowAll('User-agent: *\nDisallow: /\n')).not.toThrow();
  });

  it('recusa site indexável', () => {
    expect(() => assertNoindex(null)).toThrow(/noindex/);
    expect(() => assertRobotsDisallowAll('User-agent: *\nAllow: /\n')).toThrow(/Disallow/);
  });
});
