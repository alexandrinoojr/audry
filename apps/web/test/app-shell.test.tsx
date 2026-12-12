import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  AccountAvatar,
  accountInitial,
  isTrustedAvatarUrl,
} from '../src/components/ui/AccountAvatar';
import { APP_NAV_ITEMS, MAX_TAB_BAR_ITEMS } from '../src/components/ui/app-nav-items';
import { shellAccountFrom } from '../src/features/session/shell-account';
import { helpArticleUrl } from '../src/lib/help-articles';
import { messages } from '../src/lib/messages';
import { DELIVERY_PLAN, FakeApiFetch, meBody, TEST_STORE } from './fakes/fake-api-fetch';
import { renderApp } from './render-app';

const AVATAR_URL = 'https://lh3.googleusercontent.com/a/foto-do-dono';
const LONG_STORE = { ...TEST_STORE, name: 'Hamburgueria do Bairro com um nome bem comprido' };

const STORE_BODY = {
  id: TEST_STORE.id,
  name: LONG_STORE.name,
  city: 'Campinas',
  menuType: 'burger',
  channels: { ifood: true, whatsapp: false, counter: false },
  onboardingCompletedAt: '2026-12-11T15:00:00.000Z',
  ifoodPlan: DELIVERY_PLAN,
  campaignCount: 0,
};

function homeMe(user: Record<string, string> = {}): unknown {
  const base = meBody('csrf', { store: LONG_STORE, nextStep: 'home' }) as {
    user: Record<string, string>;
  };
  return { ...base, user: { ...base.user, ...user } };
}

function shellFake(user: Record<string, string> = {}): FakeApiFetch {
  return new FakeApiFetch()
    .on('GET /me', { status: 200, body: homeMe(user) })
    .on(`GET /stores/${TEST_STORE.id}`, { status: 200, body: STORE_BODY })
    .on(`GET /stores/${TEST_STORE.id}/campaigns`, { status: 200, body: { campaigns: [] } })
    .on('GET /reference/ifood-plans', { status: 200, body: { plans: [] } });
}

async function openShell(path = '/', fake = shellFake()) {
  const app = renderApp(path, fake);
  await screen.findByRole('button', { name: messages.shell.openAccount });
  return app;
}

function tabBar(): HTMLElement {
  const navs = screen.getAllByRole('navigation', { name: messages.shell.navLabel });
  const tabs = navs.find((nav) => nav.className.includes('fixed'));
  if (tabs === undefined) throw new Error('TabBar (nav fixed) not found; expected one');
  return tabs;
}

function sideMenu(): HTMLElement {
  const aside = document.querySelector('aside');
  if (aside === null) throw new Error('SideMenu (<aside>) not found; expected one');
  return aside;
}

