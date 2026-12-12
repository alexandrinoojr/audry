import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppShell } from '../components/ui/AppShell';
import type { AppRouteHandle } from '../components/ui/page-help';
import { ConfirmMagicLinkPage } from '../features/auth/containers/ConfirmMagicLinkPage';
import { LoginPage } from '../features/auth/containers/LoginPage';
import { HomePage } from '../features/home/containers/HomePage';
import { OnboardingPlanStep } from '../features/onboarding/containers/OnboardingPlanStep';
import { OnboardingPromotionsStep } from '../features/onboarding/containers/OnboardingPromotionsStep';
import { OnboardingStoreStep } from '../features/onboarding/containers/OnboardingStoreStep';
import { OnboardingRedirect } from '../features/session/containers/OnboardingRedirect';
import { RequireSession } from '../features/session/containers/RequireSession';
import { MyStorePage } from '../features/store/containers/MyStorePage';
import { helpArticleUrl } from '../lib/help-articles';
import { messages } from '../lib/messages';

// "?" das telas da casca (TopBar no celular, cabeçalho da página a partir de 768px).
const HOME_HANDLE: AppRouteHandle = {
  help: { topic: messages.home.helpTopic, href: helpArticleUrl('primeiros-passos') },
};

/**
 * Rotas do app (UI-SPEC, "Rotas e guardas"). `/entrar` e `/entrar/confirmar` são públicas; o resto fica sob
 * `RequireSession` (sem sessão → /entrar) e `OnboardingRedirect` (cadastro em aberto → passo certo;
 * concluído em /cadastro/* → /). Início e Minha loja ficam na casca do app (`AppShell`, D-19); o
 * cadastro tem o cabeçalho próprio. As guardas só cuidam da UX: a autorização é sempre do back-end.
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
          {
            element: <AppShell />,
            children: [
              { index: true, element: <HomePage />, handle: HOME_HANDLE },
              { path: 'minha-loja', element: <MyStorePage />, handle: HOME_HANDLE },
            ],
          },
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
