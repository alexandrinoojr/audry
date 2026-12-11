import { type ApiError, NETWORK_ERROR_CODE } from './api-error';
import { messages } from './messages';

/**
 * Frase do `Alert` de erro ao salvar (UI-SPEC, Copywriting), ou null quando não há erro ou ele
 * já apareceu num campo (422). Sem rede → "Sem conexão…"; o resto → "Não deu para salvar agora…".
 * Exemplo: saveFailureMessage(new ApiError(500, 'INTERNAL_ERROR'), false) === messages.onboarding.saveFailed
 */
export function saveFailureMessage(error: ApiError | null, isShownInField: boolean): string | null {
  if (error === null || isShownInField) return null;
  if (error.code === NETWORK_ERROR_CODE) return messages.global.offline;
  return messages.onboarding.saveFailed;
}
