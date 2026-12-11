import {
  type OnboardingCreated,
  OnboardingCreatedSchema,
  type StoreProfileInput,
} from '@audry/contracts/onboarding';
import type { ApiClient } from '../../../lib/api-client';

/**
 * Passo 1 do cadastro: `POST /api/v1/onboarding` com o corpo já validado pelo mesmo schema da API.
 * Exemplo: const { store } = await createStore(apiClient, input);
 */
export function createStore(
  apiClient: ApiClient,
  input: StoreProfileInput,
): Promise<OnboardingCreated> {
  return apiClient.request('/onboarding', {
    method: 'POST',
    body: input,
    schema: OnboardingCreatedSchema,
  });
}
