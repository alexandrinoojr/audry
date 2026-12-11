import type { OnboardingStep } from '@audry/contracts/me';

const ONBOARDING_PATH_PREFIX = '/cadastro/';
const HOME_PATH = '/';

// Tela de cada passo. O passo 3 (`promotions`, /cadastro/3) nasce na plan 01-13; até lá a sessão
// que já gravou o plano fica na Início (o resumo da loja já mostra o plano).
const STEP_PATHS: Readonly<Record<OnboardingStep, string>> = {
  store: '/cadastro/1',
  plan: '/cadastro/2',
  promotions: HOME_PATH,
  home: HOME_PATH,
};

// Com a loja criada e o cadastro em aberto, o dono anda livre entre as telas dos passos:
// "Voltar ao passo anterior" (com os dados salvos) e "Faço depois" (pula sem gravar, D-03).
const OPEN_ONBOARDING_PATHS: ReadonlySet<string> = new Set([
  STEP_PATHS.store,
  STEP_PATHS.plan,
  STEP_PATHS.promotions,
]);

/** Caminho da tela do passo. Exemplo: onboardingStepPath('store') === '/cadastro/1' */
export function onboardingStepPath(step: OnboardingStep): string {
  return STEP_PATHS[step];
}

/**
 * Para onde a guarda manda a sessão (UI-SPEC, "Rotas e guardas"), ou null para ficar. Sem loja →
 * só o passo 1; cadastro concluído em `/cadastro/*` → `/`; loja criada e cadastro em aberto →
 * qualquer tela dos passos fica, e o resto vai ao passo certo (retoma de onde parou).
 * Exemplo: onboardingRedirectTarget('/', 'store') === '/cadastro/1'
 */
export function onboardingRedirectTarget(pathname: string, step: OnboardingStep): string | null {
  if (step === 'home') return pathname.startsWith(ONBOARDING_PATH_PREFIX) ? HOME_PATH : null;
  if (step === 'store') return pathname === STEP_PATHS.store ? null : STEP_PATHS.store;
  return OPEN_ONBOARDING_PATHS.has(pathname) ? null : onboardingStepPath(step);
}
