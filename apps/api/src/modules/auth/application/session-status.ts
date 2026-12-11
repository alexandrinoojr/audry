/**
 * Diz se a sessão do Supabase Auth (session_id do JWT) ainda existe no servidor. É o que faz o
 * logout e a revogação por reuso valerem na hora, sem esperar o JWT de 15 min expirar
 * (decisão 4 do dono). Implementação real: `createDbSessionStatus`; testes: `FakeSessionStatus`.
 * Exemplo: if (!(await sessionStatus.isActive(sessionId))) throw new UnauthorizedError(...)
 */
export interface SessionStatus {
  isActive(sessionId: string): Promise<boolean>;
}
