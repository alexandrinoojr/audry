import { NotFoundError } from '../../../shared/errors';

/**
 * O MESMO 404 para id fora do formato, loja inexistente e loja de outro dono (anti-IDOR, CONTA-12):
 * quem tenta adivinhar ids não descobre se a loja existe. A mensagem é só interna.
 * Exemplo: if (store === null) throw storeNotFound(storeId);
 */
export function storeNotFound(storeId: string): NotFoundError {
  return new NotFoundError(
    `store "${storeId}" not visible to this session; expected a member store UUID`,
  );
}

/**
 * O MESMO 404 para promoção com id fora do formato, inexistente, de outra loja ou de loja alheia
 * (cadeia loja → promoção, T-01-44). A mensagem é só interna.
 * Exemplo: if (campaign === null) throw campaignNotFound(storeId, campaignId);
 */
export function campaignNotFound(storeId: string, campaignId: string): NotFoundError {
  return new NotFoundError(
    `campaign "${campaignId}" not visible in store "${storeId}"; expected a campaign UUID of a member store`,
  );
}
