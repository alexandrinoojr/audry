import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { formatCalendarDate } from '../src/lib/calendar-date-format';
import { helpArticleUrl } from '../src/lib/help-articles';
import { messages } from '../src/lib/messages';
import {
  apiErrorBody,
  DELIVERY_PLAN,
  FakeApiFetch,
  meBody,
  REFERENCE_PLANS_BODY,
  TEST_STORE,
} from './fakes/fake-api-fetch';
import { FakeWindowOpener } from './fakes/fake-window-opener';
import { renderApp } from './render-app';

const STORE_ROUTE = `GET /stores/${TEST_STORE.id}`;
const PLAN_ROUTE = `PUT /stores/${TEST_STORE.id}/ifood-plan`;
const SETTINGS_ROUTE = `PATCH /stores/${TEST_STORE.id}/settings`;
const CAMPAIGNS_ROUTE = `GET /stores/${TEST_STORE.id}/campaigns`;
const CREATE_ROUTE = `POST /stores/${TEST_STORE.id}/campaigns`;
const { myStore, promotionForm, promotionList } = messages;

const COUPON = {
  id: '44444444-4444-4444-8444-444444444444',
  campaignType: 'coupon',
  discount: { kind: 'amount', amountCents: 1000 },
  startDate: null,
  endDate: null,
  weekdays: [0, 1, 2, 3, 4, 5, 6],
} as const;

function storeBody(ifoodPlan: typeof DELIVERY_PLAN | null = DELIVERY_PLAN): unknown {
  return {
    ...TEST_STORE,
    city: 'Campinas',
    menuType: 'burger',
    channels: { ifood: true, whatsapp: false, counter: false },
    onboardingCompletedAt: '2026-12-11T15:00:00.000Z',
    ifoodPlan,
    campaignCount: 0,
  };
}

function myStoreFake(
  ifoodPlan: typeof DELIVERY_PLAN | null = DELIVERY_PLAN,
  ...campaignLists: readonly (readonly unknown[])[]
): FakeApiFetch {
  const lists = campaignLists.length === 0 ? [[]] : campaignLists;
  return new FakeApiFetch()
    .on('GET /me', { status: 200, body: meBody('csrf', { store: TEST_STORE, nextStep: 'home' }) })
    .on(STORE_ROUTE, { status: 200, body: storeBody(ifoodPlan) })
    .on(CAMPAIGNS_ROUTE, ...lists.map((campaigns) => ({ status: 200, body: { campaigns } })))
    .on('GET /reference/ifood-plans', { status: 200, body: REFERENCE_PLANS_BODY });
}

async function openMyStore(fake = myStoreFake(), path = '/minha-loja') {
  const app = renderApp(path, fake);
  await screen.findByRole('region', { name: myStore.planTitle });
  return app;
}

function region(name: string): HTMLElement {
  return screen.getByRole('region', { name });
}

function button(name: string, scope: HTMLElement = document.body): HTMLElement {
  return within(scope).getByRole('button', { name });
}

let opener: FakeWindowOpener;

beforeEach(() => {
  opener = FakeWindowOpener.install();
});

afterEach(() => {
  opener.restore();
});

describe('Minha loja: tela e estados', () => {
  it('h1 "Minha loja" com foco, <title> próprio e as três seções', async () => {
    await openMyStore();

    expect(document.activeElement).toBe(
      screen.getByRole('heading', { level: 1, name: myStore.title }),
    );
    expect(document.title).toBe(myStore.documentTitle);
    expect(region(myStore.profileTitle)).toBeDefined();
    expect(region(myStore.promotionsTitle)).toBeDefined();
  });

  it('carregando mostra o esqueleto; erro mostra o Alert e "Tentar de novo" busca de novo', async () => {
    const failing = new FakeApiFetch()
      .on('GET /me', { status: 200, body: meBody('csrf', { store: TEST_STORE, nextStep: 'home' }) })
      .on(STORE_ROUTE, { status: 500 }, { status: 200, body: storeBody() })
      .on(CAMPAIGNS_ROUTE, { status: 200, body: { campaigns: [] } })
      .on('GET /reference/ifood-plans', { status: 200, body: REFERENCE_PLANS_BODY });
    renderApp('/minha-loja', failing);

    expect(await screen.findByText(messages.global.loading)).toBeDefined();
    expect((await screen.findByRole('alert')).textContent).toBe(messages.home.loadFailed);
    fireEvent.click(button(messages.global.retry));
    expect(await screen.findByRole('region', { name: myStore.planTitle })).toBeDefined();
  });

  it('abrir /minha-loja#plano leva o foco ao título da seção do plano', async () => {
    await openMyStore(myStoreFake(), '/minha-loja#plano');
    const planHeading = screen.getByRole('heading', { level: 2, name: myStore.planTitle });

    await waitFor(() => expect(document.activeElement).toBe(planHeading));
    expect(planHeading.closest('section')?.id).toBe('plano');
  });
});

