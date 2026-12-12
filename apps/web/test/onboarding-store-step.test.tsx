import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { onboardingStepPath } from '../src/features/session/onboarding-step-path';
import { messages } from '../src/lib/messages';
import {
  apiErrorBody,
  FakeApiFetch,
  meBody,
  REFERENCE_PLANS_BODY,
  TEST_STORE,
} from './fakes/fake-api-fetch';
import { renderApp } from './render-app';

const CREATED_BODY = { store: TEST_STORE };
const AFTER_CREATE = { store: TEST_STORE, nextStep: 'plan' } as const;
const STORE_SUMMARY_BODY = {
  ...TEST_STORE,
  city: 'Campinas',
  menuType: 'burger',
  channels: { ifood: true, whatsapp: false, counter: false },
  onboardingCompletedAt: null,
  ifoodPlan: null,
  campaignCount: 0,
};

/** Sessão sem loja; depois do cadastro o /me já traz a loja (a fila do fake repete a última). */
function fakeForStep(): FakeApiFetch {
  return new FakeApiFetch()
    .on(
      'GET /me',
      { status: 200, body: meBody() },
      { status: 200, body: meBody('csrf', AFTER_CREATE) },
    )
    .on(`GET /stores/${TEST_STORE.id}`, { status: 200, body: STORE_SUMMARY_BODY })
    .on('GET /reference/ifood-plans', { status: 200, body: REFERENCE_PLANS_BODY });
}

async function openStep(fake: FakeApiFetch) {
  const app = renderApp('/cadastro/1', fake);
  await screen.findByRole('heading', { level: 1, name: messages.storeStep.title });
  return app;
}

function fillValidStore(): void {
  fireEvent.change(screen.getByLabelText(messages.storeStep.nameLabel), {
    target: { value: 'Hamburgueria do Bairro' },
  });
  fireEvent.change(screen.getByLabelText(messages.storeStep.cityLabel), {
    target: { value: 'Campinas' },
  });
  fireEvent.click(screen.getByRole('radio', { name: messages.menuTypes.burger }));
  fireEvent.click(screen.getByRole('checkbox', { name: messages.channels.ifood }));
}

function submitButton(): HTMLElement {
  return screen.getByRole('button', { name: messages.storeStep.submit });
}

