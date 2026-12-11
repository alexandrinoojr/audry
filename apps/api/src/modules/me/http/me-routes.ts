import { type MeResponse, MeResponseSchema } from '@audry/contracts/me';
import { type Context, Hono } from 'hono';
import type { AppEnv, AuthenticatedSession } from '../../../shared/http/app-env';
import { requireSession } from '../../../shared/http/require-session';
import { createCsrfToken } from '../../../shared/security/csrf-token';

/**
 * `GET /api/v1/me`: usuário da sessão, loja resumida (ou null) e o token CSRF ligado ao
 * session_id. Sem sessão válida, 401 (requireSession).
 * Exemplo: app.route('/api/v1', createMeRoutes())
 */
export function createMeRoutes(): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.get('/me', requireSession, (c) => handleReadMe(c));
  return routes;
}

// O corpo passa pelo schema strict do contrato: campo fora da allowlist vira erro, nunca vaza.
async function handleReadMe(c: Context<AppEnv>): Promise<Response> {
  const { userId, sessionId } = c.var.session;
  const snapshot = await c.var.services.meReader.readMe(userId);
  const csrfToken = await createCsrfToken(sessionId, c.var.config.CSRF_SIGNING_KEY);
  const body = MeResponseSchema.parse({
    user: buildMeUser(c.var.session),
    store: snapshot.store,
    nextStep: snapshot.nextStep,
    csrfToken,
  });
  return c.json(body, 200);
}

// Nome e foto só entram quando existem (o verificador já filtrou o host da foto).
function buildMeUser(session: AuthenticatedSession): MeResponse['user'] {
  return {
    id: session.userId,
    email: session.email,
    ...(session.fullName === undefined ? {} : { fullName: session.fullName }),
    ...(session.avatarUrl === undefined ? {} : { avatarUrl: session.avatarUrl }),
  };
}
