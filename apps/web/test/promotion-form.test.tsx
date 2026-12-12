import type { CampaignInput, CampaignView } from '@audry/contracts/campaign';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PromotionForm } from '../src/features/store/components/PromotionForm';
import type { PromotionFormErrors } from '../src/features/store/promotion-form-draft';
import { messages } from '../src/lib/messages';

const { promotionForm, promotionErrors, campaignTypes } = messages;

interface RenderedForm {
  readonly submitted: CampaignInput[];
  readonly discarded: number[];
}

function renderForm(
  initialCampaign: CampaignView | null = null,
  serverErrors: PromotionFormErrors = {},
): RenderedForm {
  const submitted: CampaignInput[] = [];
  const discarded: number[] = [];
  render(
    <PromotionForm
      initialCampaign={initialCampaign}
      isSaving={false}
      serverErrors={serverErrors}
      onSubmit={(input) => submitted.push(input)}
      onDiscard={() => discarded.push(1)}
    />,
  );
  return { submitted, discarded };
}

function choose(type: keyof typeof campaignTypes): void {
  fireEvent.click(screen.getByRole('radio', { name: campaignTypes[type] }));
}

function valueInput(): HTMLInputElement | null {
  return screen.queryByLabelText(promotionForm.valueLabel) as HTMLInputElement | null;
}

function save(): void {
  fireEvent.click(screen.getByRole('button', { name: promotionForm.save }));
}

function typeDate(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe('PromotionForm: envio e erros (UI Considerations, empty form)', () => {
  it('vazio ao salvar: "Escolha o tipo de promoção." e o foco no grupo', () => {
    const { submitted } = renderForm();
    save();

    expect(screen.getByText(promotionErrors.type)).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: campaignTypes.coupon }));
    expect(submitted).toEqual([]);
  });

  it('Cupom com R$ vazio: "Digite o valor do desconto." e o foco no valor', () => {
    renderForm();
    choose('coupon');
    save();

    expect(screen.getByText(promotionErrors.value)).toBeDefined();
    expect(document.activeElement).toBe(valueInput());
  });

  it('fim antes do início: "A data final não pode ser antes da inicial."', () => {
    renderForm();
    choose('free_delivery');
    typeDate(promotionForm.startLabel, '2026-12-10');
    typeDate(promotionForm.endLabel, '2026-12-01');
    save();

    expect(screen.getByText(promotionErrors.endDate)).toBeDefined();
    expect(document.activeElement).toBe(screen.getByLabelText(promotionForm.endLabel));
  });

  it('nenhum dia: "Marque pelo menos um dia." e o foco no primeiro chip', () => {
    renderForm();
    choose('free_delivery');
    for (const day of messages.weekdayChips) {
      fireEvent.click(screen.getByRole('button', { name: day }));
    }
    save();

    expect(screen.getByText(promotionErrors.weekdays)).toBeDefined();
    expect(document.activeElement?.textContent).toBe('Dom');
  });

  it('cupom de R$ 10 em todos os dias → corpo do mesmo schema da API', () => {
    const { submitted } = renderForm();
    choose('coupon');
    fireEvent.change(valueInput() as HTMLInputElement, { target: { value: '10' } });
    save();

    expect(submitted).toEqual([
      {
        campaignType: 'coupon',
        discount: { kind: 'amount', amountCents: 1000 },
        weekdays: [0, 1, 2, 3, 4, 5, 6],
      },
    ]);
  });

  it('Descartar promoção fecha sem enviar nada', () => {
    const { submitted, discarded } = renderForm();
    choose('coupon');
    fireEvent.click(screen.getByRole('button', { name: promotionForm.discard }));

    expect(discarded).toHaveLength(1);
    expect(submitted).toEqual([]);
  });

  it('erro de campo do 422 da API aparece no campo e leva o foco', () => {
    renderForm(null, { weekdays: promotionErrors.weekdays });

    expect(screen.getByText(promotionErrors.weekdays)).toBeDefined();
    expect(document.activeElement?.textContent).toBe('Dom');
  });
});

describe('PromotionForm: valor conforme o tipo (D-04)', () => {
  it('Entrega grátis esconde o valor', () => {
    renderForm();
    choose('free_delivery');

    expect(valueInput()).toBeNull();
    expect(screen.queryByRole('radiogroup', { name: promotionForm.valueKindLabel })).toBeNull();
  });

  it('% no cardápio mostra só %, sem o "R$ | %"', () => {
    renderForm();
    choose('menu_percentage');

    expect(valueInput()).not.toBeNull();
    expect(screen.queryByRole('radiogroup', { name: promotionForm.valueKindLabel })).toBeNull();
    expect(screen.getByText(promotionForm.rateKind)).toBeDefined();
  });

  it('Cupom vem em R$ e Desconto em item em %, com o "R$ | %" para trocar', () => {
    renderForm();
    choose('coupon');
    const kinds = screen.getByRole('radiogroup', { name: promotionForm.valueKindLabel });
    expect((within(kinds).getByRole('radio', { name: 'R$' }) as HTMLInputElement).checked).toBe(
      true,
    );

    choose('item_discount');
    const itemKinds = screen.getByRole('radiogroup', { name: promotionForm.valueKindLabel });
    expect((within(itemKinds).getByRole('radio', { name: '%' }) as HTMLInputElement).checked).toBe(
      true,
    );
  });

  it('cupom trocado para % grava a taxa como fração', () => {
    const { submitted } = renderForm();
    choose('coupon');
    fireEvent.click(screen.getByRole('radio', { name: '%' }));
    fireEvent.change(valueInput() as HTMLInputElement, { target: { value: '12,5' } });
    save();

    expect(submitted[0]?.discount).toEqual({ kind: 'rate', rate: '0.1250' });
  });
});

describe('PromotionForm: dias e edição', () => {
  it('7 dias marcados por padrão; "Todos os dias" marca de novo; resumo em texto', () => {
    renderForm();
    const sunday = screen.getByRole('button', { name: 'Dom' });
    expect(sunday.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Vale em: todos os dias')).toBeDefined();

    fireEvent.click(sunday);
    fireEvent.click(screen.getByRole('button', { name: 'Sáb' }));
    expect(screen.getByText('Vale em: seg a sex')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: promotionForm.allDays }));
    expect(sunday.getAttribute('aria-pressed')).toBe('true');
  });

  it('chips de 48×48 px que quebram linha com gap de 8 px (UI Considerations, overflow)', () => {
    renderForm();
    const chip = screen.getByRole('button', { name: 'Dom' });

    expect(chip.className).toContain('size-12');
    expect(chip.parentElement?.className).toContain('flex-wrap');
    expect(chip.parentElement?.className).toContain('gap-2');
  });

  it('Editar abre com os valores salvos', () => {
    renderForm({
      id: '44444444-4444-4444-8444-444444444444',
      campaignType: 'coupon',
      discount: { kind: 'amount', amountCents: 1050 },
      startDate: '2026-12-01',
      endDate: null,
      weekdays: [1, 2, 3, 4, 5],
    });

    expect(valueInput()?.value).toBe('10,50');
    expect((screen.getByLabelText(promotionForm.startLabel) as HTMLInputElement).value).toBe(
      '2026-12-01',
    );
    expect(screen.getByRole('button', { name: 'Dom' }).getAttribute('aria-pressed')).toBe('false');
  });
});
