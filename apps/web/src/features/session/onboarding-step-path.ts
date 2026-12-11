import type { OnboardingStep } from '@audry/contracts/me';

const ONBOARDING_PATH_PREFIX = '/cadastro/';
const HOME_PATH = '/';

// Tela de cada passo. O passo 2 (`plan`) nasce na plan 01-12; até lá a sessão com loja criada e
// cadastro em aberto fica na Início (o resumo da loja já funciona sem o plano).
const STEP_PATHS: Readonly<Record<OnboardingStep, string>> = {
  store: '/cadastro/1',
  plan: HOME_PATH,
  home: HOME_PATH,
};

/** Caminho da tela do passo. Exemplo: onboardingStepPath('store') === '/cadastro/1' */
export function onboardingStepPath(step: OnboardingStep): string {
  return STEP_PATHS[step];
}

/**
 * Para onde a guarda manda a sessão (UI-SPEC, "Rotas e guardas"), ou null para ficar. Cadastro
 * concluído em `/cadastro/*` → `/`; cadastro em aberto fora do passo certo → o passo certo.
 * Exemplo: onboardingRedirectTarget('/', 'store') === '/cadastro/1'
 */
export function onboardingRedirectTarget(pathname: string, step: OnboardingStep): string | null {
  if (step === 'home') return pathname.startsWith(ONBOARDING_PATH_PREFIX) ? HOME_PATH : null;
  const stepPath = onboardingStepPath(step);
  return pathname === stepPath ? null : stepPath;
}
