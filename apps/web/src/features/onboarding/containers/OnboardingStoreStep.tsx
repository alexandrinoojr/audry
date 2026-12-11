import { useMemo } from 'react';
import { Alert } from '../../../components/ui/Alert';
import { HelpLink } from '../../../components/ui/HelpLink';
import { type ApiError, NETWORK_ERROR_CODE } from '../../../lib/api-error';
import { helpArticleUrl } from '../../../lib/help-articles';
import { messages } from '../../../lib/messages';
import { useDocumentTitle } from '../../../lib/use-document-title';
import { useFocusOnMount } from '../../../lib/use-focus-on-mount';
import { StoreProfileForm } from '../components/StoreProfileForm';
import { useCreateStore } from '../hooks/use-create-store';
import {
  errorsFromFieldPaths,
  firstInvalidField,
  type StoreProfileErrors,
} from '../store-profile-validation';

const NO_ERRORS: StoreProfileErrors = {};

/** Erros de campo do 422 (D-02: a regra real é do Zod da API); outro erro não tem campo. */
export function serverFieldErrors(error: ApiError | null): StoreProfileErrors {
  if (error === null || error.status !== 422) return NO_ERRORS;
  return errorsFromFieldPaths(Object.keys(error.fields));
}

/** Frase do `Alert` de erro do servidor, ou null quando o erro já apareceu num campo. */
export function saveErrorMessage(error: ApiError | null): string | null {
  if (error === null) return null;
  if (firstInvalidField(serverFieldErrors(error)) !== null) return null;
  if (error.code === NETWORK_ERROR_CODE) return messages.global.offline;
  return messages.onboarding.saveFailed;
}

/**
 * Tela `/cadastro/1` (CONTA-06, D-01): "Conte sobre a sua loja". O título recebe o foco ao abrir;
 * o envio cria perfil, loja e vínculo (`POST /api/v1/onboarding`) e leva ao próximo passo.
 * Exemplo: { path: 'cadastro/1', element: <OnboardingStoreStep /> }
 */
export function OnboardingStoreStep() {
  useDocumentTitle(messages.storeStep.documentTitle);
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const create = useCreateStore();
  const fieldErrors = useMemo(() => serverFieldErrors(create.error), [create.error]);
  const alertMessage = saveErrorMessage(create.error);
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-8">
      <div className="flex items-start justify-between gap-4">
        <h1 ref={headingRef} tabIndex={-1} className="min-w-0 text-heading font-bold">
          {messages.storeStep.title}
        </h1>
        <HelpLink topic={messages.storeStep.helpTopic} href={helpArticleUrl('primeiros-passos')} />
      </div>
      {alertMessage === null ? null : <Alert tone="error">{alertMessage}</Alert>}
      <StoreProfileForm
        isSaving={create.isSaving}
        serverErrors={fieldErrors}
        onValidSubmit={create.submit}
      />
    </main>
  );
}
