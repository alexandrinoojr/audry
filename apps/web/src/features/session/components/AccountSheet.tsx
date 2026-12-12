import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { messages } from '../../../lib/messages';
import { useLogout } from '../../auth/hooks/use-logout';
import type { ShellAccount } from '../shell-account';

export interface AccountSheetProps {
  readonly account: ShellAccount;
  readonly onClose: () => void;
}

/**
 * Folha "Sua conta" do celular (`Modal` `bottom`, UI-SPEC F): nome, e-mail e "Sair da conta"
 * (`secondary`). Sair mostra "Saindo…"; falha de rede mostra o aviso e a pessoa continua dentro
 * (a sessão só some quando o servidor confirma, T-01-49).
 * Exemplo: {isOpen ? <AccountSheet account={account} onClose={close} /> : null}
 */
export function AccountSheet({ account, onClose }: AccountSheetProps) {
  const logout = useLogout();
  return (
    <Modal title={messages.account.title} placement="bottom" onClose={onClose}>
      <div className="flex min-w-0 flex-col gap-1">
        {account.fullName === null ? null : (
          <p className="font-bold wrap-anywhere">{account.fullName}</p>
        )}
        <p className="text-label text-text-muted wrap-anywhere">{account.email}</p>
      </div>
      {logout.errorMessage === null ? null : <Alert tone="error">{logout.errorMessage}</Alert>}
      <Button
        type="button"
        variant="secondary"
        isFullWidth
        isLoading={logout.isLoading}
        loadingLabel={messages.account.signingOut}
        onClick={logout.signOut}
      >
        {messages.account.signOut}
      </Button>
    </Modal>
  );
}
