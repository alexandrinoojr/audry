/** Loja resumida do usuário (o que a casca do app precisa para decidir a próxima tela). */
export type StoreSummary = {
  readonly id: string;
  readonly name: string;
};

/** O que o banco sabe do usuário logado. A plan 01-11 amplia com o passo do cadastro. */
export type MeSnapshot = {
  readonly store: StoreSummary | null;
};

/**
 * Lê o estado do usuário sob RLS (`withUserTx`). Implementação real: `createDbMeReader`;
 * testes: `FakeMeReader`.
 * Exemplo: const { store } = await meReader.readMe(session.userId);
 */
export interface MeReader {
  readMe(userId: string): Promise<MeSnapshot>;
}
