import {
  MENU_TYPES,
  SALES_CHANNELS,
  STORE_CITY_MAX_LENGTH,
  STORE_NAME_MAX_LENGTH,
  type StoreProfileInput,
  StoreProfileInputSchema,
} from '@audry/contracts/onboarding';
import {
  createRef,
  type FormEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useState,
} from 'react';
import { Button } from '../../../components/ui/Button';
import { CheckboxCardGroup } from '../../../components/ui/CheckboxCardGroup';
import { Field } from '../../../components/ui/Field';
import { FormActionBar } from '../../../components/ui/FormActionBar';
import { Input } from '../../../components/ui/Input';
import { RadioCardGroup } from '../../../components/ui/RadioCardGroup';
import { messages } from '../../../lib/messages';
import {
  EMPTY_STORE_PROFILE,
  errorsFromFieldPaths,
  firstInvalidField,
  type StoreProfileDraft,
  type StoreProfileErrors,
  type StoreProfileField,
  withoutError,
} from '../store-profile-validation';

export interface StoreProfileFormProps {
  /** Rótulo do `primary`: "Continuar para o plano" (passo 1) ou "Salvar dados" (Minha loja). */
  readonly submitLabel: string;
  readonly isSaving: boolean;
  /** Erros de campo do 422 da API; quando mudam, aparecem e o foco vai ao primeiro. */
  readonly serverErrors: StoreProfileErrors;
  readonly onValidSubmit: (input: StoreProfileInput) => void;
  /** Loja já salva ("Voltar ao passo anterior" do passo 2): o formulário abre preenchido. */
  readonly initialDraft?: StoreProfileDraft;
  /** Botões `ghost` do rodapé, antes do `primary` (ex.: "Descartar alteração" em Minha loja). */
  readonly extraActions?: ReactNode;
}

type DraftValidation =
  | { readonly input: StoreProfileInput; readonly errors: StoreProfileErrors }
  | { readonly input: null; readonly errors: StoreProfileErrors };

type FieldRefs = Readonly<Record<StoreProfileField, RefObject<HTMLInputElement | null>>>;

const MENU_TYPE_OPTIONS = MENU_TYPES.map((value) => ({ value, label: messages.menuTypes[value] }));
const CHANNEL_OPTIONS = SALES_CHANNELS.map((value) => ({ value, label: messages.channels[value] }));

// O MESMO schema da rota da API (D-02): a regra de verdade é a do back-end; aqui é espelho de UX.
function validateDraft(draft: StoreProfileDraft): DraftValidation {
  const parsed = StoreProfileInputSchema.safeParse(draft);
  if (parsed.success) return { input: parsed.data, errors: {} };
  const paths = parsed.error.issues.map((issue) => issue.path.join('.'));
  return { input: null, errors: errorsFromFieldPaths(paths) };
}

// Objeto estável entre renderizações (useState com inicializador): pode entrar em dependência de efeito.
function useFieldRefs(): FieldRefs {
  const [refs] = useState<FieldRefs>(() => ({
    name: createRef<HTMLInputElement>(),
    city: createRef<HTMLInputElement>(),
    menuType: createRef<HTMLInputElement>(),
    channels: createRef<HTMLInputElement>(),
  }));
  return refs;
}

function focusFirstInvalid(refs: FieldRefs, errors: StoreProfileErrors): void {
  const field = firstInvalidField(errors);
  if (field !== null) refs[field].current?.focus();
}

/**
 * Perfil da loja (passo 1 do cadastro, UI-SPEC C, e "Dados da loja" em Minha loja): nome, cidade,
 * tipo de cardápio e onde vende. Valida no `blur`
 * e no envio (nunca a cada tecla) com o `StoreProfileInputSchema` compartilhado; envio inválido
 * leva o foco ao primeiro campo com erro. O que foi digitado nunca some depois de erro.
 * Exemplo: <StoreProfileForm submitLabel="Continuar para o plano" isSaving={create.isSaving} serverErrors={errors} onValidSubmit={create.submit} />
 */
