import { NavLink } from 'react-router';
import { messages } from '../../lib/messages';
import { APP_NAV_ITEMS, type AppNavItem } from './app-nav-items';
import { Icon } from './Icon';

// Ativa: torrado-link 700 com a barra de 4px torrado no topo; inativa: texto-suave (UI-SPEC).
function tabClasses({ isActive }: { readonly isActive: boolean }): string {
  const state = isActive ? 'border-brand text-link' : 'border-transparent text-text-muted';
  return `flex min-h-16 min-w-16 flex-col items-center justify-center gap-1 border-t-4 px-2 text-label font-bold ${state}`;
}

/**
 * Barra de abas fixa do celular (abaixo de 768px): 64px + área segura do iPhone, abas de pelo
 * menos 64×64px com ícone e rótulo, e `aria-current="page"` na ativa (o `NavLink` põe).
 * Exemplo: <TabBar />
 */
export function TabBar() {
  return (
    <nav
      aria-label={messages.shell.navLabel}
      className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface pb-safe md:hidden"
    >
      <ul className="flex">
        {APP_NAV_ITEMS.map((item) => (
          <li key={item.path} className="flex-1">
            <TabLink item={item} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

function TabLink({ item }: { readonly item: AppNavItem }) {
  return (
    <NavLink to={item.path} end={item.isExact} className={tabClasses}>
      <Icon name={item.icon} size={24} />
      <span>{item.label}</span>
    </NavLink>
  );
}
