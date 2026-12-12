import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { messages } from '../src/lib/messages';
import { DELIVERY_PLAN, FakeApiFetch, meBody, TEST_STORE } from './fakes/fake-api-fetch';
import { renderApp } from './render-app';

const STORE_ROUTE = `GET /stores/${TEST_STORE.id}`;
const HOME_SESSION = { store: TEST_STORE, nextStep: 'home' } as const;

function storeSummaryBody(
  name: string = TEST_STORE.name,
  ifoodPlan: typeof DELIVERY_PLAN | null = DELIVERY_PLAN,
  campaignCount = 0,
): unknown {
  return {
    id: TEST_STORE.id,
    name,
    city: 'Campinas',
    menuType: 'burger',
    channels: { ifood: true, whatsapp: true, counter: false },
    onboardingCompletedAt: '2026-12-11T15:00:00.000Z',
    ifoodPlan,
    campaignCount,
  };
}

function fakeWithSession(): FakeApiFetch {
  return new FakeApiFetch().on('GET /me', { status: 200, body: meBody('csrf', HOME_SESSION) });
}

describe('HomePage (D-18)', () => {
  it('mostra, em ordem: nome da loja, h1, cartão do relatório e cartão da loja', async () => {
    renderApp('/', fakeWithSession().on(STORE_ROUTE, { status: 200, body: storeSummaryBody() }));
    const storeCard = await screen.findByRole('region', { name: messages.home.storeCardTitle });
    const uploadCard = screen.getByRole('region', { name: messages.home.uploadTitle });
    const heading = screen.getByRole('heading', { level: 1, name: messages.home.title });
    const eyebrow = within(screen.getByRole('main')).getByText(TEST_STORE.name);
    const order = [eyebrow, heading, uploadCard, storeCard];

    for (const [index, node] of order.slice(1).entries()) {
      const previous = order[index] as Node;
      expect(
        previous.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it('cartão do relatório tem o selo Em breve e nenhum botão nem link', async () => {
    renderApp('/', fakeWithSession().on(STORE_ROUTE, { status: 200, body: storeSummaryBody() }));
    const uploadCard = await screen.findByRole('region', { name: messages.home.uploadTitle });

    expect(within(uploadCard).getByText(messages.home.soon)).toBeDefined();
    expect(within(uploadCard).queryByRole('button')).toBeNull();
    expect(within(uploadCard).queryByRole('link')).toBeNull();
  });

  it('cartão da loja: cidade, cardápio em pt-BR, canais e Editar minha loja → /minha-loja', async () => {
    renderApp('/', fakeWithSession().on(STORE_ROUTE, { status: 200, body: storeSummaryBody() }));
    const card = await screen.findByRole('region', { name: messages.home.storeCardTitle });
    const edit = within(card).getByRole('link', { name: messages.home.editStore });

    expect(within(card).getByText('Campinas')).toBeDefined();
    expect(within(card).getByText(messages.menuTypes.burger)).toBeDefined();
    expect(within(card).getByText('iFood')).toBeDefined();
    expect(within(card).getByText('WhatsApp')).toBeDefined();
    expect(within(card).queryByText('Balcão')).toBeNull();
    expect(edit.getAttribute('href')).toBe('/minha-loja');
  });

  it('carregando mostra o esqueleto dos cartões com "Carregando…"', async () => {
    const fake = fakeWithSession();
    const held = fake.hold(STORE_ROUTE, { status: 200, body: storeSummaryBody() });
    renderApp('/', fake);

    expect(await screen.findByText(messages.global.loading)).toBeDefined();
    held.release();
    expect(await screen.findByRole('region', { name: messages.home.storeCardTitle })).toBeDefined();
  });

  it('erro mostra o Alert sem detalhe técnico e "Tentar de novo" busca de novo', async () => {
    const fake = fakeWithSession().on(
      STORE_ROUTE,
      { status: 500 },
      { status: 200, body: storeSummaryBody() },
    );
    renderApp('/', fake);

    expect((await screen.findByRole('alert')).textContent).toBe(messages.home.loadFailed);
    fireEvent.click(screen.getByRole('button', { name: messages.global.retry }));

    expect(await screen.findByRole('region', { name: messages.home.storeCardTitle })).toBeDefined();
    expect(fake.count(STORE_ROUTE)).toBe(2);
  });

  it('nome de 60 caracteres sem espaço quebra dentro do cartão (wrap-anywhere)', async () => {
    const longName = 'HamburgueriaDoBairroComNomeMuitoGrandeSemEspacoNenhumParaTes';
    const fake = fakeWithSession().on(STORE_ROUTE, {
      status: 200,
      body: storeSummaryBody(longName),
    });
    renderApp('/', fake);

    await waitFor(() => expect(screen.getByText(longName).className).toContain('wrap-anywhere'));
  });
});

describe('HomePage: linha Plano (D-08, UI Considerations)', () => {
  it('com plano: "Plano Entrega · comissão 23%" sem o selo de atenção', async () => {
    renderApp('/', fakeWithSession().on(STORE_ROUTE, { status: 200, body: storeSummaryBody() }));
    const card = await screen.findByRole('region', { name: messages.home.storeCardTitle });

    expect(within(card).getByText(messages.home.planLabel)).toBeDefined();
    expect(within(card).getByText('Plano Entrega · comissão 23%')).toBeDefined();
    expect(within(card).queryByText(messages.home.planPending)).toBeNull();
    expect(within(card).queryByRole('link', { name: messages.home.informPlan })).toBeNull();
  });

  it('sem plano: selo "Plano a confirmar", a frase e "Informar plano" → /minha-loja#plano', async () => {
    const body = storeSummaryBody(TEST_STORE.name, null);
    renderApp('/', fakeWithSession().on(STORE_ROUTE, { status: 200, body }));
    const card = await screen.findByRole('region', { name: messages.home.storeCardTitle });
    const inform = within(card).getByRole('link', { name: messages.home.informPlan });

    expect(within(card).getByText(messages.home.planPending)).toBeDefined();
    expect(within(card).getByText(messages.home.planPendingBody)).toBeDefined();
    expect(inform.getAttribute('href')).toBe('/minha-loja#plano');
  });
});

describe('HomePage: linha Promoções (CONTA-08, zero-one-many)', () => {
  it.each([
    [0, 'Nenhuma promoção cadastrada'],
    [1, '1 promoção cadastrada'],
    [3, '3 promoções cadastradas'],
  ])('%i promoção(ões) → "%s"', async (total, label) => {
    const body = storeSummaryBody(TEST_STORE.name, DELIVERY_PLAN, total);
    renderApp('/', fakeWithSession().on(STORE_ROUTE, { status: 200, body }));
    const card = await screen.findByRole('region', { name: messages.home.storeCardTitle });

    expect(within(card).getByText(messages.home.promotionsLabel)).toBeDefined();
    expect(within(card).getByText(label)).toBeDefined();
  });
});
