import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { messages } from '../src/lib/messages';
import {
  apiErrorBody,
  DELIVERY_PLAN,
  FakeApiFetch,
  meBody,
  TEST_STORE,
} from './fakes/fake-api-fetch';
import { renderApp } from './render-app';

const CAMPAIGNS_ROUTE = `GET /stores/${TEST_STORE.id}/campaigns`;
const CREATE_ROUTE = `POST /stores/${TEST_STORE.id}/campaigns`;
const COMPLETE_ROUTE = `POST /stores/${TEST_STORE.id}/onboarding/complete`;
const CAMPAIGN_ID = '44444444-4444-4444-8444-444444444444';
const END_ROUTE = `POST /stores/${TEST_STORE.id}/campaigns/${CAMPAIGN_ID}/end`;
const DELETE_ROUTE = `DELETE /stores/${TEST_STORE.id}/campaigns/${CAMPAIGN_ID}`;
const { promotionsStep, promotionList, promotionForm } = messages;

const COUPON = {
  id: CAMPAIGN_ID,
  campaignType: 'coupon',
  discount: { kind: 'amount', amountCents: 1000 },
  startDate: null,
  endDate: null,
  weekdays: [0, 1, 2, 3, 4, 5, 6],
} as const;

const STORE_BODY = {
  ...TEST_STORE,
  city: 'Campinas',
  menuType: 'burger',
  channels: { ifood: true, whatsapp: false, counter: false },
  onboardingCompletedAt: '2026-12-11T15:00:00.000Z',
  ifoodPlan: DELIVERY_PLAN,
  campaignCount: 0,
};

function listBody(...campaigns: readonly unknown[]): unknown {
  return { campaigns };
}

function fakeForStep(...lists: readonly unknown[]): FakeApiFetch {
  const responses = lists.map((body) => ({ status: 200, body }));
  return new FakeApiFetch()
    .on(
      'GET /me',
      { status: 200, body: meBody('csrf', { store: TEST_STORE, nextStep: 'promotions' }) },
      { status: 200, body: meBody('csrf', { store: TEST_STORE, nextStep: 'home' }) },
    )
    .on(CAMPAIGNS_ROUTE, ...responses)
    .on(`GET /stores/${TEST_STORE.id}`, { status: 200, body: STORE_BODY });
}

function button(name: string): HTMLElement {
  return screen.getByRole('button', { name });
}

async function openStep(fake: FakeApiFetch) {
  const app = renderApp('/cadastro/3', fake);
  await screen.findByRole('heading', { level: 1, name: promotionsStep.title });
  await waitFor(() => expect(fake.count(CAMPAIGNS_ROUTE)).toBe(1));
  return app;
}

