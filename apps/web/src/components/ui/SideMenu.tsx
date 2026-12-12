import { NavLink } from 'react-router';
import { useLogout } from '../../features/auth/hooks/use-logout';
import type { ShellAccount } from '../../features/session/shell-account';
import { messages } from '../../lib/messages';
import { Alert } from './Alert';
import { APP_NAV_ITEMS, type AppNavItem } from './app-nav-items';
import { Icon } from './Icon';
import { Logo } from './Logo';

export interface SideMenuProps {
  readonly account: ShellAccount;
}

// Mesmo estilo para os links e para "Sair da conta" (UI-SPEC, rodapé do menu lateral).
const ITEM_BASE =
  'flex min-h-12 w-full items-center gap-3 border-l-4 px-4 py-2 text-left font-bold hover:bg-brand-strong focus-visible:outline-text-inverse-muted';
const ITEM_INACTIVE = `${ITEM_BASE} border-transparent text-text-inverse-muted`;
const ITEM_ACTIVE = `${ITEM_BASE} border-border bg-brand-strong text-text-inverse`;

function itemClasses({ isActive }: { readonly isActive: boolean }): string {
  return isActive ? ITEM_ACTIVE : ITEM_INACTIVE;
}

/**
 * Menu lateral a partir de 768px (D-19): fundo espresso, 16rem, os mesmos itens da TabBar e, no
 * rodapé, o nome da loja e o e-mail numa linha com reticências (e `title`), mais "Sair da conta".
 * Exemplo: <SideMenu account={account} />
 */
export function SideMenu({ account }: SideMenuProps) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-sidebar shrink-0 flex-col gap-8 bg-surface-inverse py-6 md:flex">
      <div className="px-6">
        <Logo variant="dark" />
      </div>
      <nav aria-label={messages.shell.navLabel} className="flex-1">
        <ul className="flex flex-col gap-1">
          {APP_NAV_ITEMS.map((item) => (
            <li key={item.path}>
              <SideMenuLink item={item} />
            </li>
          ))}
        </ul>
      </nav>
      <SideMenuFooter account={account} />
    </aside>
  );
}

function SideMenuLink({ item }: { readonly item: AppNavItem }) {
  return (
    <NavLink to={item.path} end={item.isExact} className={itemClasses}>
      <Icon name={item.icon} size={20} />
      <span>{item.label}</span>
    </NavLink>
  );
}

function SideMenuFooter({ account }: SideMenuProps) {
  const logout = useLogout();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-w-0 flex-col px-6">
        <p title={account.storeName} className="truncate text-label font-bold text-text-inverse">
          {account.storeName}
        </p>
        <p title={account.email} className="truncate text-label text-text-inverse-muted">
          {account.email}
        </p>
      </div>
      {logout.errorMessage === null ? null : (
        <div className="px-4">
          <Alert tone="error">{logout.errorMessage}</Alert>
        </div>
      )}
      <button
        type="button"
        className={ITEM_INACTIVE}
        aria-busy={logout.isLoading ? true : undefined}
        onClick={logout.signOut}
      >
        <Icon name="log-out" size={20} />
        <span>{logout.isLoading ? messages.account.signingOut : messages.account.signOut}</span>
      </button>
    </div>
  );
}
