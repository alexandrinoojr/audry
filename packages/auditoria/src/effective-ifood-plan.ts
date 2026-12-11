// Plano do iFood vigente numa data (D-09): `store_ifood_plan` guarda histórico, uma linha por
// plano com a data em que passou a valer, e a regra 2 compara cada pedido com o plano daquele dia.

export type IfoodPlanType = 'basic' | 'delivery';

/**
 * Um período do histórico de plano. `commissionRate` é texto decimal (`'0.2300'`) para não perder
 * precisão, igual ao `numeric(7,4)` do banco; `validFromDate` é `AAAA-MM-DD` no fuso de São Paulo.
 */
export type IfoodPlanPeriod = {
  planType: IfoodPlanType;
  commissionRate: string;
  validFromDate: string;
};

const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Verdadeiro só para `AAAA-MM-DD` que existe no calendário (recusa `2026-02-30`). */
function isCalendarDate(value: string): boolean {
  const match = CALENDAR_DATE_PATTERN.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function assertCalendarDate(value: string, field: string): void {
  if (isCalendarDate(value)) return;
  throw new Error(
    `${field} inválida: ${JSON.stringify(value)}; esperado AAAA-MM-DD (ex.: 2026-12-11)`,
  );
}

/**
 * Devolve o período com a maior `validFromDate` menor ou igual a `onDate`, ou `null` quando
 * nenhum período começou até essa data (a loja fica com plano "a confirmar").
 * Datas `AAAA-MM-DD` comparam certo como texto, então não há conversão de fuso aqui.
 *
 * @example
 * selectEffectiveIfoodPlan(
 *   [{ planType: 'basic', commissionRate: '0.1200', validFromDate: '2026-01-01' },
 *    { planType: 'delivery', commissionRate: '0.2300', validFromDate: '2026-06-01' }],
 *   '2026-03-15',
 * ); // → o período 'basic'
 */
export function selectEffectiveIfoodPlan(
  periods: readonly IfoodPlanPeriod[],
  onDate: string,
): IfoodPlanPeriod | null {
  assertCalendarDate(onDate, 'onDate');
  let effective: IfoodPlanPeriod | null = null;
  for (const period of periods) {
    assertCalendarDate(period.validFromDate, 'validFromDate');
    if (period.validFromDate > onDate) continue;
    if (effective === null || period.validFromDate > effective.validFromDate) effective = period;
  }
  return effective;
}
