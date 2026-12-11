import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { messages } from '../../../lib/messages';
import { useLogout } from '../hooks/use-logout';

/**
 * "Sair da conta" (`ghost`, `md`) com o estado "Saindo…" e o aviso de falha de rede logo abaixo
 * (UI-SPEC F). Usado no cabeçalho do cadastro e na Início até a casca do app (01-14).
 * Exemplo: <header><Logo /><SignOutButton /></header>
 */
export function SignOutButton() {
  const logout = useLogout();
  return (
    <div className="flex min-w-0 flex-col items-end gap-2">
      <Button
        type="button"
        variant="ghost"
        size="md"
        isLoading={logout.isLoading}
        loadingLabel={messages.account.signingOut}
        onClick={logout.signOut}
      >
        {messages.account.signOut}
      </Button>
      {logout.errorMessage === null ? null : <Alert tone="error">{logout.errorMessage}</Alert>}
    </div>
  );
}
