import type { StoreProfileInput } from '@audry/contracts/onboarding';
import type { StoreProfileUpdater } from '../../src/modules/stores/application/update-store-profile';

/**
 * StoreProfileUpdater falso: cada loja tem um dono; só ele grava (como a RLS), e o último perfil
 * gravado fica guardado para o teste conferir.
 * Exemplo: updater.addStore(OWNER_IDENTITY.userId, storeId); updater.profileOf(storeId)
 */
export class FakeStoreProfileUpdater implements StoreProfileUpdater {
  private readonly owners = new Map<string, string>();
  private readonly profiles = new Map<string, StoreProfileInput>();

  addStore(ownerId: string, storeId: string): void {
    this.owners.set(storeId, ownerId);
  }

  profileOf(storeId: string): StoreProfileInput | null {
    return this.profiles.get(storeId) ?? null;
  }

  async update(userId: string, storeId: string, input: StoreProfileInput): Promise<boolean> {
    if (this.owners.get(storeId) !== userId) return false;
    this.profiles.set(storeId, input);
    return true;
  }
}