describe('AppShell: celular (TopBar + TabBar, D-19)', () => {
  it('TopBar de 64px só abaixo de md, com o "?" da tela e o botão da conta de 44px', async () => {
    await openShell();
    const account = screen.getByRole('button', { name: messages.shell.openAccount });
    const topBar = account.closest('header') as HTMLElement;
    const help = within(topBar).getByRole('link', { name: /Ajuda: primeiros passos/ });

    expect(topBar.className).toContain('h-16');
    expect(topBar.className).toContain('md:hidden');
    expect(account.className).toContain('size-11');
    expect(help.getAttribute('href')).toBe(helpArticleUrl('primeiros-passos'));
  });

  it('TabBar fixa com Início ativo (aria-current=page) e abas de 64×64px', async () => {
    await openShell();
    const tabs = tabBar();
    const home = within(tabs).getByRole('link', { name: messages.shell.home });
    const myStore = within(tabs).getByRole('link', { name: messages.shell.myStore });

    expect(tabs.className).toContain('md:hidden');
    expect(tabs.className).toContain('pb-safe');
    expect(home.getAttribute('aria-current')).toBe('page');
    expect(myStore.getAttribute('aria-current')).toBeNull();
    expect(home.className).toContain('min-h-16');
    expect(home.className).toContain('min-w-16');
  });

  it('tocar em Minha loja leva a /minha-loja e acende a aba', async () => {
    const { router } = await openShell();
    fireEvent.click(within(tabBar()).getByRole('link', { name: messages.shell.myStore }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/minha-loja'));
    const myStore = within(tabBar()).getByRole('link', { name: messages.shell.myStore });
    expect(myStore.getAttribute('aria-current')).toBe('page');
  });

  it('a folha "Sua conta" mostra nome, e-mail e sai da conta', async () => {
    const fake = shellFake({ fullName: 'Ana Souza' }).on('POST /auth/logout', { status: 204 });
    const { router } = await openShell('/', fake);
    fireEvent.click(screen.getByRole('button', { name: messages.shell.openAccount }));
    const sheet = screen.getByRole('dialog', { name: messages.account.title });

    expect(within(sheet).getByText('Ana Souza')).toBeDefined();
    expect(within(sheet).getByText('dono@exemplo.com')).toBeDefined();
    fireEvent.click(within(sheet).getByRole('button', { name: messages.account.signOut }));
    await waitFor(() => expect(router.state.location.search).toBe('?aviso=saiu'));
    expect(fake.count('POST /auth/logout')).toBe(1);
  });

  it('na folha, "Saindo…" durante a chamada; falha de rede mantém a sessão e avisa', async () => {
    const fake = shellFake().on('POST /auth/logout', () =>
      Promise.reject(new TypeError('Failed to fetch')),
    );
    const { router } = await openShell('/', fake);
    fireEvent.click(screen.getByRole('button', { name: messages.shell.openAccount }));
    const sheet = screen.getByRole('dialog', { name: messages.account.title });
    fireEvent.click(within(sheet).getByRole('button', { name: messages.account.signOut }));

    expect((await within(sheet).findByRole('alert')).textContent).toBe(
      messages.account.signOutFailed,
    );
    expect(router.state.location.pathname).toBe('/');
  });

  it('o formulário dentro da casca para logo acima da TabBar (bottom-tabbar)', async () => {
    await openShell('/minha-loja');
    fireEvent.click(await screen.findByRole('button', { name: messages.myStore.editProfile }));
    const save = screen.getByRole('button', { name: messages.myStore.saveProfile });
    const bar = save.closest('.sticky') as HTMLElement;

    expect(bar.className).toContain('bottom-tabbar');
    expect(bar.className).not.toContain('bottom-0');
  });
});

describe('AppShell: tablet+ (SideMenu, D-19)', () => {
  it('menu lateral espresso de 16rem só a partir de md, com os mesmos itens', async () => {
    await openShell();
    const menu = sideMenu();
    const nav = within(menu).getByRole('navigation', { name: messages.shell.navLabel });

    expect(menu.className).toContain('hidden');
    expect(menu.className).toContain('md:flex');
    expect(menu.className).toContain('w-sidebar');
    expect(menu.className).toContain('bg-surface-inverse');
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(APP_NAV_ITEMS.map((item) => item.label));
  });

  it('rodapé: nome da loja e e-mail numa linha com reticências e title', async () => {
    await openShell();
    const menu = sideMenu();
    const storeName = within(menu).getByText(LONG_STORE.name);
    const email = within(menu).getByText('dono@exemplo.com');

    expect(storeName.className).toContain('truncate');
    expect(storeName.getAttribute('title')).toBe(LONG_STORE.name);
    expect(email.className).toContain('truncate');
    expect(email.getAttribute('title')).toBe('dono@exemplo.com');
  });

  it('"Sair da conta" do menu lateral encerra a sessão e vai ao login', async () => {
    const fake = shellFake().on('POST /auth/logout', { status: 204 });
    const { router } = await openShell('/', fake);
    fireEvent.click(within(sideMenu()).getByRole('button', { name: messages.account.signOut }));

    await waitFor(() => expect(router.state.location.search).toBe('?aviso=saiu'));
  });

  it('"Sair da conta" do menu lateral mostra "Saindo…" e, sem rede, o aviso', async () => {
    const fake = shellFake().on('POST /auth/logout', () =>
      Promise.reject(new TypeError('Failed to fetch')),
    );
    await openShell('/', fake);
    fireEvent.click(within(sideMenu()).getByRole('button', { name: messages.account.signOut }));

    expect((await within(sideMenu()).findByRole('alert')).textContent).toBe(
      messages.account.signOutFailed,
    );
  });
});

describe('AccountAvatar (T-01-50)', () => {
  it.each([
    [AVATAR_URL, true],
    ['http://lh3.googleusercontent.com/a/x', false],
    ['https://lh3.googleusercontent.com.evil.example/a/x', false],
    ['https://evil.example/lh3.googleusercontent.com', false],
    ['nao e url', false],
    [null, false],
  ])('isTrustedAvatarUrl(%s) === %s', (url, expected) => {
    expect(isTrustedAvatarUrl(url)).toBe(expected);
  });

  it('accountInitial usa o nome e, sem nome, o e-mail', () => {
    expect(accountInitial('ana souza', 'x@y.com')).toBe('A');
    expect(accountInitial(null, 'bia@y.com')).toBe('B');
    expect(accountInitial('   ', 'caio@y.com')).toBe('C');
  });

  it('foto do Google com alt vazio e referrerpolicy no-referrer', () => {
    const { container } = render(
      <AccountAvatar fullName="Ana" email="a@b.com" avatarUrl={AVATAR_URL} />,
    );
    const img = container.querySelector('img') as HTMLImageElement;

    expect(img.getAttribute('src')).toBe(AVATAR_URL);
    expect(img.getAttribute('alt')).toBe('');
    expect(img.getAttribute('referrerpolicy')).toBe('no-referrer');
  });

  it('foto de outro host não aparece: vira a inicial em círculo torrado', () => {
    const { container } = render(
      <AccountAvatar fullName="Ana" email="a@b.com" avatarUrl="https://evil.example/a.png" />,
    );

    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toBe('A');
    expect(container.querySelector('span')?.className).toContain('bg-brand');
  });
});

describe('itens e conta da casca', () => {
  it('a TabBar tem no máximo 5 abas sem revisão de design', () => {
    expect(APP_NAV_ITEMS.length).toBeLessThanOrEqual(MAX_TAB_BAR_ITEMS);
  });

  it('shellAccountFrom lê nome, e-mail, foto e loja do /me', () => {
    const me = homeMe({ fullName: 'Ana', avatarUrl: AVATAR_URL }) as Parameters<
      typeof shellAccountFrom
    >[0];

    expect(shellAccountFrom(me)).toEqual({
      fullName: 'Ana',
      email: 'dono@exemplo.com',
      avatarUrl: AVATAR_URL,
      storeName: LONG_STORE.name,
    });
  });
});