describe('Passo 1 do cadastro: estados (UI Considerations)', () => {
  it('título com foco ao abrir, <title> do passo e barra "Passo 1 de 3 · Sua loja"', async () => {
    await openStep(fakeForStep());
    const steps = screen.getByRole('list');

    expect(document.activeElement?.textContent).toBe(messages.storeStep.title);
    expect(document.title).toBe(messages.storeStep.documentTitle);
    expect(screen.getByText('Passo 1 de 3 · Sua loja')).toBeDefined();
    expect(steps.tagName).toBe('OL');
    expect(within(steps).getAllByRole('listitem')[0]?.getAttribute('aria-current')).toBe('step');
  });

  it('envio vazio mostra os 4 erros e leva o foco ao Nome da loja', async () => {
    const fake = fakeForStep();
    await openStep(fake);
    fireEvent.click(submitButton());

    for (const text of Object.values(messages.storeStepErrors)) {
      expect(screen.getByText(text)).toBeDefined();
    }
    expect(document.activeElement).toBe(screen.getByLabelText(messages.storeStep.nameLabel));
    expect(fake.count('POST /onboarding')).toBe(0);
  });

  it('nenhum canal vem marcado (D-02); sem canal o foco vai ao grupo de canais', async () => {
    await openStep(fakeForStep());
    fillValidStore();
    const ifood = screen.getByRole('checkbox', { name: messages.channels.ifood });
    fireEvent.click(ifood);
    fireEvent.click(submitButton());

    expect(screen.getByText(messages.storeStepErrors.channels)).toBeDefined();
    expect(document.activeElement).toBe(ifood);
  });

  it('erro de campo aparece no blur, não a cada tecla', async () => {
    await openStep(fakeForStep());
    const name = screen.getByLabelText(messages.storeStep.nameLabel);
    fireEvent.change(name, { target: { value: '   ' } });

    expect(screen.queryByText(messages.storeStepErrors.name)).toBeNull();
    fireEvent.blur(name);
    expect(screen.getByText(messages.storeStepErrors.name)).toBeDefined();
  });

  it('envia o corpo do contrato, mostra Salvando… e ignora o segundo toque', async () => {
    const fake = fakeForStep();
    const held = fake.hold('POST /onboarding', { status: 201, body: CREATED_BODY });
    const { router } = await openStep(fake);
    fillValidStore();
    fireEvent.click(submitButton());
    const saving = await screen.findByRole('button', { name: messages.onboarding.saving });
    fireEvent.click(saving);

    expect(fake.count('POST /onboarding')).toBe(1);
    expect(fake.calls.find((call) => call.method === 'POST')?.body).toEqual({
      name: 'Hamburgueria do Bairro',
      city: 'Campinas',
      menuType: 'burger',
      channels: { ifood: true, whatsapp: false, counter: false },
    });
    held.release();
    await waitFor(() => expect(router.state.location.pathname).toBe(onboardingStepPath('plan')));
  });

  it('422 com fields.channels põe o erro no grupo de canais', async () => {
    const fake = fakeForStep().on('POST /onboarding', {
      status: 422,
      body: apiErrorBody('VALIDATION_FAILED', { channels: 'Confira este campo.' }),
    });
    await openStep(fake);
    fillValidStore();
    fireEvent.click(submitButton());
    const group = screen.getByRole('group', { name: messages.storeStep.channelsLabel });

    expect(await within(group).findByText(messages.storeStepErrors.channels)).toBeDefined();
    expect(document.activeElement).toBe(
      screen.getByRole('checkbox', { name: messages.channels.ifood }),
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('500 mostra o Alert "Não deu para salvar agora…" e mantém o que foi digitado', async () => {
    const fake = fakeForStep().on('POST /onboarding', { status: 500 });
    await openStep(fake);
    fillValidStore();
    fireEvent.click(submitButton());

    expect((await screen.findByRole('alert')).textContent).toBe(messages.onboarding.saveFailed);
    const name = screen.getByLabelText(messages.storeStep.nameLabel) as HTMLInputElement;
    expect(name.value).toBe('Hamburgueria do Bairro');
    expect(
      (screen.getByRole('checkbox', { name: messages.channels.ifood }) as HTMLInputElement).checked,
    ).toBe(true);
  });

  it('409 (a conta já tem loja) segue para o próximo passo sem erro', async () => {
    const fake = fakeForStep().on('POST /onboarding', {
      status: 409,
      body: apiErrorBody('STORE_ALREADY_EXISTS'),
    });
    const { router } = await openStep(fake);
    fillValidStore();
    fireEvent.click(submitButton());

    await waitFor(() => expect(router.state.location.pathname).toBe('/cadastro/2'));
  });

  it('voltando com a loja criada, a edição vai pelo PATCH /settings e segue ao passo 2', async () => {
    const fake = new FakeApiFetch()
      .on('GET /me', { status: 200, body: meBody('csrf', AFTER_CREATE) })
      .on(`GET /stores/${TEST_STORE.id}`, { status: 200, body: STORE_SUMMARY_BODY })
      .on('GET /reference/ifood-plans', { status: 200, body: REFERENCE_PLANS_BODY })
      .on(`PATCH /stores/${TEST_STORE.id}/settings`, { status: 204 });
    const { router } = renderApp('/cadastro/1', fake);
    const name = (await screen.findByDisplayValue(TEST_STORE.name)) as HTMLInputElement;
    fireEvent.change(name, { target: { value: 'Burger do Bairro' } });
    fireEvent.click(submitButton());

    await waitFor(() => expect(router.state.location.pathname).toBe('/cadastro/2'));
    const patch = fake.calls.find((call) => call.method === 'PATCH');
    expect(patch?.body).toEqual({
      name: 'Burger do Bairro',
      city: 'Campinas',
      menuType: 'burger',
      channels: { ifood: true, whatsapp: false, counter: false },
    });
    expect(fake.count('POST /onboarding')).toBe(0);
  });

  it('cabeçalho do cadastro tem "Sair da conta", que encerra a sessão (CONTA-05)', async () => {
    const fake = fakeForStep().on('POST /auth/logout', { status: 204 });
    const { router } = await openStep(fake);
    fireEvent.click(screen.getByRole('button', { name: messages.account.signOut }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'));
    expect(fake.count('POST /auth/logout')).toBe(1);
  });
});
