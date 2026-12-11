import type { StoreSummary } from '@audry/contracts/store';

/**
 * Lê o resumo de uma loja como o usuário da sessão (RLS), com o plano do iFood vigente hoje em
 * São Paulo (ou null, "a confirmar"). Loja de outro dono ou inexistente devolve null, sem
 * diferença (CONTA-12). Implementação real: `createDbStoreReader`;
 * testes: `FakeStoreReader`.
 * Exemplo: const store = await reader.readSummary(session.userId, storeId);
 */
export interface StoreReader {
  readSummary(userId: string, storeId: string): Promise<StoreSummary | null>;
}
