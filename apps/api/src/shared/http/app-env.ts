import type { VerifiedAccessToken } from '../../modules/auth/application/token-verifier';
import type { Config } from '../config';
import type { RequestServices } from './request-services';

/**
 * Sessão validada por `requireSession` (JWT por JWKS + sessão ativa no banco): identidade do
 * token (id, sessão, e-mail e, se houver, nome e foto). O access token fica só em memória, para o
 * logout repassá-lo ao GoTrue; nunca vai para log nem corpo de resposta.
 */
export type AuthenticatedSession = VerifiedAccessToken & {
  readonly accessToken: string;
};

/** Tipos do contexto Hono da API: bindings do Worker e variáveis por requisição. */
export type AppEnv = {
  Bindings: Cloudflare.Env;
  Variables: {
    config: Config;
    traceId: string;
    services: RequestServices;
    session: AuthenticatedSession;
  };
};
