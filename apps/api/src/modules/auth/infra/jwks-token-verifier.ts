import { createRemoteJWKSet, customFetch, errors, type JWTPayload, jwtVerify } from 'jose';
import { z } from 'zod';
import type { FetchLike } from '../../../shared/http/fetch-like';
import {
  TokenVerificationError,
  type TokenVerifier,
  type VerifiedAccessToken,
} from '../application/token-verifier';
import { readProfileClaims } from '../domain/profile-claims';

export type JwksTokenVerifierOptions = {
  readonly supabaseUrl: string;
  /** Só para testes (FakeFetch servindo a chave de teste); o Worker usa o fetch padrão do jose. */
  readonly fetchImpl?: FetchLike;
};

// Algoritmo fixo no servidor (skill seguranca §2.1.3): HS256, `none` e troca de algoritmo caem.
// O stack local da CLI 3.6 já assina com ES256 (spike da plan 01-06), igual ao hospedado.
const ACCEPTED_ALGORITHMS = ['ES256'];
const SUPABASE_AUDIENCE = 'authenticated';
// Espera entre recargas do JWKS quando chega um `kid` desconhecido (evita martelar o Supabase).
const JWKS_COOLDOWN_MS = 30_000;

const AccessTokenClaimsSchema = z.object({
  sub: z.uuid(),
  session_id: z.uuid(),
  email: z.string().min(3).max(320),
});

/**
 * Verificador do access token do Supabase Auth por JWKS: assinatura ES256, `iss` igual a
 * `${SUPABASE_URL}/auth/v1`, `aud` = authenticated, `exp`, e `sub`/`session_id` em formato UUID.
 * Crie UM por isolate (o JWKS fica em cache dentro dele).
 * Exemplo: const verifier = createJwksTokenVerifier({ supabaseUrl: config.SUPABASE_URL });
 */
export function createJwksTokenVerifier(options: JwksTokenVerifierOptions): TokenVerifier {
  const jwksUrl = new URL(`${options.supabaseUrl}/auth/v1/.well-known/jwks.json`);
  const jwks = createRemoteJWKSet(jwksUrl, {
    cooldownDuration: JWKS_COOLDOWN_MS,
    ...(options.fetchImpl === undefined ? {} : { [customFetch]: options.fetchImpl }),
  });
  const verifyOptions = {
    algorithms: ACCEPTED_ALGORITHMS,
    issuer: `${options.supabaseUrl}/auth/v1`,
    audience: SUPABASE_AUDIENCE,
  };
  return {
    async verify(accessToken) {
      const payload = await jwtVerify(accessToken, jwks, verifyOptions).then(
        (result) => result.payload,
        (error: unknown) => Promise.reject(toVerificationError(error)),
      );
      return toVerifiedAccessToken(payload);
    },
  };
}

function toVerificationError(error: unknown): TokenVerificationError {
  if (error instanceof errors.JWTExpired) {
    return new TokenVerificationError('expired', 'access token past exp; expected a fresh token');
  }
  const reason = error instanceof errors.JOSEError ? error.code : 'unknown';
  return new TokenVerificationError('invalid', `access token rejected (${reason})`);
}

function toVerifiedAccessToken(payload: JWTPayload): VerifiedAccessToken {
  const parsed = AccessTokenClaimsSchema.safeParse(payload);
  if (!parsed.success) {
    const claims = parsed.error.issues.map((issue) => String(issue.path[0])).join(',');
    throw new TokenVerificationError(
      'invalid',
      `claims ${claims} invalid; expected sub and session_id UUIDs and email`,
    );
  }
  const { sub, session_id, email } = parsed.data;
  // Nome e foto só do JWT verificado (nunca do corpo da requisição), já filtrados.
  return { userId: sub, sessionId: session_id, email, ...readProfileClaims(payload.user_metadata) };
}