describe('Minha loja: Plano do iFood (CONTA-07)', () => {
  it('leitura: "Plano Entrega · comissão 23%", "Vale desde" e o "?" do artigo 2', async () => {
    await openMyStore();
    const plan = region(myStore.planTitle);

    expect(within(plan).getByText('Plano Entrega · comissão 23%')).toBeDefined();
    expect(within(plan).getByText(myStore.validFrom('11/12/2026'))).toBeDefined();
    expect(
      within(plan)
        .getByRole('link', { name: /Ajuda:/ })
        .getAttribute('href'),
    ).toBe(helpArticleUrl('plano-do-ifood'));
    expect(button(myStore.editPlan, plan)).toBeDefined();
  });

  it('plano a confirmar: selo e "Informar plano" (primary) abre a edição', async () => {
    await openMyStore(myStoreFake(null));
    const plan = region(myStore.planTitle);
    expect(within(plan).getByText(messages.home.planPending)).toBeDefined();
    fireEvent.click(button(messages.home.informPlan, plan));

    expect(await within(plan).findByRole('button', { name: myStore.savePlan })).toBeDefined();
  });

  it('mudou de plano: grava desde a data informada e mostra "Plano salvo."', async () => {
    const fake = myStoreFake().on(PLAN_ROUTE, {
      status: 200,
      body: { planType: 'basic', commissionRate: '0.1200', validFromDate: '2026-12-05' },
    });
    await openMyStore(fake);
    const plan = region(myStore.planTitle);
    fireEvent.click(button(myStore.editPlan, plan));
    fireEvent.click(
      await within(plan).findByRole('radio', { name: messages.ifoodPlanTypes.basic }),
    );
    fireEvent.click(button(messages.planStep.validFromToggle, plan));
    const date = within(plan).getByLabelText(messages.planStep.validFromLabel) as HTMLInputElement;
    expect(date.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    fireEvent.change(date, { target: { value: '2026-12-05' } });
    fireEvent.click(button(myStore.savePlan, plan));

    expect(await within(plan).findByText(myStore.planSaved)).toBeDefined();
    expect(fake.calls.find((call) => call.method === 'PUT')?.body).toEqual({
      planType: 'basic',
      commissionRate: '0.1200',
      validFromDate: '2026-12-05',
    });
  });

  it('salvando: "Salvando…" e o segundo toque é ignorado', async () => {
    const fake = myStoreFake();
    const held = fake.hold(PLAN_ROUTE, { status: 200, body: DELIVERY_PLAN });
    await openMyStore(fake);
    const plan = region(myStore.planTitle);
    fireEvent.click(button(myStore.editPlan, plan));
    fireEvent.click(await within(plan).findByRole('button', { name: myStore.savePlan }));
    fireEvent.click(await within(plan).findByRole('button', { name: messages.onboarding.saving }));
    held.release();

    expect(await within(plan).findByText(myStore.planSaved)).toBeDefined();
    expect(fake.count(PLAN_ROUTE)).toBe(1);
  });

  it('erro ao salvar: "Não deu para salvar agora…" e a comissão digitada continua', async () => {
    const fake = myStoreFake().on(PLAN_ROUTE, { status: 500 });
    await openMyStore(fake);
    const plan = region(myStore.planTitle);
    fireEvent.click(button(myStore.editPlan, plan));
    const commission = (await within(plan).findByLabelText(
      messages.planStep.commissionLabel,
    )) as HTMLInputElement;
    fireEvent.change(commission, { target: { value: '21' } });
    fireEvent.click(button(myStore.savePlan, plan));

    expect((await within(plan).findByRole('alert')).textContent).toBe(
      messages.onboarding.saveFailed,
    );
    expect(commission.value).toBe('21');
  });

  it('"Descartar alteração" fecha a edição sem gravar', async () => {
    const fake = myStoreFake();
    await openMyStore(fake);
    const plan = region(myStore.planTitle);
    fireEvent.click(button(myStore.editPlan, plan));
    fireEvent.click(await within(plan).findByRole('button', { name: myStore.discard }));

    expect(button(myStore.editPlan, plan)).toBeDefined();
    expect(fake.count(PLAN_ROUTE)).toBe(0);
  });
});

describe('Minha loja: Promoções (CONTA-08)', () => {
  it('Adicionar promoção abre o formulário, salva e mostra "Promoção salva."', async () => {
    const fake = myStoreFake(DELIVERY_PLAN, [], [COUPON]).on(CREATE_ROUTE, {
      status: 201,
      body: COUPON,
    });
    await openMyStore(fake);
    const promotions = region(myStore.promotionsTitle);
    fireEvent.click(await within(promotions).findByRole('button', { name: myStore.addPromotion }));
    fireEvent.click(within(promotions).getByRole('radio', { name: messages.campaignTypes.coupon }));
    fireEvent.change(within(promotions).getByLabelText(promotionForm.valueLabel), {
      target: { value: '10' },
    });
    fireEvent.click(button(promotionForm.save, promotions));

    expect(await within(promotions).findByText(promotionList.saved)).toBeDefined();
    expect(
      await within(promotions).findByRole('article', { name: 'Cupom de R$ 10,00' }),
    ).toBeDefined();
    expect(button(myStore.addPromotion, promotions)).toBeDefined();
  });

  it('o "?" da seção leva ao artigo 3', async () => {
    await openMyStore();
    const promotions = region(myStore.promotionsTitle);

    expect(
      within(promotions)
        .getAllByRole('link', { name: /Ajuda:/ })[0]
        ?.getAttribute('href'),
    ).toBe(helpArticleUrl('promocoes'));
  });
});

describe('Minha loja: Dados da loja (acréscimo aprovado pelo dono)', () => {
  it('leitura mostra nome, cidade, cardápio e canais', async () => {
    await openMyStore();
    const profile = region(myStore.profileTitle);

    expect(within(profile).getByText(TEST_STORE.name)).toBeDefined();
    expect(within(profile).getByText('Campinas')).toBeDefined();
    expect(within(profile).getByText(messages.menuTypes.burger)).toBeDefined();
    expect(within(profile).getByText(messages.channels.ifood)).toBeDefined();
  });

  it('"Editar dados" abre o formulário preenchido; salvar manda o PATCH e mostra "Dados salvos."', async () => {
    const fake = myStoreFake().on(SETTINGS_ROUTE, { status: 204 });
    await openMyStore(fake);
    const profile = region(myStore.profileTitle);
    fireEvent.click(button(myStore.editProfile, profile));
    const name = within(profile).getByLabelText(messages.storeStep.nameLabel) as HTMLInputElement;
    expect(name.value).toBe(TEST_STORE.name);
    fireEvent.change(name, { target: { value: 'Burger do Bairro' } });
    fireEvent.click(within(profile).getByRole('checkbox', { name: messages.channels.whatsapp }));
    fireEvent.click(button(myStore.saveProfile, profile));

    expect(await within(profile).findByText(myStore.profileSaved)).toBeDefined();
    expect(fake.calls.find((call) => call.method === 'PATCH')?.body).toEqual({
      name: 'Burger do Bairro',
      city: 'Campinas',
      menuType: 'burger',
      channels: { ifood: true, whatsapp: true, counter: false },
    });
  });

  it('422 de canais põe o erro no grupo; 500 mostra o Alert e mantém o que foi digitado', async () => {
    const fake = myStoreFake().on(
      SETTINGS_ROUTE,
      { status: 422, body: apiErrorBody('VALIDATION_FAILED', { channels: 'x' }) },
      { status: 500 },
    );
    await openMyStore(fake);
    const profile = region(myStore.profileTitle);
    fireEvent.click(button(myStore.editProfile, profile));
    fireEvent.click(button(myStore.saveProfile, profile));
    expect(await within(profile).findByText(messages.storeStepErrors.channels)).toBeDefined();
    const city = within(profile).getByLabelText(messages.storeStep.cityLabel) as HTMLInputElement;
    fireEvent.change(city, { target: { value: 'Sumaré' } });
    fireEvent.click(button(myStore.saveProfile, profile));

    expect((await within(profile).findByRole('alert')).textContent).toBe(
      messages.onboarding.saveFailed,
    );
    expect(city.value).toBe('Sumaré');
  });

  it('"Descartar alteração" volta à leitura sem gravar', async () => {
    const fake = myStoreFake();
    await openMyStore(fake);
    const profile = region(myStore.profileTitle);
    fireEvent.click(button(myStore.editProfile, profile));
    fireEvent.click(button(myStore.discard, profile));

    expect(button(myStore.editProfile, profile)).toBeDefined();
    expect(fake.count(SETTINGS_ROUTE)).toBe(0);
  });
});

describe('formatCalendarDate', () => {
  it('formata AAAA-MM-DD como dd/mm/aaaa sem andar um dia', () => {
    expect(formatCalendarDate('2026-12-11')).toBe('11/12/2026');
    expect(formatCalendarDate('2027-01-01')).toBe('01/01/2027');
  });
});
