import { z } from 'zod';

/**
 * Variáveis obrigatórias do Worker (FUND-04). `z.object`, e não `z.strictObject`, porque o
 * `env` do Worker também traz bindings (ASSETS, HYPERDRIVE, ...), que não são configuração.
 */
export const ConfigSchema = z.object({
  APP_ENV: z.enum(['local', 'dev', 'production']),
  APP_ORIGIN: z.url(),
  ALLOWED_ORIGINS: z.string().min(1),
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  CSRF_SIGNING_KEY: z.string().min(32),
  COOKIE_SIGNING_KEY: z.string().min(32),
  RATE_LIMIT_PEPPER: z.string().min(32),
});

type RawConfig = z.infer<typeof ConfigSchema>;

/** Configuração já validada; `allowedOrigins` vem separada e normalizada por `URL.origin`. */
export type Config = Omit<RawConfig, 'ALLOWED_ORIGINS'> & {
  readonly allowedOrigins: readonly string[];
};

/** Resultado da carga: o inválido traz só os NOMES das chaves, nunca os valores. */
export type ConfigResult =
  | { readonly ok: true; readonly config: Config }
  | { readonly ok: false; readonly invalidKeys: readonly string[] };

export interface ConfigLoader {
  load(env: unknown): ConfigResult;
}

/**
 * Converte "a,b" em origens normalizadas. Devolve null se alguma entrada não for URL.
 * Exemplo: parseOriginList('http://localhost:8787/, http://a.test') → ['http://localhost:8787', 'http://a.test']
 */
export function parseOriginList(rawList: string): string[] | null {
  const entries = rawList
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  if (entries.length === 0) return null;
  const origins = entries.map((entry) => (URL.canParse(entry) ? new URL(entry).origin : null));
  return origins.every((origin) => origin !== null) ? origins : null;
}

/** Valida o env do Worker sem lançar. Exemplo: parseConfig(env).ok === true */
export function parseConfig(env: unknown): ConfigResult {
  const parsed = ConfigSchema.safeParse(env);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((issue) => String(issue.path[0] ?? '(env)'));
    return { ok: false, invalidKeys: [...new Set(keys)].sort() };
  }
  const { ALLOWED_ORIGINS, ...rest } = parsed.data;
  const allowedOrigins = parseOriginList(ALLOWED_ORIGINS);
  if (allowedOrigins === null) return { ok: false, invalidKeys: ['ALLOWED_ORIGINS'] };
  return { ok: true, config: { ...rest, allowedOrigins } };
}

/**
 * Carregador com cache por isolate: o env do Worker não muda durante a vida do isolate.
 * Exemplo: const loader = createConfigLoader(); loader.load(env)
 */
export function createConfigLoader(): ConfigLoader {
  let cached: ConfigResult | undefined;
  return {
    load(env: unknown): ConfigResult {
      cached ??= parseConfig(env);
      return cached;
    },
  };
}
