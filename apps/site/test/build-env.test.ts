import { describe, expect, it } from 'vitest';
import { parseSiteBuildEnv } from '../src/build-env.ts';

const HOSTED_URLS = {
  PUBLIC_SITE_URL: 'https://dev.audry.example',
  PUBLIC_APP_URL: 'https://app.dev.audry.example',
};

describe('parseSiteBuildEnv', () => {
  it('sem PUBLIC_SITE_ENV devolve o ambiente local com as portas do dev', () => {
    expect(parseSiteBuildEnv({})).toEqual({
      siteEnv: 'local',
      siteUrl: 'http://localhost:4321',
      appUrl: 'http://localhost:8787',
    });
  });

  it('em dev com URLs https devolve as origens sem barra no fim', () => {
    const env = parseSiteBuildEnv({
      PUBLIC_SITE_ENV: 'dev',
      PUBLIC_SITE_URL: 'https://dev.audry.example/',
      PUBLIC_APP_URL: HOSTED_URLS.PUBLIC_APP_URL,
    });
    expect(env).toEqual({
      siteEnv: 'dev',
      siteUrl: 'https://dev.audry.example',
      appUrl: 'https://app.dev.audry.example',
    });
  });

  it('em dev com PUBLIC_APP_URL em http falha citando a variável', () => {
    const env = { ...HOSTED_URLS, PUBLIC_SITE_ENV: 'dev', PUBLIC_APP_URL: 'http://app.example' };
    expect(() => parseSiteBuildEnv(env)).toThrow(/PUBLIC_APP_URL/);
  });

  it('em production sem PUBLIC_SITE_URL falha fechado', () => {
    const env = { PUBLIC_SITE_ENV: 'production', PUBLIC_APP_URL: HOSTED_URLS.PUBLIC_APP_URL };
    expect(() => parseSiteBuildEnv(env)).toThrow(/PUBLIC_SITE_URL/);
  });

  it('recusa um nome de ambiente desconhecido', () => {
    expect(() => parseSiteBuildEnv({ ...HOSTED_URLS, PUBLIC_SITE_ENV: 'staging' })).toThrow(
      /PUBLIC_SITE_ENV inválido: "staging"/,
    );
  });
});
