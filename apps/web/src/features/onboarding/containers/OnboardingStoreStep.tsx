import { type ReactNode, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { Alert } from '../../../components/ui/Alert';
import { HelpLink } from '../../../components/ui/HelpLink';
import { ProgressSteps } from '../../../components/ui/ProgressSteps';
import { Skeleton } from '../../../components/ui/Skeleton';
import { helpArticleUrl } from '../../../lib/help-articles';
import { messages } from '../../../lib/messages';
import { useDocumentTitle } from '../../../lib/use-document-title';
import { useFocusOnMount } from '../../../lib/use-focus-on-mount';
import { useMe } from '../../session/hooks/use-me';
import { onboardingStepPath } from '../../session/onboarding-step-path';
import { useSaveStoreProfile } from '../../store/hooks/use-save-store-profile';
import { useStore } from '../../store/hooks/use-store';
import { OnboardingHeader } from '../components/OnboardingHeader';
import { StoreProfileForm } from '../components/StoreProfileForm';
import { useCreateStore } from '../hooks/use-create-store';
import {
  draftFromStore,
  EMPTY_STORE_PROFILE,
  type StoreProfileDraft,
  saveErrorMessage,
  serverFieldErrors,
} from '../store-profile-validation';

const { stepNames } = messages.onboarding;
const STEP_NAMES = [stepNames.store, stepNames.plan, stepNames.promotions] as const;
const STEP_LABEL = messages.onboarding.progress(1, stepNames.store);

/**
 * Envio do passo 1: sem loja, cria perfil, loja e vínculo (`POST /api/v1/onboarding`); voltando do
 * passo 2 com a loja já criada, grava a edição (`PATCH /stores/:storeId/settings`, decisão do dono
 * em 2026-12-12) em vez de cair no 409. Nos dois casos segue para o passo 2.
 * Exemplo: const action = useStoreStepAction(); action.submit(input)
 */
export function useStoreStepAction() {
  const navigate = useNavigate();
  const storeId = useMe().data?.store?.id ?? null;
  const create = useCreateStore();
  const update = useSaveStoreProfile(storeId, () => void navigate(onboardingStepPath('plan')));
  return storeId === null ? create : update;
}

/**
 * Tela `/cadastro/1` (CONTA-06, D-01): "Conte sobre a sua loja". O título recebe o foco ao abrir;
 * o envio grava a loja (`useStoreStepAction`) e leva ao próximo passo.
 * Exemplo: { path: 'cadastro/1', element: <OnboardingStoreStep /> }
 */
export function OnboardingStoreStep() {
  useDocumentTitle(messages.storeStep.documentTitle);
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const action = useStoreStepAction();
  const fieldErrors = useMemo(() => serverFieldErrors(action.error), [action.error]);
  const alertMessage = saveErrorMessage(action.error);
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
              submitLabel={messages.storeStep.submit}
              isSaving={action.isSaving}
              serverErrors={fieldErrors}
              onValidSubmit={action.submit}
              initialDraft={initialDraft}
            />
          )}
        </SavedStoreGate>
      </main>
    </div>
  );
}

// Voltando do passo 2 a loja já existe: espera o resumo e abre o formulário preenchido (o envio
// grava a edição pelo PATCH). Sem loja, abre vazio na hora.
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
