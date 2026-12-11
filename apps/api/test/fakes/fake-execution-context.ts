/**
 * ExecutionContext falso do Worker: guarda as tarefas do `waitUntil` para o teste esperar por elas.
 * Exemplo: const ctx = new FakeExecutionContext(); await app.request(path, init, env, ctx); await ctx.settle();
 */
export class FakeExecutionContext {
  readonly pendingTasks: Promise<unknown>[] = [];
  readonly props: Record<string, never> = {};

  waitUntil(promise: Promise<unknown>): void {
    this.pendingTasks.push(promise);
  }

  passThroughOnException(): void {
    // Sem efeito no teste: não existe "origem" para onde repassar.
  }

  /** Espera todas as tarefas agendadas (sucesso ou falha). */
  async settle(): Promise<void> {
    await Promise.allSettled(this.pendingTasks);
  }
}
