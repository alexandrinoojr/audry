/**
 * Env de teste do Worker. Valores obviamente fictícios e de baixa entropia (nada parecido com
 * segredo real, para o gitleaks não confundir). Exemplo: app.request('/api/v1/health', {}, buildValidTestEnv())
 */
export type TestEnv = Record<string, string>;

export const REQUIRED_CONFIG_KEYS = [
  'APP_ENV',
  'APP_ORIGIN',
  'ALLOWED_ORIGINS',
  'SUPABASE_URL',
  'SUPABASE_PUBLISHABLE_KEY',
  'CSRF_SIGNING_KEY',
  'COOKIE_SIGNING_KEY',
  'RATE_LIMIT_PEPPER',
] as const;

export type RequiredConfigKey = (typeof REQUIRED_CONFIG_KEYS)[number];

export function buildValidTestEnv(): TestEnv {
  return {
    APP_ENV: 'local',
    APP_ORIGIN: 'http://localhost:8787',
    ALLOWED_ORIGINS: 'http://localhost:8787,http://localhost:5173',
    SUPABASE_URL: 'http://127.0.0.1:54321',
    SUPABASE_PUBLISHABLE_KEY: 'test-publishable-key-'.padEnd(40, 'x'),
    CSRF_SIGNING_KEY: 'test-csrf-key-'.padEnd(40, 'x'),
    COOKIE_SIGNING_KEY: 'test-cookie-key-'.padEnd(40, 'x'),
    RATE_LIMIT_PEPPER: 'test-pepper-'.padEnd(40, 'x'),
  };
}

/** Cópia do env sem uma chave. Exemplo: withoutKey(buildValidTestEnv(), 'CSRF_SIGNING_KEY') */
export function withoutKey(env: TestEnv, key: RequiredConfigKey): TestEnv {
  const copy = { ...env };
  delete copy[key];
  return copy;
}
