import {
  IFOOD_PLAN_TYPES,
  type IfoodPlanType,
  type IfoodPlanView,
} from '@audry/contracts/ifood-plan';
import {
  createRef,
  type FormEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useState,
} from 'react';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Field } from '../../../components/ui/Field';
import { FormActionBar } from '../../../components/ui/FormActionBar';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { RadioCardGroup } from '../../../components/ui/RadioCardGroup';
import { Skeleton } from '../../../components/ui/Skeleton';
import { messages } from '../../../lib/messages';
import { saoPauloDate } from '../../../lib/sao-paulo-date';
import { referenceRateFor, useIfoodReferencePlans } from '../hooks/use-ifood-reference-plans';
import {
  chooseIfoodPlan,
  commissionError,
  draftFromPlan,
  firstInvalidPlanField,
  markPlanUnknown,
  type PlanDraft,
  type PlanFormErrors,
  type PlanFormField,
  type PlanFormOutcome,
  validatePlanDraft,
} from '../plan-form-draft';

export interface PlanFormProps {
  /** Plano já salvo (retomar o passo 2, Minha loja), ou null. */
  readonly initialPlan: IfoodPlanView | null;
  readonly submitLabel: string;
  readonly isSaving: boolean;
  /** Erros de campo do 422 da API; quando mudam, aparecem e o foco vai ao primeiro. */
  readonly serverErrors: PlanFormErrors;
  /** Envio válido: gravar o plano, ou seguir com o plano a confirmar ("Não sei meu plano"). */
  readonly onSubmit: (outcome: PlanFormOutcome) => void;
  /** Depois de "Não sei meu plano" limpar a escolha; quem usa abre o artigo 2 em nova aba (D-08). */
  readonly onUnknownPlan: () => void;
  /** Minha loja (plan 01-14): mostra "Mudou de plano? Informe desde quando". */
  readonly showValidFrom?: boolean;
  /** Botões `ghost` do rodapé, antes do `primary` (ex.: "Faço depois"). */
  readonly extraActions?: ReactNode;
}

type FieldRefs = Readonly<Record<PlanFormField, RefObject<HTMLInputElement | null>>>;

const PLAN_TYPE_OPTIONS = IFOOD_PLAN_TYPES.map((value) => ({
  value,
  label: messages.ifoodPlanTypes[value],
}));
const NO_ERRORS: PlanFormErrors = {};

/**
 * Formulário do plano do iFood (passo 2 e Minha loja, CONTA-07): "Plano Básico" ou "Plano
 * Entrega" e "Comissão do seu contrato" em %, preenchida com a referência que vem da API (D-06,
 * nunca fixa aqui) e editável. "Não sei meu plano" limpa a escolha e deixa seguir sem gravar.
 * Exemplo: <PlanForm initialPlan={null} submitLabel="Continuar para as promoções" isSaving={false} serverErrors={{}} onSubmit={save} onUnknownPlan={openArticle} />
 */
export function PlanForm(props: PlanFormProps) {
  // Espera a referência (ou a falha dela) para o cartão escolhido já trazer a comissão (D-06).
  const references = useIfoodReferencePlans();
  if (references.isPending) return <PlanFormSkeleton />;
  return <LoadedPlanForm {...props} />;
}

/** Esqueleto do formulário de plano (mesma altura dos cartões e do botão, sem salto). */
export function PlanFormSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">{messages.global.loading}</span>
      <Skeleton shape="title" />
      <Skeleton shape="button" />
      <Skeleton shape="button" />
    </div>
  );
}

function LoadedPlanForm(props: PlanFormProps) {
  const form = usePlanForm(props.initialPlan);
  const refs = useFieldRefs();
  useServerErrors(props.serverErrors, form.setErrors, refs);
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (props.isSaving) return;
    const result = validatePlanDraft(form.draft);
    form.setErrors(result.errors);
    if (result.outcome === null) focusFirstInvalid(refs, result.errors);
    else props.onSubmit(result.outcome);
  }
  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <PlanChoice form={form} refs={refs} onUnknownPlan={props.onUnknownPlan} />
      <PlanDetails form={form} refs={refs} props={props} />
      <FormActionBar>
        {props.extraActions}
        <Button
          type="submit"
          isFullWidthOnMobile
          isLoading={props.isSaving}
          loadingLabel={messages.onboarding.saving}
        >
          {props.submitLabel}
        </Button>
      </FormActionBar>
    </form>
  );
}

type PlanFormState = ReturnType<typeof usePlanForm>;

function usePlanForm(initialPlan: IfoodPlanView | null) {
  const references = useIfoodReferencePlans();
  const [draft, setDraft] = useState<PlanDraft>(() => draftFromPlan(initialPlan));
  const [errors, setErrors] = useState<PlanFormErrors>(NO_ERRORS);
  function choosePlan(planType: IfoodPlanType): void {
    setDraft(chooseIfoodPlan(draft, planType, referenceRateFor(references.data, planType)));
    setErrors(NO_ERRORS);
  }
  function markUnknown(): void {
    setDraft(markPlanUnknown(draft));
    setErrors(NO_ERRORS);
  }
  function update(change: Partial<PlanDraft>): void {
    setDraft({ ...draft, ...change });
  }
  return { draft, errors, setErrors, choosePlan, markUnknown, update };
}

