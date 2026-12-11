import type { StoreProfileInput } from '@audry/contracts/onboarding';
import type {
  CreatedStore,
  OwnerProfile,
  StoreCreator,
} from '../../src/modules/onboarding/application/store-creator';
import { ConflictError } from '../../src/shared/errors';

/** Uma chamada recebida pelo fake: quem pediu, com que perfil e com que corpo. */
export type RecordedStoreCreation = {
  readonly userId: string;
  readonly profile: OwnerProfile;
  readonly input: StoreProfileInput;
};

/**
 * StoreCreator falso em memória: uma loja por usuário, como o banco. A segunda lança
 * ConflictError STORE_ALREADY_EXISTS. Grava cada chamada para o teste conferir.
 * Exemplo: creator.calls[0]?.profile.email === OWNER_IDENTITY.email
 */
export class FakeStoreCreator implements StoreCreator {
  readonly calls: RecordedStoreCreation[] = [];
  private readonly storesByUser = new Map<string, CreatedStore>();
  private nextIdSuffix = 1;

  async create(
    userId: string,
    profile: OwnerProfile,
    input: StoreProfileInput,
  ): Promise<CreatedStore> {
    this.calls.push({ userId, profile, input });
    if (this.storesByUser.has(userId)) {
      throw new ConflictError('STORE_ALREADY_EXISTS', `fake: ${userId} already owns a store`);
    }
    const store = { id: this.nextStoreId(), name: input.name };
    this.storesByUser.set(userId, store);
    return store;
  }

  private nextStoreId(): string {
    const suffix = String(this.nextIdSuffix++).padStart(12, '0');
    return `55555555-5555-4555-8555-${suffix}`;
  }
}
