import type { OnboardingCompleter } from '../../src/modules/stores/application/complete-onboarding';

/**
 * OnboardingCompleter falso: cada loja tem um dono; só ele conclui (como a RLS), e a conclusão
 * fica gravada para o teste conferir.
 * Exemplo: completer.addStore(OWNER_IDENTITY.userId, storeId); completer.isCompleted(storeId)
 */
export class FakeOnboardingCompleter implements OnboardingCompleter {
  private readonly owners = new Map<string, string>();
  private readonly completed = new Set<string>();

  addStore(ownerId: string, storeId: string): void {
    this.owners.set(storeId, ownerId);
  }

  isCompleted(storeId: string): boolean {
    return this.completed.has(storeId);
  }

  async complete(userId: string, storeId: string): Promise<boolean> {
    if (this.owners.get(storeId) !== userId) return false;
    this.completed.add(storeId);
    return true;
  }
}
