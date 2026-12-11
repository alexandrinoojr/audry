import { type MeResponse, MeResponseSchema } from '@audry/contracts/me';
import type { ApiClient } from '../../../lib/api-client';

/** Chave do TanStack Query da sessão; o login invalida e o logout limpa. */
export const ME_QUERY_KEY = ['me'] as const;

/**
 * Lê quem está logado (`GET /api/v1/me`) e guarda o CSRF só na memória do cliente HTTP.
 * Exemplo: const me = await fetchMe(apiClient); me.user.email
 */
export async function fetchMe(apiClient: ApiClient): Promise<MeResponse> {
  const me = await apiClient.request('/me', { schema: MeResponseSchema });
  apiClient.setCsrfToken(me.csrfToken);
  return me;
}