export function StoreProfileForm(props: StoreProfileFormProps) {
  const form = useStoreProfileDraft(props.initialDraft ?? EMPTY_STORE_PROFILE);
  const refs = useFieldRefs();
  useServerErrors(props.serverErrors, form.setErrors, refs);
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (props.isSaving) return;
    const result = validateDraft(form.draft);
    form.setErrors(result.errors);
    if (result.input === null) focusFirstInvalid(refs, result.errors);
    else props.onValidSubmit(result.input);
  }
  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <TextFields form={form} refs={refs} isSaving={props.isSaving} />
      <ChoiceFields form={form} refs={refs} />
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

function useServerErrors(
  serverErrors: StoreProfileErrors,
  setErrors: (errors: StoreProfileErrors) => void,
  refs: FieldRefs,
): void {
  useEffect(() => {
    if (firstInvalidField(serverErrors) === null) return;
    setErrors(serverErrors);
    focusFirstInvalid(refs, serverErrors);
  }, [serverErrors, setErrors, refs]);
}

type StoreProfileDraftState = ReturnType<typeof useStoreProfileDraft>;

function useStoreProfileDraft(initialDraft: StoreProfileDraft) {
  const [draft, setDraft] = useState<StoreProfileDraft>(initialDraft);
  const [errors, setErrors] = useState<StoreProfileErrors>({});
  function revalidate(field: StoreProfileField, next: StoreProfileDraft): void {
    const fieldError = validateDraft(next).errors[field];
    setErrors((current) =>
      fieldError === undefined ? withoutError(current, field) : { ...current, [field]: fieldError },
    );
  }
  function update(change: Partial<StoreProfileDraft>): StoreProfileDraft {
    const next = { ...draft, ...change };
    setDraft(next);
    return next;
  }
  return { draft, errors, setErrors, update, revalidate };
}

function TextFields(props: {
  readonly form: StoreProfileDraftState;
  readonly refs: FieldRefs;
  readonly isSaving: boolean;
}) {
  const { form } = props;
  // Campo vazio no blur não muda nada (o erro de vazio é do envio): o dono pode estar só
  // passando pelo campo.
  const blurOf = (field: 'name' | 'city') => () => {
    if (form.draft[field] !== '') form.revalidate(field, form.draft);
  };
  return (
    <>
      <Field label={messages.storeStep.nameLabel} error={form.errors.name ?? null}>
        {(control) => (
          <Input
            {...control}
            ref={props.refs.name}
            name="name"
            type="text"
            autoComplete="organization"
            maxLength={STORE_NAME_MAX_LENGTH}
            value={form.draft.name}
            isReadOnly={props.isSaving}
            onValueChange={(name) => form.update({ name })}
            onBlur={blurOf('name')}
          />
        )}
      </Field>
      <Field label={messages.storeStep.cityLabel} error={form.errors.city ?? null}>
        {(control) => (
          <Input
            {...control}
            ref={props.refs.city}
            name="city"
            type="text"
            autoComplete="address-level2"
            maxLength={STORE_CITY_MAX_LENGTH}
            value={form.draft.city}
            isReadOnly={props.isSaving}
            onValueChange={(city) => form.update({ city })}
            onBlur={blurOf('city')}
          />
        )}
      </Field>
    </>
  );
}

function ChoiceFields(props: { readonly form: StoreProfileDraftState; readonly refs: FieldRefs }) {
  const { form } = props;
  // Escolher um cartão tira o erro do grupo; desmarcar o último canal só acusa de novo no envio.
  function toggleChannel(key: keyof StoreProfileDraft['channels'], isChecked: boolean): void {
    const next = form.update({ channels: { ...form.draft.channels, [key]: isChecked } });
    if (form.errors.channels !== undefined) form.revalidate('channels', next);
  }
  return (
    <>
      <RadioCardGroup
        legend={messages.storeStep.menuTypeLabel}
        name="menuType"
        options={MENU_TYPE_OPTIONS}
        value={form.draft.menuType}
        error={form.errors.menuType ?? null}
        firstInputRef={props.refs.menuType}
        onValueChange={(menuType) => form.revalidate('menuType', form.update({ menuType }))}
      />
      <CheckboxCardGroup
        legend={messages.storeStep.channelsLabel}
        hint={messages.storeStep.channelsHint}
        name="channels"
        options={CHANNEL_OPTIONS}
        values={form.draft.channels}
        error={form.errors.channels ?? null}
        firstInputRef={props.refs.channels}
        onToggle={toggleChannel}
      />
    </>
  );
}
