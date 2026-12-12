import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { FormActionBar } from '../../../components/ui/FormActionBar';
import { HelpLink } from '../../../components/ui/HelpLink';
import { ProgressSteps } from '../../../components/ui/ProgressSteps';
import { helpArticleUrl } from '../../../lib/help-articles';
import { messages } from '../../../lib/messages';
import { saveFailureMessage } from '../../../lib/save-error-message';
import { useDocumentTitle } from '../../../lib/use-document-title';
import { useFocusOnMount } from '../../../lib/use-focus-on-mount';
import { useMe } from '../../session/hooks/use-me';
import { onboardingStepPath } from '../../session/onboarding-step-path';
import { PromotionForm } from '../../store/components/PromotionForm';
import { PromotionList } from '../../store/components/PromotionList';
import { RemovePromotionDialog } from '../../store/components/RemovePromotionDialog';
import {
  type PromotionManager,
  usePromotionManager,
} from '../../store/hooks/use-promotion-manager';
import { OnboardingHeader } from '../components/OnboardingHeader';
import { useCompleteOnboarding } from '../hooks/use-complete-onboarding';

const STEP_NAMES = [
  messages.onboarding.stepNames.store,
  messages.onboarding.stepNames.plan,
  messages.onboarding.stepNames.promotions,
] as const;
const STEP_LABEL = messages.onboarding.progress(3, messages.onboarding.stepNames.promotions);
const { promotionsStep } = messages;

/**
 * Tela `/cadastro/3` (CONTA-08, D-03, D-04): "Você ativou alguma promoção?". Lista as promoções
 * salvas, abre o formulário na própria página e conclui o cadastro. Sem promoção, o `primary` é
 * "Adicionar promoção" e "Não ativei nenhuma promoção" e "Faço depois" concluem; com uma ou mais,
 * o `primary` vira "Concluir cadastro" (há sempre um só).
 * Exemplo: { path: 'cadastro/3', element: <OnboardingPromotionsStep /> }
 */
export function OnboardingPromotionsStep() {
  useDocumentTitle(promotionsStep.documentTitle);
  const headingRef = useFocusOnMount<HTMLHeadingElement>();
  const storeId = useMe().data?.store?.id ?? null;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pt-8 md:pb-8">
      <OnboardingHeader />
      <main className="flex flex-col gap-6">
        <ProgressSteps stepNames={STEP_NAMES} current={3} label={STEP_LABEL} />
        <div className="flex items-start justify-between gap-4">
          <h1 ref={headingRef} tabIndex={-1} className="min-w-0 text-heading font-bold">
            {promotionsStep.title}
          </h1>
          <HelpLink topic={promotionsStep.helpTopic} href={helpArticleUrl('promocoes')} />
        </div>
        <p className="max-w-prose">{promotionsStep.body}</p>
        {storeId === null ? null : <PromotionsStepBody storeId={storeId} />}
      </main>
    </div>
  );
}

function PromotionsStepBody({ storeId }: { readonly storeId: string }) {
  const promotions = usePromotionManager(storeId);
  return (
    <>
      <PromotionNotices promotions={promotions} />
      <PromotionList
        status={promotions.status}
        campaigns={promotions.list}
        today={promotions.today}
        endingCampaignId={promotions.endingCampaignId}
        onRetry={promotions.refetch}
        onEdit={promotions.openEdit}
        onEnd={promotions.endCampaign}
        onRemove={promotions.askRemove}
      />
      {promotions.editor === null ? (
        <StepFooter storeId={storeId} promotions={promotions} />
      ) : (
        <PromotionEditorPanel promotions={promotions} />
      )}
      {promotions.removal === null ? null : (
        <RemovePromotionDialog
          campaign={promotions.removal}
          isRemoving={promotions.isRemoving}
          errorMessage={promotions.removeFailure}
          onConfirm={promotions.confirmRemove}
          onCancel={promotions.cancelRemove}
        />
      )}
    </>
  );
}

// Sucesso em Alert neutro (verde só para dinheiro); erro de encerrar em Alert de erro.
function PromotionNotices({ promotions }: { readonly promotions: PromotionManager }) {
  return (
    <>
      {promotions.notice === null ? null : <Alert tone="success">{promotions.notice}</Alert>}
      {promotions.endFailure === null ? null : <Alert tone="error">{promotions.endFailure}</Alert>}
    </>
  );
}

function PromotionEditorPanel({ promotions }: { readonly promotions: PromotionManager }) {
  const campaign = promotions.editor?.campaign ?? null;
  return (
    <>
      {promotions.saveFailure === null ? null : (
        <Alert tone="error">{promotions.saveFailure}</Alert>
      )}
      <PromotionForm
        key={campaign?.id ?? 'new'}
        initialCampaign={campaign}
        isSaving={promotions.isSaving}
        serverErrors={promotions.serverErrors}
        onSubmit={promotions.submit}
        onDiscard={promotions.closeEditor}
      />
    </>
  );
}

type StepExit = 'complete' | 'none' | 'skip';

function StepFooter(props: { readonly storeId: string; readonly promotions: PromotionManager }) {
  const navigate = useNavigate();
  const completion = useCompleteOnboarding(props.storeId);
  const [chosenExit, setChosenExit] = useState<StepExit | null>(null);
  const failure = saveFailureMessage(completion.error, false);
  const exitProps = (exit: StepExit) => ({
    isLoading: completion.isCompleting && chosenExit === exit,
    loadingLabel: promotionsStep.completing,
    onClick: () => {
      setChosenExit(exit);
      completion.complete();
    },
  });
  // Enquanto a lista carrega, a quantidade ainda não decide o primary.
  if (props.promotions.status === 'pending') return null;
  const hasPromotions = props.promotions.list.length > 0;
  return (
    <>
      {failure === null ? null : <Alert tone="error">{failure}</Alert>}
      <FormActionBar>
        <Button
          type="button"
          variant="ghost"
          isFullWidthOnMobile
          onClick={() => void navigate(onboardingStepPath('plan'))}
        >
          {promotionsStep.back}
        </Button>
        {hasPromotions ? (
          <FilledExits promotions={props.promotions} exitProps={exitProps} />
        ) : (
          <EmptyExits promotions={props.promotions} exitProps={exitProps} />
        )}
      </FormActionBar>
    </>
  );
}

type ExitButtonProps = {
  readonly isLoading: boolean;
  readonly loadingLabel: string;
  readonly onClick: () => void;
};

type ExitsProps = {
  readonly promotions: PromotionManager;
  readonly exitProps: (exit: StepExit) => ExitButtonProps;
};

// D-03: sem promoção, "Faço depois" e "Não ativei nenhuma promoção" concluem o cadastro.
function EmptyExits({ promotions, exitProps }: ExitsProps) {
  return (
    <>
      <Button type="button" variant="ghost" isFullWidthOnMobile {...exitProps('skip')}>
        {promotionsStep.skip}
      </Button>
      <Button type="button" variant="secondary" isFullWidthOnMobile {...exitProps('none')}>
        {promotionsStep.noPromotions}
      </Button>
      <Button type="button" isFullWidthOnMobile onClick={promotions.openNew}>
        {promotionsStep.add}
      </Button>
    </>
  );
}

function FilledExits({ promotions, exitProps }: ExitsProps) {
  return (
    <>
      <Button type="button" variant="secondary" isFullWidthOnMobile onClick={promotions.openNew}>
        {promotionsStep.addAnother}
      </Button>
      <Button type="button" isFullWidthOnMobile {...exitProps('complete')}>
        {promotionsStep.complete}
      </Button>
    </>
  );
}
