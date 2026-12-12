import { createBrowserRouter, type RouteObject } from 'react-router';
import { ConfirmMagicLinkPage } from '../features/auth/containers/ConfirmMagicLinkPage';
import { LoginPage } from '../features/auth/containers/LoginPage';
import { HomePage } from '../features/home/containers/HomePage';
import { OnboardingPlanStep } from '../features/onboarding/containers/OnboardingPlanStep';
import { OnboardingPromotionsStep } from '../features/onboarding/containers/OnboardingPromotionsStep';
import { OnboardingStoreStep } from '../features/onboarding/containers/OnboardingStoreStep';
import { OnboardingRedirect } from '../features/session/containers/OnboardingRedirect';
import { RequireSession } from '../features/session/containers/RequireSession';

/**
 * Rotas do app (UI-SPEC, "Rotas e guardas"). `/entrar` e `/entrar/confirmar` são públicas; o resto fica sob
 * `RequireSession` (sem sessão → /entrar) e `OnboardingRedirect` (cadastro em aberto → passo certo;
 * concluído em /cadastro/* → /). As guardas só cuidam da UX: a autorização é sempre do back-end.
 * Exemplo nos testes: createMemoryRouter(APP_ROUTES, { initialEntries: ['/entrar'] })
 */
export const APP_ROUTES: RouteObject[] = [
  { path: '/entrar', element: <LoginPage /> },
  { path: '/entrar/confirmar', element: <ConfirmMagicLinkPage /> },
  {
    path: '/',
    element: <RequireSession />,
    children: [
      {
        element: <OnboardingRedirect />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'cadastro/1', element: <OnboardingStoreStep /> },
          { path: 'cadastro/2', element: <OnboardingPlanStep /> },
          { path: 'cadastro/3', element: <OnboardingPromotionsStep /> },
        ],
      },
    ],
  },
];

/** Router do navegador. Exemplo: const router = createAppRouter(); router.navigate('/entrar') */
export function createAppRouter() {
  return createBrowserRouter(APP_ROUTES);
}

export type AppRouter = ReturnType<typeof createAppRouter>;
