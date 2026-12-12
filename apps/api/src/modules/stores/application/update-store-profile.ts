import type { StoreProfileInput } from '@audry/contracts/onboarding';
import { storeNotFound } from './store-not-found';

/**
 * Grava nome, cidade, cardápio e canais da loja como o usuário da sessão (RLS). Devolve false se
 * a loja não existe ou é de outro dono, sem diferença. Implementação real:
 * `createDbStoreProfileUpdater`; testes: `FakeStoreProfileUpdater`.
 * Exemplo: const updated = await updater.update(userId, storeId, input);
 */
export interface StoreProfileUpdater {
  update(userId: string, storeId: string, input: StoreProfileInput): Promise<boolean>;
}

/** Quem edita, qual loja e o perfil novo (já validado pelo `StoreProfileInputSchema`). */
export type UpdateStoreProfileRequest = {
  readonly userId: string;
  readonly storeId: string;
  readonly input: StoreProfileInput;
};

/**
 * Edita o perfil da loja depois do cadastro (Minha loja e passo 1 com a loja criada; decisão do
 * dono em 2026-12-12). Loja alheia, inexistente ou id fora do formato → o mesmo 404 (CONTA-12).
 * Exemplo: await updateStoreProfile(services.storeProfileUpdater, { userId, storeId, input });
 */
export async function updateStoreProfile(
  updater: StoreProfileUpdater,
  request: UpdateStoreProfileRequest,
): Promise<void> {
  const updated = await updater.update(request.userId, request.storeId, request.input);
  if (!updated) throw storeNotFound(request.storeId);
}