// Objeto estável entre renderizações (useState com inicializador): pode entrar em dependência de efeito.
function useFieldRefs(): FieldRefs {
  const [refs] = useState<FieldRefs>(() => ({
    planType: createRef<HTMLInputElement>(),
    commission: createRef<HTMLInputElement>(),
    validFromDate: createRef<HTMLInputElement>(),
  }));
  return refs;
}

function focusFirstInvalid(refs: FieldRefs, errors: PlanFormErrors): void {
  const field = firstInvalidPlanField(errors);
  if (field !== null) refs[field].current?.focus();
}

function useServerErrors(
  serverErrors: PlanFormErrors,
  setErrors: (errors: PlanFormErrors) => void,
  refs: FieldRefs,
): void {
  useEffect(() => {
    if (firstInvalidPlanField(serverErrors) === null) return;
    setErrors(serverErrors);
    focusFirstInvalid(refs, serverErrors);
  }, [serverErrors, setErrors, refs]);
}

function PlanChoice(props: {
  readonly form: PlanFormState;
  readonly refs: FieldRefs;
  readonly onUnknownPlan: () => void;
}) {
  const { form } = props;
  function handleUnknown(): void {
    form.markUnknown();
    props.onUnknownPlan();
  }
  return (
    <div className="flex flex-col gap-4">
      <RadioCardGroup
        legend={messages.onboarding.stepNames.plan}
        name="planType"
        options={PLAN_TYPE_OPTIONS}
        value={form.draft.planType}
        error={form.errors.planType ?? null}
        firstInputRef={props.refs.planType}
        onValueChange={form.choosePlan}
      />
      <div>
        <Button type="button" variant="ghost" size="md" onClick={handleUnknown}>
          <Icon name="external-link" size={20} />
          {messages.planStep.unknownPlan}
          <span className="sr-only">{messages.global.opensInNewTab}</span>
        </Button>
      </div>
      {form.draft.isUnknown ? <Alert tone="info">{messages.planStep.unknownNotice}</Alert> : null}
    </div>
  );
}

function PlanDetails(props: {
  readonly form: PlanFormState;
  readonly refs: FieldRefs;
  readonly props: PlanFormProps;
}) {
  const { form, refs } = props;
  const isSaving = props.props.isSaving;
  return (
    <>
      {form.draft.planType === null ? null : (
        <CommissionField form={form} inputRef={refs.commission} isSaving={isSaving} />
      )}
      {props.props.showValidFrom === true ? (
        <ValidFromField form={form} inputRef={refs.validFromDate} isSaving={isSaving} />
      ) : null}
    </>
  );
}

function CommissionField(props: {
  readonly form: PlanFormState;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly isSaving: boolean;
}) {
  const { form } = props;
  const references = useIfoodReferencePlans();
  const planType = form.draft.planType;
  const hasReference = planType !== null && referenceRateFor(references.data, planType) !== null;
  const hint = hasReference
    ? messages.planStep.commissionHint
    : messages.planStep.commissionHintNoReference;
  // Campo vazio no blur não acusa nada (o erro de vazio é do envio).
  function handleBlur(): void {
    if (form.draft.commission === '') return;
    const error = commissionError(form.draft.commission);
    form.setErrors(error === undefined ? NO_ERRORS : { commission: error });
  }
  return (
    <Field
      label={messages.planStep.commissionLabel}
      hint={hint}
      error={form.errors.commission ?? null}
    >
      {(control) => (
        <Input
          {...control}
          ref={props.inputRef}
          name="commission"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={6}
          suffix="%"
          isNumeric
          value={form.draft.commission}
          isReadOnly={props.isSaving}
          onValueChange={(commission) => form.update({ commission })}
          onBlur={handleBlur}
        />
      )}
    </Field>
  );
}

function ValidFromField(props: {
  readonly form: PlanFormState;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly isSaving: boolean;
}) {
  const { form } = props;
  const [isOpen, setOpen] = useState(false);
  // Padrão: hoje em São Paulo. Fechado, a data não vai no corpo e a API usa hoje.
  function open(): void {
    form.update({ validFromDate: saoPauloDate(new Date()) });
    setOpen(true);
  }
  if (!isOpen) {
    return (
      <div>
        <Button type="button" variant="ghost" size="md" onClick={open}>
          {messages.planStep.validFromToggle}
        </Button>
      </div>
    );
  }
  return <ValidFromInput form={form} inputRef={props.inputRef} isSaving={props.isSaving} />;
}

function ValidFromInput(props: {
  readonly form: PlanFormState;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly isSaving: boolean;
}) {
  const { form } = props;
  return (
    <Field label={messages.planStep.validFromLabel} error={form.errors.validFromDate ?? null}>
      {(control) => (
        <Input
          {...control}
          ref={props.inputRef}
          name="validFromDate"
          type="date"
          autoComplete="off"
          value={form.draft.validFromDate}
          isReadOnly={props.isSaving}
          onValueChange={(validFromDate) => form.update({ validFromDate })}
        />
      )}
    </Field>
  );
}
