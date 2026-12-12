import { useState } from 'react';
import { AccountSheet } from '../../features/session/components/AccountSheet';
import type { ShellAccount } from '../../features/session/shell-account';
import { messages } from '../../lib/messages';
import { AccountAvatar } from './AccountAvatar';
import { HelpLink } from './HelpLink';
import { Logo } from './Logo';
import { usePageHelp } from './page-help';

export interface TopBarProps {
  readonly account: ShellAccount;
}

/**
 * Barra de topo do celular (abaixo de 768px, 64px): Logo à esquerda; à direita o "?" da tela e o
 * botão da conta de 44px ("Abrir menu da conta"), que abre a folha "Sua conta" (UI-SPEC, D-19).
 * Exemplo: <TopBar account={account} />
 */
export function TopBar({ account }: TopBarProps) {
  const help = usePageHelp();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b border-border bg-background px-4 md:hidden">
      <Logo />
      <div className="flex items-center gap-2">
        {help === null ? null : <HelpLink topic={help.topic} href={help.href} />}
        <button
          type="button"
          aria-label={messages.shell.openAccount}
          aria-haspopup="dialog"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full"
          onClick={() => setIsSheetOpen(true)}
        >
          <AccountAvatar
            fullName={account.fullName}
            email={account.email}
            avatarUrl={account.avatarUrl}
          />
        </button>
      </div>
      {isSheetOpen ? (
        <AccountSheet account={account} onClose={() => setIsSheetOpen(false)} />
      ) : null}
    </header>
  );
}
