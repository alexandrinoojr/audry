import type { StoreProfileInput } from '@audry/contracts/onboarding';

/** Dados do dono que vão para o perfil: sempre do JWT verificado, nunca do corpo. */
export type OwnerProfile = {
  readonly email: string;
  readonly fullName: string | null;
};

/** Loja recém-criada (o que a rota devolve). */
export type CreatedStore = {
  readonly id: string;
  readonly name: string;
};

/**
 * Cria perfil, loja e vínculo de dono numa transação só. Uma segunda loja para a mesma conta
 * lança `ConflictError('STORE_ALREADY_EXISTS')`. Implementação real: `createDbStoreCreator`;
 * testes: `FakeStoreCreator`.
 * Exemplo: const store = await creator.create(userId, { email, fullName: null }, input);
 */
export interface StoreCreator {
  create(userId: string, profile: OwnerProfile, input: StoreProfileInput): Promise<CreatedStore>;
}
