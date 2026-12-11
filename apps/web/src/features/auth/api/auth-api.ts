import {
  EmailCodeAcceptedSchema,
  type EmailCodeRequest,
  type EmailCodeVerify,
  type MagicLinkConfirm,
} from '@audry/contracts/auth';
import type { ApiClient } from '../../../lib/api-client';

/**
 * Pede o e-mail com o link e o código (`POST /auth/email-code`, sempre 202 com a mesma frase).
 * Exemplo: await requestEmailCode(apiClient, { email: 'dono@exemplo.com' });
 */
export async function requestEmailCode(
  apiClient: ApiClient,
  payload: EmailCodeRequest,
): Promise<void> {
  await apiClient.request('/auth/email-code', {
    method: 'POST',
    body: payload,
    schema: EmailCodeAcceptedSchema,
  });
}

/**
 * Troca o código de 6 dígitos pela sessão (204; os cookies HttpOnly chegam pelo navegador).
 * Exemplo: await verifyEmailCode(apiClient, { email, code: '123456' });
 */
export async function verifyEmailCode(apiClient: ApiClient, payload: EmailCodeVerify) {
  await apiClient.request('/auth/email-code/verify', { method: 'POST', body: payload });
}

/**
 * Consome o link mágico pelo `token_hash` (só depois do toque em "Entrar na Audry").
 * Exemplo: await confirmMagicLink(apiClient, { tokenHash });
 */
export async function confirmMagicLink(apiClient: ApiClient, payload: MagicLinkConfirm) {
  await apiClient.request('/auth/magic-link/confirm', { method: 'POST', body: payload });
}
