import { storeNotFound } from './store-not-found';

/**
 * Marca o cadastro da loja como concluído, como o usuário da sessão (RLS). Devolve false se a
 * loja não existe ou é de outro dono. Implementação real: `createDbOnboardingCompleter`;
 * testes: `FakeOnboardingCompleter`.
 * Exemplo: const done = await completer.complete(userId, storeId);
 */
export interface OnboardingCompleter {
  complete(userId: string, storeId: string): Promise<boolean>;
}

/** Quem conclui e qual loja. */
export type CompleteOnboardingRequest = { readonly userId: string; readonly storeId: string };

/**
 * Conclui o cadastro (D-01, D-03): "Concluir cadastro", "Não ativei nenhuma promoção" e "Faço
 * depois" do passo 3. Idempotente; loja alheia ou inexistente → 404 igual (CONTA-12).
 * Exemplo: await completeOnboarding(services.onboardingCompleter, { userId, storeId });
 */
export async function completeOnboarding(
  completer: OnboardingCompleter,
  request: CompleteOnboardingRequest,
): Promise<void> {
  const completed = await completer.complete(request.userId, request.storeId);
  if (!completed) throw storeNotFound(request.storeId);
}
