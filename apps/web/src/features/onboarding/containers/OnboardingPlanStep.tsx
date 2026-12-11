import type { IfoodPlanView } from '@audry/contracts/ifood-plan';
import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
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
import { onboardingStepPath } from '../../session/onboarding-step-path';
import { PlanForm } from '../../store/components/PlanForm';
import { useIfoodReferencePlans } from '../../store/hooks/use-ifood-reference-plans';
import { useSaveIfoodPlan } from '../../store/hooks/use-save-ifood-plan';
import { useStore } from '../../store/hooks/use-store';
import {
  firstInvalidPlanField,
  type PlanFormErrors,
  type PlanFormOutcome,
  planErrorsFromFieldPaths,
} from '../../store/plan-form-draft';
import { OnboardingHeader } from '../components/OnboardingHeader';

const NO_ERRORS: PlanFormErrors = {};
const { stepNames } = messages.onboarding;
const STEP_NAMES = [stepNames.store, stepNames.plan, stepNames.promotions] as const;
const STEP_LABEL = messages.onboarding.progress(2, stepNames.plan);

/** Erros de campo do 422 da API; outro erro não tem campo. */
export function planServerErrors(error: ApiError | null): PlanFormErrors {
  if (error === null || error.status !== 422) return NO_ERRORS;
  return planErrorsFromFieldPaths(Object.keys(error.fields));
}

// D-08: o artigo 2 ("onde achar seu plano no Portal") abre em nova aba, sem dar à aba nova acesso
// a esta (noopener) nem mandar o endereço do app (noreferrer).
function openPlanArticle(): void {
  window.open(helpArticleUrl('plano-do-ifood'), '_blank', 'noopener,noreferrer');
}

/**
 * Tela `/cadastro/2` (CONTA-07, D-03, D-06 a D-08): "Qual é o seu plano no iFood?". Gravar o plano
 * leva às promoções; "Faço depois" e "Não sei meu plano" seguem sem gravar nada (plano a
 * confirmar); "Voltar ao passo anterior" leva a `/cadastro/1` com a loja já salva.
 * Exemplo: { path: 'cadastro/2', element: <OnboardingPlanStep /> }
 */
export function OnboardingPlanStep() {
  useDocumentTitle(messages.planStep.documentTitle);
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const storeId = useMe().data?.store?.id ?? null;
  const store = useStore(storeId);
  // Espera a referência (ou a falha dela) para o cartão escolhido já trazer a comissão (D-06).
  const references = useIfoodReferencePlans();
  const isReady = storeId !== null && !store.isPending && !references.isPending;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pt-8 md:pb-8">
      <OnboardingHeader />
      <main className="flex flex-col gap-6">
        <ProgressSteps stepNames={STEP_NAMES} current={2} label={STEP_LABEL} />
        <div className="flex items-start justify-between gap-4">
          <h1 ref={headingRef} tabIndex={-1} className="min-w-0 text-heading font-bold">
            {messages.planStep.title}
          </h1>
          <HelpLink topic={messages.planStep.helpTopic} href={helpArticleUrl('plano-do-ifood')} />
        </div>
        <p className="max-w-prose">{messages.planStep.body}</p>
        {isReady ? (
          <PlanStepForm storeId={storeId} initialPlan={store.data?.ifoodPlan ?? null} />
        ) : (
          <PlanStepSkeleton />
        )}
      </main>
    </div>
  );
}

function PlanStepForm(props: {
  readonly storeId: string;
  readonly initialPlan: IfoodPlanView | null;
}) {
  const navigate = useNavigate();
  const goTo = (path: string) => () => void navigate(path);
  const goToPromotions = goTo(onboardingStepPath('promotions'));
  const save = useSaveIfoodPlan(props.storeId, goToPromotions);
  const fieldErrors = useMemo(() => planServerErrors(save.error), [save.error]);
  const alertMessage = saveFailureMessage(save.error, firstInvalidPlanField(fieldErrors) !== null);
  function handleSubmit(outcome: PlanFormOutcome): void {
    if (outcome.kind === 'unknown') goToPromotions();
    else save.submit(outcome.input);
  }
  return (
    <>
      {alertMessage === null ? null : <Alert tone="error">{alertMessage}</Alert>}
      <PlanForm
        initialPlan={props.initialPlan}
        submitLabel={messages.planStep.submit}
        isSaving={save.isSaving}
        serverErrors={fieldErrors}
        onSubmit={handleSubmit}
        onUnknownPlan={openPlanArticle}
        extraActions={
          <StepExits onBack={goTo(onboardingStepPath('store'))} onSkip={goToPromotions} />
        }
      />
    </>
  );
}

// D-03: o passo pode ser pulado; "Faço depois" segue sem gravar e a loja fica com plano a confirmar.
function StepExits(props: { readonly onBack: () => void; readonly onSkip: () => void }) {
  return (
    <>
      <Button type="button" variant="ghost" isFullWidthOnMobile onClick={props.onBack}>
        {messages.planStep.back}
      </Button>
      <Button type="button" variant="ghost" isFullWidthOnMobile onClick={props.onSkip}>
        {messages.planStep.skip}
      </Button>
    </>
  );
}

function PlanStepSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">{messages.global.loading}</span>
      <Skeleton shape="title" />
      <Skeleton shape="button" />
      <Skeleton shape="button" />
    </div>
  );
}
