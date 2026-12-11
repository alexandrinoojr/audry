import { createBrowserRouter, type RouteObject } from 'react-router';
import { ConfirmMagicLinkPage } from '../features/auth/containers/ConfirmMagicLinkPage';
import { LoginPage } from '../features/auth/containers/LoginPage';
import { RequireSession } from '../features/session/containers/RequireSession';

// Marcador da área logada até a casca do app (01-14) e o cadastro (01-11) chegarem.
function SignedInPlaceholder() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <h1 className="text-heading font-bold">Audry</h1>
    </main>
  );
}

/**
 * Rotas do app (UI-SPEC, "Rotas e guardas"). `/entrar` e `/entrar/confirmar` são públicas; o resto fica sob
 * `RequireSession`, que só cuida da UX: a autorização é sempre do back-end.
 * Exemplo nos testes: createMemoryRouter(APP_ROUTES, { initialEntries: ['/entrar'] })
 */
export const APP_ROUTES: RouteObject[] = [
  { path: '/entrar', element: <LoginPage /> },
  { path: '/entrar/confirmar', element: <ConfirmMagicLinkPage /> },
  {
    path: '/',
    element: <RequireSession />,
    children: [{ index: true, element: <SignedInPlaceholder /> }],
  },
];

/** Router do navegador. Exemplo: const router = createAppRouter(); router.navigate('/entrar') */
export function createAppRouter() {
  return createBrowserRouter(APP_ROUTES);
}

export type AppRouter = ReturnType<typeof createAppRouter>;
