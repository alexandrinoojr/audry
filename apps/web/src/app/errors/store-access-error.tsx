import { ApiError } from '../../lib/api-error';
import { ForbiddenPage } from './ForbiddenPage';
import { NotFoundPage } from './NotFoundPage';

/** Erro de acesso à loja que vira tela própria (o resto é "Tentar de novo"). */
export type StoreAccessErrorKind = 'not-found' | 'forbidden';

/**
 * 404 da loja (de outra pessoa ou inexistente) e 403 viram tela; outro erro não.
 * Exemplo: storeAccessErrorKind(new ApiError(404, 'NOT_FOUND')) === 'not-found'
 */
export function storeAccessErrorKind(error: Error | null): StoreAccessErrorKind | null {
  if (!(error instanceof ApiError)) return null;
  if (error.status === 404) return 'not-found';
  return error.status === 403 ? 'forbidden' : null;
}

/**
 * A tela do erro de acesso (a mesma do 404 de rota, T-01-48).
 * Exemplo: if (kind !== null) return <StoreAccessError kind={kind} />;
 */
export function StoreAccessError({ kind }: { readonly kind: StoreAccessErrorKind }) {
  return kind === 'not-found' ? <NotFoundPage /> : <ForbiddenPage />;
}
