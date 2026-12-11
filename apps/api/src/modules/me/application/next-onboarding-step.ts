import type { OnboardingStep } from '@audry/contracts/me';

/** O que decide o passo do cadastro: se a conta já tem loja e se o cadastro foi concluído. */
export type OnboardingProgress = {
  readonly hasStore: boolean;
  readonly onboardingCompleted: boolean;
};

/**
 * Próxima tela do cadastro (UI-SPEC, "Rotas e guardas"): sem loja → `store` (/cadastro/1); loja
 * criada e cadastro em aberto → `plan` (/cadastro/2); cadastro concluído → `home` (/).
 * Função pura; a plan 01-12 acrescenta o passo `promotions`.
 * Exemplo: nextOnboardingStep({ hasStore: true, onboardingCompleted: false }) === 'plan'
 */
export function nextOnboardingStep(progress: OnboardingProgress): OnboardingStep {
  if (!progress.hasStore) return 'store';
  return progress.onboardingCompleted ? 'home' : 'plan';
}
