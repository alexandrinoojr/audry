import type { SessionStatus } from '../../src/modules/auth/application/session-status';

/**
 * SessionStatus falso: só as sessões ativadas respondem true. `end(id)` simula o logout no servidor.
 * Exemplo: const status = new FakeSessionStatus(); status.activate(sessionId); status.end(sessionId);
 */
export class FakeSessionStatus implements SessionStatus {
  readonly checkedSessionIds: string[] = [];
  private readonly activeSessionIds = new Set<string>();

  activate(sessionId: string): void {
    this.activeSessionIds.add(sessionId);
  }

  end(sessionId: string): void {
    this.activeSessionIds.delete(sessionId);
  }

  async isActive(sessionId: string): Promise<boolean> {
    this.checkedSessionIds.push(sessionId);
    return this.activeSessionIds.has(sessionId);
  }
}
