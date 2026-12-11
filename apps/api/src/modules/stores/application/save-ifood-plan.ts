import {
  type IfoodPlanPeriod,
  selectEffectiveIfoodPlan,
} from '@audry/auditoria/effective-ifood-plan';
import type { IfoodPlanInput, IfoodPlanView } from '@audry/contracts/ifood-plan';
import { ValidationError } from '../../../shared/errors';
import { type PlanValidityRejection, resolveValidFromDate } from '../domain/plan-validity';
import type { IfoodPlanStore, IfoodPlanTx } from './ifood-plan-store';
import { storeNotFound } from './store-not-found';

/** Pedido de gravação: quem, qual loja, o corpo já validado e o dia de hoje em São Paulo. */
export type SaveIfoodPlanRequest = {
  readonly userId: string;
  readonly storeId: string;
  readonly input: IfoodPlanInput;
  readonly today: string;
};

// Mensagem pública do campo (o app mostra a sua); o motivo fica só na mensagem interna.
const INVALID_DATE_MESSAGE = 'Confira este campo.';

/**
 * Caso de uso do plano do iFood (CONTA-07, D-09): numa transação, confere que a loja é do usuário
 * (senão 404), decide a data de início (`resolveValidFromDate`), grava a linha e devolve o plano
 * vigente hoje. Data recusada → 422 com `fields.validFromDate`.
 * Exemplo: const plan = await saveIfoodPlan(services.ifoodPlanStore, { userId, storeId, input, today });
 */
export function saveIfoodPlan(
  store: IfoodPlanStore,
  request: SaveIfoodPlanRequest,
): Promise<IfoodPlanView> {
  return store.inStoreTx(request.userId, request.storeId, (tx) => saveInTx(tx, request));
}

async function saveInTx(tx: IfoodPlanTx, request: SaveIfoodPlanRequest): Promise<IfoodPlanView> {
  const storeCreatedDate = await tx.readStoreCreatedDate();
  if (storeCreatedDate === null) throw storeNotFound(request.storeId);
  const { input, today } = request;
  const existing = await tx.listPlans();
  const validity = resolveValidFromDate({
    existingCount: existing.length,
    storeCreatedDate,
    requested: input.validFromDate,
    today,
  });
  if (!validity.ok) throw invalidValidFromDate(input.validFromDate, validity.reason);
  const { planType, commissionRate } = input;
  await tx.upsertPlan({ planType, commissionRate, validFromDate: validity.validFromDate });
  return effectivePlanAfterSave(await tx.listPlans(), today, request.storeId);
}

// A linha gravada vale desde hoje ou antes, então sempre há plano vigente depois de gravar.
function effectivePlanAfterSave(
  periods: readonly IfoodPlanPeriod[],
  today: string,
  storeId: string,
): IfoodPlanView {
  const effective = selectEffectiveIfoodPlan(periods, today);
  if (effective === null) {
    throw new Error(`store ${storeId} has no effective iFood plan on ${today} right after saving`);
  }
  return effective;
}

function invalidValidFromDate(
  requested: string | undefined,
  reason: PlanValidityRejection,
): ValidationError {
  return new ValidationError(
    { validFromDate: INVALID_DATE_MESSAGE },
    `validFromDate ${JSON.stringify(requested)} rejected (${reason}); expected between store creation date and today`,
  );
}
