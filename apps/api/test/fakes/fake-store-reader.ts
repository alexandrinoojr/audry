import type { StoreSummary } from '@audry/contracts/store';
import type { StoreReader } from '../../src/modules/stores/application/store-reader';

/**
 * StoreReader falso: cada loja tem um dono; só ele lê o resumo, e qualquer outro recebe null,
 * como a RLS faz. Grava cada leitura para o teste conferir.
 * Exemplo: reader.addStore(OWNER_IDENTITY.userId, summary); reader.reads.length
 */
export class FakeStoreReader implements StoreReader {
  readonly reads: { readonly userId: string; readonly storeId: string }[] = [];
  private readonly stores = new Map<string, { ownerId: string; summary: StoreSummary }>();

  addStore(ownerId: string, summary: StoreSummary): void {
    this.stores.set(summary.id, { ownerId, summary });
  }

  async readSummary(userId: string, storeId: string): Promise<StoreSummary | null> {
    this.reads.push({ userId, storeId });
    const entry = this.stores.get(storeId);
    return entry?.ownerId === userId ? entry.summary : null;
  }
}
