import { Navigate, Outlet, useLocation } from 'react-router';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Spinner } from '../../../components/ui/Spinner';
import { ApiError } from '../../../lib/api-error';
import { messages } from '../../../lib/messages';
import { useMe } from '../hooks/use-me';

function isSignedOut(error: Error): boolean {
  return error instanceof ApiError && error.status === 401;
}

function loginPathFor(pathname: string, search: string): string {
  return `/entrar?next=${encodeURIComponent(`${pathname}${search}`)}`;
}

/**
 * Guarda de UX das telas autenticadas (a autorização é do back-end): sem sessão vai para
 * `/entrar?next=<caminho atual>`; com sessão renderiza a rota filha.
 * Exemplo: { element: <RequireSession />, children: [{ index: true, element: <Home /> }] }
 */
export function RequireSession() {
  const me = useMe();
  const location = useLocation();
  if (me.isPending) return <Spinner />;
  if (me.isError && isSignedOut(me.error)) {
    return <Navigate to={loginPathFor(location.pathname, location.search)} replace />;
  }
  if (me.isError) return <SessionLoadError onRetry={() => void me.refetch()} />;
  return <Outlet />;
}

function SessionLoadError({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <Alert tone="error">{messages.global.offline}</Alert>
      <Button type="button" variant="secondary" onClick={onRetry}>
        {messages.global.retry}
      </Button>
    </main>
  );
}
