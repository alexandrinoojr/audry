import { Navigate, Outlet, useLocation } from 'react-router';
import { useMe } from '../hooks/use-me';
import { onboardingRedirectTarget } from '../onboarding-step-path';

/**
 * Guarda de UX do cadastro, abaixo do `RequireSession` (que já garantiu o `/me`): lê o `nextStep`
 * e leva a sessão ao passo certo. A autorização continua sendo do back-end.
 * Exemplo: { element: <OnboardingRedirect />, children: [{ index: true, element: <HomePage /> }] }
 */
export function OnboardingRedirect() {
  const me = useMe();
  const location = useLocation();
  if (!me.isSuccess) return null;
  const target = onboardingRedirectTarget(location.pathname, me.data.nextStep);
  if (target !== null) return <Navigate to={target} replace />;
  return <Outlet />;
}
