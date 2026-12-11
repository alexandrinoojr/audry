import {
  type IfoodPlanInput,
  type IfoodPlanView,
  IfoodPlanViewSchema,
  type IfoodReferencePlans,
  IfoodReferencePlansSchema,
} from '@audry/contracts/ifood-plan';
import type { ApiClient } from '../../../lib/api-client';

/**
 * Comissão de referência de cada plano (`GET /api/v1/reference/ifood-plans`, D-06): o app nunca
 * fixa esses números. Exemplo: const { plans } = await fetchIfoodReferencePlans(apiClient);
 */
export function fetchIfoodReferencePlans(apiClient: ApiClient): Promise<IfoodReferencePlans> {
  return apiClient.request('/reference/ifood-plans', { schema: IfoodReferencePlansSchema });
}

/**
 * Grava o plano da loja (`PUT /api/v1/stores/:storeId/ifood-plan`) e devolve o plano vigente.
 * Exemplo: await saveIfoodPlan(apiClient, storeId, { planType: 'delivery', commissionRate: '0.2300' });
 */
export function saveIfoodPlan(
  apiClient: ApiClient,
  storeId: string,
  input: IfoodPlanInput,
): Promise<IfoodPlanView> {
  return apiClient.request(`/stores/${encodeURIComponent(storeId)}/ifood-plan`, {
    method: 'PUT',
    body: input,
    schema: IfoodPlanViewSchema,
  });
}
