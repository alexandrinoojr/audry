import type { MeReader, MeSnapshot } from '../../src/modules/me/application/me-reader';

/**
 * MeReader falso: devolve o retrato cadastrado para o usuário, ou `{ store: null, nextStep: 'store' }`.
 * Exemplo: reader.setSnapshot(userId, { store: { id: storeId, name: 'Marmitaria Exemplo' }, nextStep: 'plan' });
 */
export class FakeMeReader implements MeReader {
  readonly readUserIds: string[] = [];
  private readonly snapshots = new Map<string, MeSnapshot>();

  setSnapshot(userId: string, snapshot: MeSnapshot): void {
    this.snapshots.set(userId, snapshot);
  }

  async readMe(userId: string): Promise<MeSnapshot> {
    this.readUserIds.push(userId);
    return this.snapshots.get(userId) ?? { store: null, nextStep: 'store' };
  }
}