describe('Passo 3 do cadastro: promoções (CONTA-08, D-03)', () => {
  it('título com foco, <title> e barra "Passo 3 de 3 · Promoções"', async () => {
    await openStep(fakeForStep(listBody()));

    expect(document.activeElement?.textContent).toBe(promotionsStep.title);
    expect(document.title).toBe(promotionsStep.documentTitle);
    expect(screen.getByText('Passo 3 de 3 · Promoções')).toBeDefined();
  });

  it('sem promoção: primary "Adicionar promoção", "Não ativei nenhuma promoção" e "Faço depois"', async () => {
    await openStep(fakeForStep(listBody()));
    await screen.findByRole('button', { name: promotionsStep.add });

    expect(button(promotionsStep.noPromotions)).toBeDefined();
    expect(button(promotionsStep.skip)).toBeDefined();
    expect(screen.queryByRole('button', { name: promotionsStep.complete })).toBeNull();
  });

  it.each([promotionsStep.noPromotions, promotionsStep.skip])(
    '"%s" conclui o cadastro e leva à Início',
    async (exit) => {
      const fake = fakeForStep(listBody()).on(COMPLETE_ROUTE, { status: 204 });
      const { router } = await openStep(fake);
      fireEvent.click(await screen.findByRole('button', { name: exit }));

      await waitFor(() => expect(router.state.location.pathname).toBe('/'));
      expect(fake.count(COMPLETE_ROUTE)).toBe(1);
      expect(
        fake.calls.find((call) => call.path.endsWith('/complete'))?.headers.get('x-csrf-token'),
      ).toBe('csrf');
    },
  );

  it('com 1 promoção: primary "Concluir cadastro" e secondary "Adicionar outra promoção"', async () => {
    const fake = fakeForStep(listBody(COUPON)).on(COMPLETE_ROUTE, { status: 204 });
    const { router } = await openStep(fake);
    fireEvent.click(await screen.findByRole('button', { name: promotionsStep.complete }));

    expect(button(promotionsStep.addAnother)).toBeDefined();
    expect(screen.queryByRole('button', { name: promotionsStep.noPromotions })).toBeNull();
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('falha ao concluir mostra o Alert e fica no passo', async () => {
    const fake = fakeForStep(listBody()).on(COMPLETE_ROUTE, { status: 500 });
    const { router } = await openStep(fake);
    fireEvent.click(await screen.findByRole('button', { name: promotionsStep.skip }));

    expect((await screen.findByRole('alert')).textContent).toBe(messages.onboarding.saveFailed);
    expect(router.state.location.pathname).toBe('/cadastro/3');
  });
});

describe('Passo 3: adicionar, encerrar e remover', () => {
  it('Adicionar promoção abre o formulário, salva o cupom e mostra "Promoção salva."', async () => {
    const fake = fakeForStep(listBody(), listBody(COUPON)).on(CREATE_ROUTE, {
      status: 201,
      body: COUPON,
    });
    await openStep(fake);
    fireEvent.click(await screen.findByRole('button', { name: promotionsStep.add }));
    fireEvent.click(screen.getByRole('radio', { name: messages.campaignTypes.coupon }));
    fireEvent.change(screen.getByLabelText(promotionForm.valueLabel), { target: { value: '10' } });
    fireEvent.click(button(promotionForm.save));

    expect(await screen.findByText(promotionList.saved)).toBeDefined();
    expect(screen.getByRole('article', { name: 'Cupom de R$ 10,00' })).toBeDefined();
    expect(button(promotionsStep.complete)).toBeDefined();
    expect(fake.calls.find((call) => call.method === 'POST')?.body).toEqual({
      campaignType: 'coupon',
      discount: { kind: 'amount', amountCents: 1000 },
      weekdays: [0, 1, 2, 3, 4, 5, 6],
    });
  });

  it('21ª promoção: mostra o aviso do limite e mantém o formulário', async () => {
    const fake = fakeForStep(listBody()).on(CREATE_ROUTE, {
      status: 422,
      body: apiErrorBody('CAMPAIGN_LIMIT_REACHED'),
    });
    await openStep(fake);
    fireEvent.click(await screen.findByRole('button', { name: promotionsStep.add }));
    fireEvent.click(screen.getByRole('radio', { name: messages.campaignTypes.free_delivery }));
    fireEvent.click(button(promotionForm.save));

    expect((await screen.findByRole('alert')).textContent).toBe(
      messages.promotionErrors.limitReached,
    );
    expect(button(promotionForm.save)).toBeDefined();
  });

  it('Encerrar promoção chama a rota end sem confirmação e o botão some', async () => {
    const ended = { ...COUPON, endDate: '2000-01-01' };
    const fake = fakeForStep(listBody(COUPON), listBody(ended)).on(END_ROUTE, {
      status: 200,
      body: ended,
    });
    await openStep(fake);
    const card = await screen.findByRole('article', { name: 'Cupom de R$ 10,00' });
    fireEvent.click(within(card).getByRole('button', { name: promotionList.end }));

    expect(await screen.findByText(promotionList.ended)).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fake.count(END_ROUTE)).toBe(1);
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: promotionList.end })).toBeNull(),
    );
  });

  it('promoção que ainda não começou: aviso para usar Remover', async () => {
    const fake = fakeForStep(listBody(COUPON)).on(END_ROUTE, {
      status: 422,
      body: apiErrorBody('CAMPAIGN_NOT_STARTED'),
    });
    await openStep(fake);
    fireEvent.click(await screen.findByRole('button', { name: promotionList.end }));

    expect((await screen.findByRole('alert')).textContent).toBe(promotionList.notStarted);
  });

  it('Remover abre a confirmação com "Manter promoção" focado; Manter fecha sem apagar', async () => {
    const fake = fakeForStep(listBody(COUPON));
    await openStep(fake);
    fireEvent.click(await screen.findByRole('button', { name: promotionList.remove }));
    const dialog = screen.getByRole('dialog', { name: promotionList.removeTitle });

    expect(
      within(dialog).getByText(/Vamos apagar “Cupom de R\$ 10,00 · todos os dias”/),
    ).toBeDefined();
    expect(document.activeElement?.textContent).toBe(promotionList.keep);
    fireEvent.click(within(dialog).getByRole('button', { name: promotionList.keep }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fake.count(DELETE_ROUTE)).toBe(0);
  });

  it('Remover promoção (danger) chama DELETE e mostra "Promoção removida."', async () => {
    const fake = fakeForStep(listBody(COUPON), listBody()).on(DELETE_ROUTE, { status: 204 });
    await openStep(fake);
    fireEvent.click(await screen.findByRole('button', { name: promotionList.remove }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: promotionList.remove }));

    expect(await screen.findByText(promotionList.removed)).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fake.count(DELETE_ROUTE)).toBe(1);
    expect(await screen.findByText(promotionList.emptyTitle)).toBeDefined();
  });
});
