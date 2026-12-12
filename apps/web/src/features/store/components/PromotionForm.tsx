import { CAMPAIGN_TYPES, type CampaignInput, type CampaignView } from '@audry/contracts/campaign';
import { createRef, type FormEvent, type RefObject, useEffect, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Field } from '../../../components/ui/Field';
import { FormActionBar } from '../../../components/ui/FormActionBar';
import { Input } from '../../../components/ui/Input';
import { RadioCardGroup } from '../../../components/ui/RadioCardGroup';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { WeekdayChips } from '../../../components/ui/WeekdayChips';
import { messages } from '../../../lib/messages';
import {
  allowsAmount,
  chooseCampaignType,
  type DiscountKind,
  draftFromCampaign,
  firstInvalidPromotionField,
  hasDiscountValue,
  type PromotionDraft,
  type PromotionFormErrors,
  type PromotionFormField,
  validatePromotionDraft,
} from '../promotion-form-draft';

export interface PromotionFormProps {
  /** Promoção salva (Editar promoção), ou null para uma nova. */
  readonly initialCampaign: CampaignView | null;
  readonly isSaving: boolean;
  /** Erros de campo do 422 da API; quando mudam, aparecem e o foco vai ao primeiro. */
  readonly serverErrors: PromotionFormErrors;
  /** Envio válido, com o corpo já aprovado pelo mesmo schema da API. */
  readonly onSubmit: (input: CampaignInput) => void;
  /** "Descartar promoção": fecha sem salvar e sem chamar a API. */
  readonly onDiscard: () => void;
}

type FieldRefs = {
  readonly campaignType: RefObject<HTMLInputElement | null>;
  readonly value: RefObject<HTMLInputElement | null>;
  readonly startDate: RefObject<HTMLInputElement | null>;
  readonly endDate: RefObject<HTMLInputElement | null>;
  readonly weekdays: RefObject<HTMLButtonElement | null>;
};

const TYPE_OPTIONS = CAMPAIGN_TYPES.map((value) => ({
  value,
  label: messages.campaignTypes[value],
}));
const KIND_OPTIONS = [
  { value: 'amount', label: messages.promotionForm.amountKind },
  { value: 'rate', label: messages.promotionForm.rateKind },
] as const;
const NO_ERRORS: PromotionFormErrors = {};

/**
 * Formulário de promoção (passo 3 e Minha loja, CONTA-08, D-04): tipo, valor em R$ ou % conforme
 * o tipo (entrega grátis sem valor, % no cardápio só %), início e fim opcionais e os dias da
 * semana. Envio vazio mostra os erros e leva o foco ao primeiro campo inválido.
 * Exemplo: <PromotionForm initialCampaign={null} isSaving={false} serverErrors={{}} onSubmit={save} onDiscard={close} />
 */
export function PromotionForm(props: PromotionFormProps) {
  const form = usePromotionForm(props.initialCampaign);
  const refs = useFieldRefs();
  // Ao abrir, o foco vai ao tipo (o botão que abriu o formulário sai da tela); erro da API vem depois.
  useEffect(() => refs.campaignType.current?.focus(), [refs]);
  useServerErrors(props.serverErrors, form.setErrors, refs);
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (props.isSaving) return;
    const result = validatePromotionDraft(form.draft);
    form.setErrors(result.errors);
    if (result.input === null) focusFirstInvalid(refs, result.errors);
    else props.onSubmit(result.input);
  }
  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <RadioCardGroup
        legend={messages.promotionForm.typeLabel}
        name="campaignType"
        options={TYPE_OPTIONS}
        value={form.draft.campaignType}
        error={form.errors.campaignType ?? null}
        firstInputRef={refs.campaignType}
        onValueChange={(type) => form.update(chooseCampaignType(form.draft, type))}
      />
      <DiscountValue form={form} inputRef={refs.value} isSaving={props.isSaving} />
      <PeriodFields form={form} refs={refs} isSaving={props.isSaving} />
      <WeekdayChips
        legend={messages.promotionForm.weekdaysLabel}
        value={form.draft.weekdays}
        error={form.errors.weekdays ?? null}
        firstChipRef={refs.weekdays}
        onValueChange={(weekdays) => form.update({ ...form.draft, weekdays })}
      />
      <PromotionFormActions isSaving={props.isSaving} onDiscard={props.onDiscard} />
    </form>
  );
}

function PromotionFormActions(props: {
  readonly isSaving: boolean;
  readonly onDiscard: () => void;
}) {
  return (
    <FormActionBar>
      <Button type="button" variant="ghost" isFullWidthOnMobile onClick={props.onDiscard}>
        {messages.promotionForm.discard}
      </Button>
      <Button
        type="submit"
        isFullWidthOnMobile
        isLoading={props.isSaving}
        loadingLabel={messages.onboarding.saving}
      >
        {messages.promotionForm.save}
      </Button>
    </FormActionBar>
  );
}

