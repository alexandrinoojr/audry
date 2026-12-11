import type { OnboardingStep } from '@audry/contracts/me';

/** O que decide o passo do cadastro: se a conta já tem loja, se já informou o plano e se concluiu. */
export type OnboardingProgress = {
  readonly hasStore: boolean;
  /** Há pelo menos uma linha em store_ifood_plans. "Faço depois" e "Não sei meu plano" não gravam. */
  readonly hasPlan: boolean;
  readonly onboardingCompleted: boolean;
};

/**
 * Próxima tela do cadastro (UI-SPEC, "Rotas e guardas"): sem loja → `store` (/cadastro/1); loja
 * sem plano e cadastro em aberto → `plan` (/cadastro/2); loja com plano e cadastro em aberto →
 * `promotions` (/cadastro/3); cadastro concluído → `home` (/). Função pura.
 * Exemplo: nextOnboardingStep({ hasStore: true, hasPlan: true, onboardingCompleted: false }) === 'promotions'
 */
export function nextOnboardingStep(progress: OnboardingProgress): OnboardingStep {
  if (!progress.hasStore) return 'store';
  if (progress.onboardingCompleted) return 'home';
  return progress.hasPlan ? 'promotions' : 'plan';
}
