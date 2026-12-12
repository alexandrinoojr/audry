import type { ApiError } from '../../lib/api-error';
import { helpArticleUrl } from '../../lib/help-articles';
import { saveFailureMessage } from '../../lib/save-error-message';
import {
  firstInvalidPlanField,
  type PlanFormErrors,
  planErrorsFromFieldPaths,
} from './plan-form-draft';

const NO_ERRORS: PlanFormErrors = {};

/** Erros de campo do 422 da API; outro erro não tem campo. Passo 2 e Minha loja. */
export function planServerErrors(error: ApiError | null): PlanFormErrors {
  if (error === null || error.status !== 422) return NO_ERRORS;
  return planErrorsFromFieldPaths(Object.keys(error.fields));
}

/** Frase do `Alert` de erro ao salvar o plano, ou null (sem erro, ou já mostrado no campo). */
export function planSaveFailure(error: ApiError | null): string | null {
  return saveFailureMessage(error, firstInvalidPlanField(planServerErrors(error)) !== null);
}

/**
 * D-08: o artigo 2 ("onde achar seu plano no Portal") abre em nova aba, sem dar à aba nova acesso
 * a esta (noopener) nem mandar o endereço do app (noreferrer).
 * Exemplo: <PlanForm onUnknownPlan={openPlanArticle} ... />
 */
export function openPlanArticle(): void {
  window.open(helpArticleUrl('plano-do-ifood'), '_blank', 'noopener,noreferrer');
}
