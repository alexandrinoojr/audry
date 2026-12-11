/**
 * Ambiente de build da landing, lido uma vez das variáveis PUBLIC_* do processo.
 * Falha fechado: em `dev` e `production` as URLs públicas são obrigatórias e em `https:`,
 * senão o build para com a variável e o formato esperado na mensagem.
 *
 * @example
 * parseSiteBuildEnv({}); // { siteEnv: 'local', siteUrl: 'http://localhost:4321', appUrl: 'http://localhost:8787' }
 */
export type SiteEnvName = 'local' | 'dev' | 'production';

export interface SiteBuildEnv {
  readonly siteEnv: SiteEnvName;
  readonly siteUrl: string;
  readonly appUrl: string;
}

export type RawSiteEnv = Readonly<Record<string, string | undefined>>;

const LOCAL_BUILD_ENV: SiteBuildEnv = {
  siteEnv: 'local',
  siteUrl: 'http://localhost:4321',
  appUrl: 'http://localhost:8787',
};

const HOSTED_ENV_NAMES: readonly SiteEnvName[] = ['dev', 'production'];

export function parseSiteBuildEnv(env: RawSiteEnv): SiteBuildEnv {
  const rawEnvName = env.PUBLIC_SITE_ENV;
  if (rawEnvName === undefined || rawEnvName === '' || rawEnvName === 'local') {
    return LOCAL_BUILD_ENV;
  }
  const siteEnv = HOSTED_ENV_NAMES.find((name) => name === rawEnvName);
  if (siteEnv === undefined) {
    throw new Error(
      `PUBLIC_SITE_ENV inválido: "${rawEnvName}". Esperado "local", "dev" ou "production".`,
    );
  }
  return {
    siteEnv,
    siteUrl: readHttpsOrigin(env, 'PUBLIC_SITE_URL'),
    appUrl: readHttpsOrigin(env, 'PUBLIC_APP_URL'),
  };
}

function readHttpsOrigin(env: RawSiteEnv, name: string): string {
  const raw = env[name] ?? '';
  const parsed = URL.parse(raw);
  if (parsed === null || parsed.protocol !== 'https:') {
    throw new Error(
      `${name} inválida: "${raw}". Esperado uma URL https sem barra no fim, ex.: https://app.exemplo.com.br.`,
    );
  }
  return parsed.origin;
}
