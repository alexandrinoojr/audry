import type { IfoodPlanType, IfoodReferencePlans } from '@audry/contracts/ifood-plan';
import { type UseQueryResult, useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../../app/app-services';
import { fetchIfoodReferencePlans } from '../api/ifood-plan-api';

const REFERENCE_PLANS_QUERY_KEY = ['reference', 'ifood-plans'] as const;

/**
 * Valores de referência da comissão vindos da API (D-06). Mudam raramente: ficam no cache da sessão.
 * Exemplo: const references = useIfoodReferencePlans(); referenceRateFor(references.data, 'delivery')
 */
export function useIfoodReferencePlans(): UseQueryResult<IfoodReferencePlans, Error> {
  const apiClient = useApiClient();
  return useQuery({
    queryKey: REFERENCE_PLANS_QUERY_KEY,
    queryFn: () => fetchIfoodReferencePlans(apiClient),
    staleTime: Number.POSITIVE_INFINITY,
  });
}

/**
 * Comissão de referência de um plano, ou null se a API não devolveu (o campo fica vazio).
 * Exemplo: referenceRateFor({ plans: [{ planType: 'basic', commissionRate: '0.1200' }] }, 'basic') === '0.1200'
 */
export function referenceRateFor(
  references: IfoodReferencePlans | undefined,
  planType: IfoodPlanType,
): string | null {
  const plan = references?.plans.find((reference) => reference.planType === planType);
  return plan?.commissionRate ?? null;
}
