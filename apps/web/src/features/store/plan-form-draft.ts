import {
  type IfoodPlanInput,
  IfoodPlanInputSchema,
  type IfoodPlanType,
  type IfoodPlanView,
} from '@audry/contracts/ifood-plan';
import { messages } from '../../lib/messages';
import { toPercentLabel, toRateString } from '../../lib/percent-format';

/** Campos do formulário de plano, na ordem da tela (decide qual recebe o foco primeiro). */
export const PLAN_FORM_FIELDS = ['planType', 'commission', 'validFromDate'] as const;

export type PlanFormField = (typeof PLAN_FORM_FIELDS)[number];

/** Mensagem do UI-SPEC por campo inválido. */
export type PlanFormErrors = Partial<Record<PlanFormField, string>>;

/**
 * O que o dono preencheu. `commission` é o texto do campo em % ("12,5"); `isUnknown` = tocou em
 * "Não sei meu plano" (plano a confirmar, nada é gravado, D-08); `validFromDate` vazio = hoje.
 */
export interface PlanDraft {
  readonly planType: IfoodPlanType | null;
  readonly commission: string;
  readonly isUnknown: boolean;
  readonly validFromDate: string;
}

/** Resultado de um envio válido: gravar o plano, ou seguir com o plano a confirmar. */
export type PlanFormOutcome =
  | { readonly kind: 'plan'; readonly input: IfoodPlanInput }
  | { readonly kind: 'unknown' };

export type PlanDraftValidation =
  | { readonly outcome: PlanFormOutcome; readonly errors: PlanFormErrors }
  | { readonly outcome: null; readonly errors: PlanFormErrors };

// Caminho do `fields` do 422 da API → campo da tela.
const SERVER_FIELD_TO_FORM: Readonly<Record<string, PlanFormField>> = {
  planType: 'planType',
  commissionRate: 'commission',
  validFromDate: 'validFromDate',
};

/**
 * Rascunho inicial: o plano já salvo (retomar o passo 2, Minha loja) ou vazio.
 * Exemplo: draftFromPlan({ planType: 'delivery', commissionRate: '0.2300', validFromDate }).commission === '23'
 */
export function draftFromPlan(plan: IfoodPlanView | null): PlanDraft {
  if (plan === null) return { planType: null, commission: '', isUnknown: false, validFromDate: '' };
  const commission = toPercentLabel(plan.commissionRate);
  return { planType: plan.planType, commission, isUnknown: false, validFromDate: '' };
}

/**
 * Escolher um plano preenche a comissão com a referência da API (D-06), ou deixa vazio sem ela.
 * Exemplo: chooseIfoodPlan(draft, 'delivery', '0.2300').commission === '23'
 */
export function chooseIfoodPlan(
  draft: PlanDraft,
  planType: IfoodPlanType,
  referenceRate: string | null,
): PlanDraft {
  const commission = referenceRate === null ? '' : toPercentLabel(referenceRate);
  return { ...draft, planType, commission, isUnknown: false };
}

/** "Não sei meu plano": limpa a escolha e marca plano a confirmar (D-08). */
export function markPlanUnknown(draft: PlanDraft): PlanDraft {
  return { ...draft, planType: null, commission: '', isUnknown: true };
}

/**
 * Valida o envio: plano a confirmar segue sem gravar; sem plano → erro do grupo; comissão fora de
 * 0 a 100 → erro do campo. O corpo final passa pelo MESMO schema da rota da API.
 * Exemplo: validatePlanDraft({ planType: 'basic', commission: '12', isUnknown: false, validFromDate: '' }).outcome
 */
export function validatePlanDraft(draft: PlanDraft): PlanDraftValidation {
  if (draft.isUnknown) return { outcome: { kind: 'unknown' }, errors: {} };
  const errors = draftErrors(draft);
  if (firstInvalidPlanField(errors) !== null) return { outcome: null, errors };
  const parsed = IfoodPlanInputSchema.safeParse(toInput(draft));
  if (!parsed.success) return { outcome: null, errors: schemaErrors(parsed.error.issues) };
  return { outcome: { kind: 'plan', input: parsed.data }, errors: {} };
}

/** Erro do campo de comissão, ou undefined. Exemplo: commissionError('120') === messages.planStepErrors.commission */
export function commissionError(commission: string): string | undefined {
  return toRateString(commission) === null ? messages.planStepErrors.commission : undefined;
}

/**
 * Erros de campo do 422 da API (`fields`), na frase da tela. Caminho desconhecido é ignorado.
 * Exemplo: planErrorsFromFieldPaths(['commissionRate']).commission === messages.planStepErrors.commission
 */
export function planErrorsFromFieldPaths(paths: readonly string[]): PlanFormErrors {
  const errors: PlanFormErrors = {};
  for (const path of paths) {
    const field = SERVER_FIELD_TO_FORM[path.split('.')[0] ?? ''];
    if (field !== undefined) errors[field] = FIELD_MESSAGES[field];
  }
  return errors;
}

/** Primeiro campo com erro, na ordem da tela, ou null. */
export function firstInvalidPlanField(errors: PlanFormErrors): PlanFormField | null {
  return PLAN_FORM_FIELDS.find((field) => errors[field] !== undefined) ?? null;
}

const FIELD_MESSAGES: Readonly<Record<PlanFormField, string>> = {
  planType: messages.planStepErrors.planType,
  commission: messages.planStepErrors.commission,
  validFromDate: messages.planStepErrors.validFrom,
};

function draftErrors(draft: PlanDraft): PlanFormErrors {
  if (draft.planType === null) return { planType: FIELD_MESSAGES.planType };
  const error = commissionError(draft.commission);
  return error === undefined ? {} : { commission: error };
}

function schemaErrors(issues: readonly { readonly path: PropertyKey[] }[]): PlanFormErrors {
  return planErrorsFromFieldPaths(issues.map((issue) => issue.path.map(String).join('.')));
}

// "Vale desde" vazio (campo fechado, passo 2) não vai no corpo: a API decide a data.
function toInput(draft: PlanDraft): Record<string, unknown> {
  const input: Record<string, unknown> = {
    planType: draft.planType,
    commissionRate: toRateString(draft.commission),
  };
  if (draft.validFromDate !== '') input.validFromDate = draft.validFromDate;
  return input;
}
