import { Outlet } from 'react-router';
import { useMe } from '../../features/session/hooks/use-me';
import { shellAccountFrom } from '../../features/session/shell-account';
import { InsideAppShellContext } from './app-shell-context';
import { SideMenu } from './SideMenu';
import { TabBar } from './TabBar';
import { TopBar } from './TopBar';

/**
 * Casca do app autenticado (D-19), um componente só com três modos por largura, só com classes
 * `md:`/`lg:` (sem JS de mídia): abaixo de 768px, TopBar de 64px + TabBar fixa; a partir de 768px,
 * SideMenu espresso de 16rem; conteúdo em `max-w-3xl` com gutter 16, 24 e 32px. O cadastro e o
 * login ficam fora dela. Exemplo: { element: <AppShell />, children: [{ index: true, element: <HomePage /> }] }
 */
export function AppShell() {
  const me = useMe();
  // RequireSession já garantiu o /me; sem ele não há o que mostrar.
  if (!me.isSuccess) return null;
  const account = shellAccountFrom(me.data);
  return (
    <InsideAppShellContext value={true}>
      <div className="flex min-h-dvh flex-col md:flex-row">
        <SideMenu account={account} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar account={account} />
          <main className="pb-tabbar md:pb-0">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 md:px-6 lg:px-8">
              <Outlet />
            </div>
          </main>
        </div>
        <TabBar />
      </div>
    </InsideAppShellContext>
  );
}
