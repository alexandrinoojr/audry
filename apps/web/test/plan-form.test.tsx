import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../src/app/app-services';
import { createAppQueryClient } from '../src/app/query-client';
import { PlanForm, type PlanFormProps } from '../src/features/store/components/PlanForm';
import type { PlanFormOutcome } from '../src/features/store/plan-form-draft';
import { createApiClient } from '../src/lib/api-client';
import { messages } from '../src/lib/messages';
import { FakeApiFetch, REFERENCE_PLANS_BODY } from './fakes/fake-api-fetch';

/** Envios recebidos pelo formulário (o "onSubmit" do teste). */
class RecordingPlanSubmit {
  readonly outcomes: PlanFormOutcome[] = [];
  readonly submit = (outcome: PlanFormOutcome): void => {
    this.outcomes.push(outcome);
  };
}

function renderPlanForm(fake: FakeApiFetch, overrides: Partial<PlanFormProps> = {}) {
  const recorder = new RecordingPlanSubmit();
  const apiClient = createApiClient({ fetchImpl: fake.fetch, onSessionLost: () => undefined });
  const queryClient = createAppQueryClient();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  render(
    <AppProviders apiClient={apiClient} queryClient={queryClient}>
      <PlanForm
        initialPlan={null}
        submitLabel={messages.planStep.submit}
        isSaving={false}
        serverErrors={{}}
        onSubmit={recorder.submit}
        onUnknownPlan={() => undefined}
        {...overrides}
      />
    </AppProviders>,
  );
  return recorder;
}

function withReferences(body: unknown = REFERENCE_PLANS_BODY): FakeApiFetch {
  return new FakeApiFetch().on('GET /reference/ifood-plans', { status: 200, body });
}

// O formulário só aparece depois da resposta da referência (esqueleto antes).
async function chooseDelivery(fake: FakeApiFetch): Promise<void> {
  fireEvent.click(await screen.findByRole('radio', { name: messages.ifoodPlanTypes.delivery }));
  expect(fake.count('GET /reference/ifood-plans')).toBe(1);
}

describe('PlanForm (D-06, D-07)', () => {
  it('sem referência na resposta, a comissão fica vazia com a dica "Confira no seu contrato."', async () => {
    const fake = withReferences({ plans: [{ planType: 'basic', commissionRate: '0.1200' }] });
    renderPlanForm(fake);
    await chooseDelivery(fake);

    const input = screen.getByLabelText(messages.planStep.commissionLabel) as HTMLInputElement;
    expect(input.value).toBe('');
    expect(screen.getByText(messages.planStep.commissionHintNoReference)).toBeDefined();
  });

  it('esqueleto até a referência chegar; a comissão só aparece depois de escolher o plano', async () => {
    const fake = withReferences();
    renderPlanForm(fake);

    expect(screen.getByText(messages.global.loading)).toBeDefined();
    await screen.findByRole('radio', { name: messages.ifoodPlanTypes.basic });
    expect(screen.queryByLabelText(messages.planStep.commissionLabel)).toBeNull();
    await chooseDelivery(fake);
    await waitFor(() =>
      expect(
        (screen.getByLabelText(messages.planStep.commissionLabel) as HTMLInputElement).value,
      ).toBe('23'),
    );
    expect(screen.getByText('%')).toBeDefined();
  });

  it('comissão editada vai como fração decimal no envio', async () => {
    const fake = withReferences();
    const recorder = renderPlanForm(fake);
    await chooseDelivery(fake);
    fireEvent.change(screen.getByLabelText(messages.planStep.commissionLabel), {
      target: { value: '27' },
    });
    fireEvent.click(screen.getByRole('button', { name: messages.planStep.submit }));

    expect(recorder.outcomes).toEqual([
      { kind: 'plan', input: { planType: 'delivery', commissionRate: '0.2700' } },
    ]);
  });

  it('erro de comissão aparece no blur, não a cada tecla', async () => {
    const fake = withReferences();
    renderPlanForm(fake);
    await chooseDelivery(fake);
    const input = screen.getByLabelText(messages.planStep.commissionLabel);
    fireEvent.change(input, { target: { value: '150' } });

    expect(screen.queryByText(messages.planStepErrors.commission)).toBeNull();
    fireEvent.blur(input);
    expect(screen.getByText(messages.planStepErrors.commission)).toBeDefined();
  });

  it('erro 422 do servidor aparece no campo certo', async () => {
    renderPlanForm(withReferences(), {
      initialPlan: { planType: 'basic', commissionRate: '0.1200', validFromDate: '2026-12-01' },
      serverErrors: { commission: messages.planStepErrors.commission },
    });

    expect(await screen.findByText(messages.planStepErrors.commission)).toBeDefined();
  });

  it('Minha loja: "Mudou de plano?" abre "Vale desde" com hoje e envia a data', async () => {
    const fake = withReferences();
    const recorder = renderPlanForm(fake, {
      showValidFrom: true,
      initialPlan: { planType: 'basic', commissionRate: '0.1200', validFromDate: '2026-12-01' },
    });
    fireEvent.click(await screen.findByRole('button', { name: messages.planStep.validFromToggle }));
    const date = screen.getByLabelText(messages.planStep.validFromLabel) as HTMLInputElement;

    expect(date.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    fireEvent.change(date, { target: { value: '2026-12-05' } });
    fireEvent.click(screen.getByRole('button', { name: messages.planStep.submit }));
    expect(recorder.outcomes).toEqual([
      {
        kind: 'plan',
        input: { planType: 'basic', commissionRate: '0.1200', validFromDate: '2026-12-05' },
      },
    ]);
  });
});
