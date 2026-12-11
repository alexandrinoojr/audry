import type { StoreSummary } from '@audry/contracts/store';
import { type ReactNode, useMemo } from 'react';
import { Alert } from '../../../components/ui/Alert';
import { HelpLink } from '../../../components/ui/HelpLink';
import { ProgressSteps } from '../../../components/ui/ProgressSteps';
import { Skeleton } from '../../../components/ui/Skeleton';
import type { ApiError } from '../../../lib/api-error';
import { helpArticleUrl } from '../../../lib/help-articles';
import { messages } from '../../../lib/messages';
import { saveFailureMessage } from '../../../lib/save-error-message';
import { useDocumentTitle } from '../../../lib/use-document-title';
import { useFocusOnMount } from '../../../lib/use-focus-on-mount';
import { useMe } from '../../session/hooks/use-me';
import { useStore } from '../../store/hooks/use-store';
import { OnboardingHeader } from '../components/OnboardingHeader';
import { StoreProfileForm } from '../components/StoreProfileForm';
import { useCreateStore } from '../hooks/use-create-store';
import {
  EMPTY_STORE_PROFILE,
  errorsFromFieldPaths,
  firstInvalidField,
  type StoreProfileDraft,
  type StoreProfileErrors,
} from '../store-profile-validation';

const NO_ERRORS: StoreProfileErrors = {};
const { stepNames } = messages.onboarding;
const STEP_NAMES = [stepNames.store, stepNames.plan, stepNames.promotions] as const;
const STEP_LABEL = messages.onboarding.progress(1, stepNames.store);

/** Erros de campo do 422 (D-02: a regra real é do Zod da API); outro erro não tem campo. */
export function serverFieldErrors(error: ApiError | null): StoreProfileErrors {
  if (error === null || error.status !== 422) return NO_ERRORS;
  return errorsFromFieldPaths(Object.keys(error.fields));
}

/** Frase do `Alert` de erro do servidor, ou null quando o erro já apareceu num campo. */
export function saveErrorMessage(error: ApiError | null): string | null {
  return saveFailureMessage(error, firstInvalidField(serverFieldErrors(error)) !== null);
}

/** Rascunho do passo 1 a partir da loja salva. Exemplo: draftFromStore(summary).menuType === 'burger' */
export function draftFromStore(store: StoreSummary): StoreProfileDraft {
  return { name: store.name, city: store.city, menuType: store.menuType, channels: store.channels };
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
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pt-8 md:pb-8">
      <OnboardingHeader />
      <main className="flex flex-col gap-6">
        <ProgressSteps stepNames={STEP_NAMES} current={1} label={STEP_LABEL} />
        <div className="flex items-start justify-between gap-4">
          <h1 ref={headingRef} tabIndex={-1} className="min-w-0 text-heading font-bold">
            {messages.storeStep.title}
          </h1>
          <HelpLink
            topic={messages.storeStep.helpTopic}
            href={helpArticleUrl('primeiros-passos')}
          />
        </div>
        {alertMessage === null ? null : <Alert tone="error">{alertMessage}</Alert>}
        <SavedStoreGate>
          {(initialDraft) => (
            <StoreProfileForm
              isSaving={create.isSaving}
              serverErrors={fieldErrors}
              onValidSubmit={create.submit}
              initialDraft={initialDraft}
            />
          )}
        </SavedStoreGate>
      </main>
    </div>
  );
}

// Voltando do passo 2 a loja já existe: espera o resumo e abre o formulário preenchido (o envio
// cai no 409 STORE_ALREADY_EXISTS e segue ao próximo passo). Sem loja, abre vazio na hora.
function SavedStoreGate(props: {
  readonly children: (initialDraft: StoreProfileDraft) => ReactNode;
}) {
  const storeId = useMe().data?.store?.id ?? null;
  const store = useStore(storeId);
  if (storeId !== null && store.isPending) return <StoreFormSkeleton />;
  return (
    <>
      {props.children(store.data === undefined ? EMPTY_STORE_PROFILE : draftFromStore(store.data))}
    </>
  );
}

function StoreFormSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">{messages.global.loading}</span>
      <Skeleton shape="text" />
      <Skeleton shape="button" />
      <Skeleton shape="text" />
      <Skeleton shape="button" />
    </div>
  );
}
