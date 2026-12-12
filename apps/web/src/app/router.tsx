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
import { NotFoundPage } from './errors/NotFoundPage';
import { RouteErrorBoundary } from './errors/RouteErrorBoundary';

// Erro dentro de uma tela da casca fica no conteúdo (o menu continua); fora dela, tela inteira.
const ROUTE_ERROR = <RouteErrorBoundary />;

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
  { path: '/entrar', element: <LoginPage />, errorElement: ROUTE_ERROR },
  { path: '/entrar/confirmar', element: <ConfirmMagicLinkPage />, errorElement: ROUTE_ERROR },
  {
    path: '/',
    element: <RequireSession />,
    errorElement: ROUTE_ERROR,
    children: [
      {
        element: <OnboardingRedirect />,
        children: [
          {
            element: <AppShell />,
            children: [
              {
                index: true,
                element: <HomePage />,
                handle: HOME_HANDLE,
                errorElement: ROUTE_ERROR,
              },
              {
                path: 'minha-loja',
                element: <MyStorePage />,
                handle: HOME_HANDLE,
                errorElement: ROUTE_ERROR,
              },
              // Rota desconhecida: a mesma tela da loja de outra pessoa (T-01-48), dentro da casca,
              // então "Sair da conta" continua à mão (CONTA-05). Sem sessão, a guarda leva ao login.
              { path: '*', element: <NotFoundPage />, handle: HOME_HANDLE },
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
