/** O que decide a data de início de uma linha do plano. Datas em `AAAA-MM-DD` (São Paulo). */
export type PlanValidityRequest = {
  /** Linhas que a loja já tem no histórico do plano. */
  readonly existingCount: number;
  /** Data do cadastro da loja. */
  readonly storeCreatedDate: string;
  /** Data informada pelo dono (Minha loja, "Mudou de plano?"), ou undefined. */
  readonly requested: string | undefined;
  readonly today: string;
};

/** Por que a data informada foi recusada (vira erro do campo `validFromDate`). */
export type PlanValidityRejection = 'future_date' | 'before_store_created';

export type PlanValidityResult =
  | { readonly ok: true; readonly validFromDate: string }
  | { readonly ok: false; readonly reason: PlanValidityRejection };

/**
 * Desde quando vale a linha do plano que vai ser gravada (D-09 e decisão 5 do dono):
 * - primeira linha da loja → data do cadastro (o dono já tinha esse plano antes de entrar);
 * - linhas seguintes → a data informada, ou hoje; nunca no futuro nem antes do cadastro.
 * `AAAA-MM-DD` compara certo como texto. Função pura.
 * Exemplo: resolveValidFromDate({ existingCount: 0, storeCreatedDate: '2026-12-01', requested: undefined, today: '2026-12-11' })
 *   → { ok: true, validFromDate: '2026-12-01' }
 */
export function resolveValidFromDate(request: PlanValidityRequest): PlanValidityResult {
  const { storeCreatedDate, requested, today } = request;
  if (request.existingCount === 0) return { ok: true, validFromDate: storeCreatedDate };
  if (requested === undefined) return { ok: true, validFromDate: defaultChangeDate(request) };
  if (requested > today) return { ok: false, reason: 'future_date' };
  if (requested < storeCreatedDate) return { ok: false, reason: 'before_store_created' };
  return { ok: true, validFromDate: requested };
}

// Hoje, salvo se o relógio do Worker ainda estiver no dia anterior ao do banco (virada de dia):
// nunca antes do cadastro.
function defaultChangeDate(request: PlanValidityRequest): string {
  if (request.today < request.storeCreatedDate) return request.storeCreatedDate;
  return request.today;
}
