import type { OnboardingStep } from '@audry/contracts/me';

/** Loja resumida do usuário (o que a casca do app precisa para decidir a próxima tela). */
export type StoreSummary = {
  readonly id: string;
  readonly name: string;
};

/** O que o banco sabe do usuário logado: a loja (ou null) e o próximo passo do cadastro. */
export type MeSnapshot = {
  readonly store: StoreSummary | null;
  readonly nextStep: OnboardingStep;
};

/**
 * Lê o estado do usuário sob RLS (`withUserTx`). Implementação real: `createDbMeReader`;
 * testes: `FakeMeReader`.
 * Exemplo: const { store, nextStep } = await meReader.readMe(session.userId);
 */
export interface MeReader {
  readMe(userId: string): Promise<MeSnapshot>;
}
