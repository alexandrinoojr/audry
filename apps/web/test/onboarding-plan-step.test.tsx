import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { onboardingStepPath } from '../src/features/session/onboarding-step-path';
import { helpArticleUrl } from '../src/lib/help-articles';
import { messages } from '../src/lib/messages';
import {
  DELIVERY_PLAN,
  FakeApiFetch,
  meBody,
  REFERENCE_PLANS_BODY,
  TEST_STORE,
} from './fakes/fake-api-fetch';
import { FakeWindowOpener } from './fakes/fake-window-opener';
import { renderApp } from './render-app';

const PLAN_ROUTE = `PUT /stores/${TEST_STORE.id}/ifood-plan`;
const STORE_ROUTE = `GET /stores/${TEST_STORE.id}`;
const STORE_BODY = {
  ...TEST_STORE,
  city: 'Campinas',
  menuType: 'burger',
  channels: { ifood: true, whatsapp: false, counter: false },
  onboardingCompletedAt: null,
  ifoodPlan: null,
  campaignCount: 0,
};

function fakeForStep(storeBody: unknown = STORE_BODY): FakeApiFetch {
  return new FakeApiFetch()
    .on('GET /me', { status: 200, body: meBody('csrf', { store: TEST_STORE, nextStep: 'plan' }) })
    .on(STORE_ROUTE, { status: 200, body: storeBody })
    .on('GET /reference/ifood-plans', { status: 200, body: REFERENCE_PLANS_BODY });
}

async function openStep(fake: FakeApiFetch) {
  const app = renderApp('/cadastro/2', fake);
  await screen.findByRole('radio', { name: messages.ifoodPlanTypes.delivery });
  return app;
}

function commissionInput(): HTMLInputElement {
  return screen.getByLabelText(messages.planStep.commissionLabel) as HTMLInputElement;
}

function clickButton(name: string): void {
  fireEvent.click(screen.getByRole('button', { name }));
}

let opener: FakeWindowOpener;

beforeEach(() => {
  opener = FakeWindowOpener.install();
});

afterEach(() => {
  opener.restore();
});

