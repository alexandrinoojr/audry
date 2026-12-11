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
