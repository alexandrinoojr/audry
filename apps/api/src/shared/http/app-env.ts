import type { Config } from '../config';

/** Tipos do contexto Hono da API: bindings do Worker e variáveis por requisição. */
export type AppEnv = {
  Bindings: Cloudflare.Env;
  Variables: {
    config: Config;
    traceId: string;
  };
};