describe('Passo 2 do cadastro: plano do iFood (CONTA-07)', () => {
  it('título com foco, <title> e barra "Passo 2 de 3 · Plano do iFood"', async () => {
    await openStep(fakeForStep());

    expect(document.activeElement?.textContent).toBe(messages.planStep.title);
    expect(document.title).toBe(messages.planStep.documentTitle);
    expect(screen.getByText('Passo 2 de 3 · Plano do iFood')).toBeDefined();
  });

  it('Plano Entrega preenche a comissão com 23 vindo da API, com a dica de referência', async () => {
    await openStep(fakeForStep());
    fireEvent.click(screen.getByRole('radio', { name: messages.ifoodPlanTypes.delivery }));

    expect(commissionInput().value).toBe('23');
    expect(commissionInput().getAttribute('inputmode')).toBe('decimal');
    expect(screen.getByText(messages.planStep.commissionHint)).toBeDefined();
  });

  it('grava o plano escolhido (taxa em fração) e segue às promoções', async () => {
    const fake = fakeForStep().on(PLAN_ROUTE, { status: 200, body: DELIVERY_PLAN });
    const { router } = await openStep(fake);
    fireEvent.click(screen.getByRole('radio', { name: messages.ifoodPlanTypes.basic }));
    fireEvent.change(commissionInput(), { target: { value: '12,5' } });
    clickButton(messages.planStep.submit);

    await waitFor(() => expect(fake.count(PLAN_ROUTE)).toBe(1));
    expect(fake.calls.find((call) => call.method === 'PUT')?.body).toEqual({
      planType: 'basic',
      commissionRate: '0.1250',
    });
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(onboardingStepPath('promotions')),
    );
  });

  it.each(['120', 'doze'])(
    'comissão %s mostra o erro do campo e não chama a API',
    async (value) => {
      const fake = fakeForStep();
      await openStep(fake);
      fireEvent.click(screen.getByRole('radio', { name: messages.ifoodPlanTypes.delivery }));
      fireEvent.change(commissionInput(), { target: { value } });
      clickButton(messages.planStep.submit);

      expect(screen.getByText(messages.planStepErrors.commission)).toBeDefined();
      expect(document.activeElement).toBe(commissionInput());
      expect(fake.count(PLAN_ROUTE)).toBe(0);
    },
  );

  it('continuar sem plano mostra "Escolha um plano, ou toque em “Faço depois”."', async () => {
    const fake = fakeForStep();
    await openStep(fake);
    clickButton(messages.planStep.submit);
    const group = screen.getByRole('group', { name: messages.onboarding.stepNames.plan });

    expect(within(group).getByText(messages.planStepErrors.planType)).toBeDefined();
    expect(fake.count(PLAN_ROUTE)).toBe(0);
  });

  it('Não sei meu plano abre o artigo 2 com noopener, limpa a escolha e segue sem gravar', async () => {
    const fake = fakeForStep();
    const { router } = await openStep(fake);
    fireEvent.click(screen.getByRole('radio', { name: messages.ifoodPlanTypes.delivery }));
    fireEvent.click(
      screen.getByRole('button', { name: new RegExp(messages.planStep.unknownPlan) }),
    );

    expect(opener.calls).toEqual([
      { url: helpArticleUrl('plano-do-ifood'), target: '_blank', features: 'noopener,noreferrer' },
    ]);
    expect(screen.getByText(messages.planStep.unknownNotice)).toBeDefined();
    expect(screen.queryByLabelText(messages.planStep.commissionLabel)).toBeNull();
    const delivery = screen.getByRole('radio', { name: messages.ifoodPlanTypes.delivery });
    expect((delivery as HTMLInputElement).checked).toBe(false);
    clickButton(messages.planStep.submit);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(onboardingStepPath('promotions')),
    );
    expect(fake.count(PLAN_ROUTE)).toBe(0);
  });

  it('Faço depois segue para as promoções sem chamar a API (D-03)', async () => {
    const fake = fakeForStep();
    const { router } = await openStep(fake);
    clickButton(messages.planStep.skip);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(onboardingStepPath('promotions')),
    );
    expect(fake.count(PLAN_ROUTE)).toBe(0);
  });

  it('Voltar ao passo anterior leva a /cadastro/1 com a loja preenchida', async () => {
    const { router } = await openStep(fakeForStep());
    clickButton(messages.planStep.back);

    await waitFor(() => expect(router.state.location.pathname).toBe('/cadastro/1'));
    const name = (await screen.findByLabelText(messages.storeStep.nameLabel)) as HTMLInputElement;
    expect(name.value).toBe(TEST_STORE.name);
    expect(
      (screen.getByRole('radio', { name: messages.menuTypes.burger }) as HTMLInputElement).checked,
    ).toBe(true);
  });

  it('500 ao salvar mostra o Alert "Não deu para salvar agora…" e mantém a escolha', async () => {
    const fake = fakeForStep().on(PLAN_ROUTE, { status: 500 });
    await openStep(fake);
    fireEvent.click(screen.getByRole('radio', { name: messages.ifoodPlanTypes.delivery }));
    clickButton(messages.planStep.submit);

    expect((await screen.findByRole('alert')).textContent).toBe(messages.onboarding.saveFailed);
    expect(commissionInput().value).toBe('23');
  });

  it('retomar com plano salvo abre o passo preenchido', async () => {
    const fake = fakeForStep({ ...STORE_BODY, ifoodPlan: DELIVERY_PLAN });
    await openStep(fake);

    const delivery = screen.getByRole('radio', { name: messages.ifoodPlanTypes.delivery });
    expect((delivery as HTMLInputElement).checked).toBe(true);
    expect(commissionInput().value).toBe('23');
  });
});
