import { requireCsrf } from './require-csrf';
import { requireJson } from './require-json';
import { requireOrigin } from './require-origin';
import { requireSession } from './require-session';

/**
 * Composição obrigatória de TODA rota de mutação com sessão, nesta e nas próximas plans:
 * Origin exato → `Content-Type: application/json` → sessão (JWKS + banco) → `X-CSRF-Token`
 * ligado ao session_id (T-01-18, skill seguranca §2.3.4). A ordem importa: sem sessão não há
 * session_id para conferir o CSRF.
 * Exemplo: routes.patch('/stores/:storeId', ...protectedMutation, (c) => handleUpdateStore(c));
 */
export const protectedMutation = [requireOrigin, requireJson, requireSession, requireCsrf] as const;
