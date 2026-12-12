import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Button } from '../../components/ui/Button';
import { messages } from '../../lib/messages';
import { ErrorScreen } from './ErrorScreen';
import { ForbiddenPage } from './ForbiddenPage';
import { NotFoundPage } from './NotFoundPage';

/** Recarrega a página (a ação de "Recarregar a página"). Trocável nos testes. */
export type PageReloader = () => void;

function reloadPage(): void {
  window.location.reload();
}

/**
 * `errorElement` de cada rota (UI-SPEC G): 404 do router → "Não achamos essa página."; 403 → "Você
 * não tem acesso a essa loja."; qualquer outro erro de renderização → "Algo deu errado aqui. Tente
 * de novo." com "Recarregar a página". Nunca mostra o erro técnico.
 * Exemplo: { path: 'minha-loja', element: <MyStorePage />, errorElement: <RouteErrorBoundary /> }
 */
export function RouteErrorBoundary({
  onReload = reloadPage,
}: {
  readonly onReload?: PageReloader;
}) {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  if (isRouteErrorResponse(error) && error.status === 403) return <ForbiddenPage />;
  return (
    <ErrorScreen
      title={messages.global.renderError}
      action={
        <Button type="button" onClick={onReload}>
          {messages.global.reload}
        </Button>
      }
    />
  );
}
