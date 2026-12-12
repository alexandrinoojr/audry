import type { IfoodPlanView } from '@audry/contracts/ifood-plan';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { formatCalendarDate } from '../../../lib/calendar-date-format';
import { helpArticleUrl } from '../../../lib/help-articles';
import { messages } from '../../../lib/messages';
import { type SaveIfoodPlanAction, useSaveIfoodPlan } from '../hooks/use-save-ifood-plan';
import { openPlanArticle, planSaveFailure, planServerErrors } from '../plan-editing';
import type { PlanFormOutcome } from '../plan-form-draft';
import { PlanForm } from './PlanForm';
import { SectionCard } from './SectionCard';
import { ifoodPlanLabel } from './StoreFacts';

export interface PlanSectionProps {
  readonly storeId: string;
  /** Plano vigente hoje, ou null ("Plano a confirmar"). */
  readonly plan: IfoodPlanView | null;
  /** Aberta por `/minha-loja#plano` ("Informar plano" da Início): o título recebe o foco. */
  readonly isAnchorTarget: boolean;
}

/** Âncora da seção (o "Informar plano" da Início leva a `/minha-loja#plano`). */
export const PLAN_SECTION_ID = 'plano';

const { myStore } = messages;
const PLAN_HELP = { topic: messages.planStep.helpTopic, href: helpArticleUrl('plano-do-ifood') };

/**
 * Seção "Plano do iFood" de Minha loja (CONTA-07, UI-SPEC E): leitura "Plano Entrega · comissão
 * 23%" + "Vale desde 11/12/2026" + "Editar plano", ou o selo "Plano a confirmar" com "Informar
 * plano". A edição é o mesmo `PlanForm` do passo 2 com "Mudou de plano? Informe desde quando";
 * salvar grava uma linha nova no histórico (D-09) e mostra "Plano salvo.".
 * Exemplo: <PlanSection storeId={store.id} plan={store.ifoodPlan} isAnchorTarget={hash === '#plano'} />
 */
export function PlanSection(props: PlanSectionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const save = useSaveIfoodPlan(props.storeId, () => {
    setIsEditing(false);
    setNotice(myStore.planSaved);
  });
  useEffect(() => {
    if (props.isAnchorTarget) headingRef.current?.focus();
  }, [props.isAnchorTarget]);
  function openEditor(): void {
    save.reset();
    setNotice(null);
    setIsEditing(true);
  }
  return (
    <SectionCard
      id={PLAN_SECTION_ID}
      title={myStore.planTitle}
      help={PLAN_HELP}
      headingRef={headingRef}
    >
      {notice === null ? null : <Alert tone="success">{notice}</Alert>}
      {isEditing ? (
        <PlanEditor plan={props.plan} save={save} onClose={() => setIsEditing(false)} />
      ) : (
        <PlanReadout plan={props.plan} onEdit={openEditor} />
      )}
    </SectionCard>
  );
}

function PlanReadout(props: { readonly plan: IfoodPlanView | null; readonly onEdit: () => void }) {
  if (props.plan === null) {
    return (
      <div className="flex flex-col items-start gap-4">
        <Badge tone="warning" label={messages.home.planPending} />
        <p className="max-w-prose">{messages.home.planPendingBody}</p>
        <Button type="button" onClick={props.onEdit}>
          {messages.home.informPlan}
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <p>{ifoodPlanLabel(props.plan)}</p>
      <p className="text-label text-text-muted">
        {myStore.validFrom(formatCalendarDate(props.plan.validFromDate))}
      </p>
      <Button type="button" variant="ghost" size="md" onClick={props.onEdit}>
        {myStore.editPlan}
      </Button>
    </div>
  );
}

function PlanEditor(props: {
  readonly plan: IfoodPlanView | null;
  readonly save: SaveIfoodPlanAction;
  readonly onClose: () => void;
}) {
  const { save } = props;
  const fieldErrors = useMemo(() => planServerErrors(save.error), [save.error]);
  const alertMessage = planSaveFailure(save.error);
  // "Não sei meu plano" não grava nada: o plano segue como está (a confirmar, se não havia).
  function handleSubmit(outcome: PlanFormOutcome): void {
    if (outcome.kind === 'unknown') props.onClose();
    else save.submit(outcome.input);
  }
  return (
    <>
      {alertMessage === null ? null : <Alert tone="error">{alertMessage}</Alert>}
      <PlanForm
        initialPlan={props.plan}
        submitLabel={myStore.savePlan}
        isSaving={save.isSaving}
        serverErrors={fieldErrors}
        onSubmit={handleSubmit}
        onUnknownPlan={openPlanArticle}
        showValidFrom
        extraActions={
          <Button type="button" variant="ghost" isFullWidthOnMobile onClick={props.onClose}>
            {myStore.discard}
          </Button>
        }
      />
    </>
  );
}