type PromotionFormState = ReturnType<typeof usePromotionForm>;

function usePromotionForm(initialCampaign: CampaignView | null) {
  const [draft, setDraft] = useState<PromotionDraft>(() => draftFromCampaign(initialCampaign));
  const [errors, setErrors] = useState<PromotionFormErrors>(NO_ERRORS);
  return { draft, errors, setErrors, update: setDraft };
}

// Objeto estável entre renderizações (useState com inicializador): pode entrar em dependência de efeito.
function useFieldRefs(): FieldRefs {
  const [refs] = useState<FieldRefs>(() => ({
    campaignType: createRef<HTMLInputElement>(),
    value: createRef<HTMLInputElement>(),
    startDate: createRef<HTMLInputElement>(),
    endDate: createRef<HTMLInputElement>(),
    weekdays: createRef<HTMLButtonElement>(),
  }));
  return refs;
}

function focusFirstInvalid(refs: FieldRefs, errors: PromotionFormErrors): void {
  const field: PromotionFormField | null = firstInvalidPromotionField(errors);
  if (field !== null) refs[field].current?.focus();
}

function useServerErrors(
  serverErrors: PromotionFormErrors,
  setErrors: (errors: PromotionFormErrors) => void,
  refs: FieldRefs,
): void {
  useEffect(() => {
    if (firstInvalidPromotionField(serverErrors) === null) return;
    setErrors(serverErrors);
    focusFirstInvalid(refs, serverErrors);
  }, [serverErrors, setErrors, refs]);
}

function DiscountValue(props: {
  readonly form: PromotionFormState;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly isSaving: boolean;
}) {
  const { form } = props;
  const { campaignType, valueKind } = form.draft;
  if (!hasDiscountValue(campaignType)) return null;
  function chooseKind(kind: DiscountKind): void {
    form.update({ ...form.draft, valueKind: kind, value: '' });
  }
  return (
    <div className="flex flex-col gap-2">
      {allowsAmount(campaignType) ? (
        <SegmentedControl
          label={messages.promotionForm.valueKindLabel}
          options={KIND_OPTIONS}
          value={valueKind}
          onValueChange={chooseKind}
        />
      ) : null}
      <DiscountInput form={form} inputRef={props.inputRef} isSaving={props.isSaving} />
    </div>
  );
}

function DiscountInput(props: {
  readonly form: PromotionFormState;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly isSaving: boolean;
}) {
  const { form } = props;
  // Em R$ o SegmentedControl já mostra a unidade; o "%" fica dentro do campo.
  const suffix = form.draft.valueKind === 'rate' ? messages.promotionForm.rateKind : undefined;
  return (
    <Field label={messages.promotionForm.valueLabel} error={form.errors.value ?? null}>
      {(control) => (
        <Input
          {...control}
          ref={props.inputRef}
          name="discountValue"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={8}
          {...(suffix === undefined ? {} : { suffix })}
          isNumeric
          value={form.draft.value}
          isReadOnly={props.isSaving}
          onValueChange={(value) => form.update({ ...form.draft, value })}
        />
      )}
    </Field>
  );
}

function PeriodFields(props: {
  readonly form: PromotionFormState;
  readonly refs: FieldRefs;
  readonly isSaving: boolean;
}) {
  const { form, refs, isSaving } = props;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DateField
        label={messages.promotionForm.startLabel}
        name="startDate"
        value={form.draft.startDate}
        error={form.errors.startDate ?? null}
        inputRef={refs.startDate}
        isSaving={isSaving}
        onValueChange={(startDate) => form.update({ ...form.draft, startDate })}
      />
      <DateField
        label={messages.promotionForm.endLabel}
        name="endDate"
        value={form.draft.endDate}
        error={form.errors.endDate ?? null}
        inputRef={refs.endDate}
        isSaving={isSaving}
        onValueChange={(endDate) => form.update({ ...form.draft, endDate })}
      />
    </div>
  );
}

function DateField(props: {
  readonly label: string;
  readonly name: string;
  readonly value: string;
  readonly error: string | null;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly isSaving: boolean;
  readonly onValueChange: (value: string) => void;
}) {
  return (
    <Field label={props.label} error={props.error}>
      {(control) => (
        <Input
          {...control}
          ref={props.inputRef}
          name={props.name}
          type="date"
          autoComplete="off"
          value={props.value}
          isReadOnly={props.isSaving}
          onValueChange={props.onValueChange}
        />
      )}
    </Field>
  );
}
