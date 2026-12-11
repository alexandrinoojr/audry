import type { StoreProfileInput } from '@audry/contracts/onboarding';
import type { VerifiedAccessToken } from '../../auth/application/token-verifier';
import type { CreatedStore, OwnerProfile, StoreCreator } from './store-creator';

/** Perfil do dono a partir da sessão: e-mail e nome vêm só do JWT verificado (T-01-38). */
export function ownerProfileFrom(session: VerifiedAccessToken): OwnerProfile {
  return { email: session.email, fullName: session.fullName ?? null };
}

/**
 * Caso de uso do passo 1 do cadastro (CONTA-06, D-05): cria a loja do usuário da sessão com o
 * corpo já validado pelo `StoreProfileInputSchema`.
 * Exemplo: const store = await createStoreForSession(services.storeCreator, c.var.session, input);
 */
export function createStoreForSession(
  creator: StoreCreator,
  session: VerifiedAccessToken,
  input: StoreProfileInput,
): Promise<CreatedStore> {
  return creator.create(session.userId, ownerProfileFrom(session), input);
}
