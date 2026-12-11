import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Badge } from '../src/components/ui/Badge';
import { CheckboxCardGroup } from '../src/components/ui/CheckboxCardGroup';
import { FormActionBar } from '../src/components/ui/FormActionBar';
import { ProgressSteps } from '../src/components/ui/ProgressSteps';
import { RadioCardGroup } from '../src/components/ui/RadioCardGroup';
import { Skeleton } from '../src/components/ui/Skeleton';

const MENU_OPTIONS = [
  { value: 'burger', label: 'Hamburgueria' },
  { value: 'acai', label: 'Açaí' },
] as const;
type MenuValue = (typeof MENU_OPTIONS)[number]['value'];

const CHANNEL_OPTIONS = [
  { value: 'ifood', label: 'iFood' },
  { value: 'counter', label: 'Balcão' },
] as const;
type ChannelKey = (typeof CHANNEL_OPTIONS)[number]['value'];

function MenuGroup({ error }: { readonly error?: string }) {
  const [value, setValue] = useState<MenuValue | null>(null);
  return (
    <RadioCardGroup
      legend="Tipo de cardápio"
      name="menuType"
      options={MENU_OPTIONS}
      value={value}
      onValueChange={setValue}
      error={error ?? null}
    />
  );
}

function ChannelGroup() {
  const [values, setValues] = useState<Record<ChannelKey, boolean>>({
    ifood: false,
    counter: false,
  });
  return (
    <CheckboxCardGroup
      legend="Onde você vende?"
      hint="Marque todos que usa. Pelo menos um."
      name="channels"
      options={CHANNEL_OPTIONS}
      values={values}
      onToggle={(key, isChecked) => setValues((current) => ({ ...current, [key]: isChecked }))}
    />
  );
}

describe('RadioCardGroup', () => {
  it('fieldset com legend dá nome ao grupo; cada cartão é um rádio nativo dentro do label', () => {
    render(<MenuGroup />);
    const group = screen.getByRole('group', { name: 'Tipo de cardápio' });
    const radio = within(group).getByRole('radio', { name: 'Hamburgueria' });

    expect(group.tagName).toBe('FIELDSET');
    expect(radio.tagName).toBe('INPUT');
    expect(radio.closest('label')).not.toBeNull();
    expect(within(group).getAllByRole('radio')).toHaveLength(2);
  });

  it('nenhuma opção vem escolhida; tocar no cartão escolhe uma só', () => {
    render(<MenuGroup />);
    const burger = screen.getByRole('radio', { name: 'Hamburgueria' }) as HTMLInputElement;
    const acai = screen.getByRole('radio', { name: 'Açaí' }) as HTMLInputElement;

    expect(burger.checked || acai.checked).toBe(false);
    fireEvent.click(screen.getByText('Açaí'));

    expect(acai.checked).toBe(true);
    expect(burger.checked).toBe(false);
  });

  it('o erro fica ligado ao grupo por aria-describedby', () => {
    render(<MenuGroup error="Escolha o tipo de cardápio." />);
    const group = screen.getByRole('group', { name: 'Tipo de cardápio' });
    const errorId = group.getAttribute('aria-describedby') ?? '';

    expect(document.getElementById(errorId)?.textContent).toBe('Escolha o tipo de cardápio.');
  });
});

describe('CheckboxCardGroup', () => {
  it('nenhum canal vem marcado nem travado (D-02) e cada um alterna sozinho', () => {
    render(<ChannelGroup />);
    const ifood = screen.getByRole('checkbox', { name: 'iFood' }) as HTMLInputElement;
    const counter = screen.getByRole('checkbox', { name: 'Balcão' }) as HTMLInputElement;

    expect([ifood.checked, counter.checked, ifood.disabled]).toEqual([false, false, false]);
    fireEvent.click(ifood);
    fireEvent.click(counter);
    fireEvent.click(ifood);

    expect([ifood.checked, counter.checked]).toEqual([false, true]);
  });

  it('a dica do grupo é lida junto com a legenda', () => {
    render(<ChannelGroup />);
    const group = screen.getByRole('group', { name: 'Onde você vende?' });
    const hintId = group.getAttribute('aria-describedby') ?? '';

    expect(document.getElementById(hintId)?.textContent).toBe(
      'Marque todos que usa. Pelo menos um.',
    );
  });
});

describe('Badge e Skeleton', () => {
  it('Badge mostra ícone + rótulo e não é interativo', () => {
    const { container } = render(<Badge tone="warning" label="Plano a confirmar" />);

    expect(screen.getByText('Plano a confirmar')).toBeDefined();
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.querySelector('button, a, [tabindex]')).toBeNull();
  });

  it('Badge neutral sem ícone mostra só o rótulo', () => {
    const { container } = render(<Badge tone="neutral" label="iFood" />);

    expect(container.querySelector('svg')).toBeNull();
  });

  it('Skeleton é decorativo e só pulsa com movimento permitido', () => {
    const { container } = render(<Skeleton shape="text" />);
    const block = container.firstElementChild;

    expect(block?.getAttribute('aria-hidden')).toBe('true');
    expect(block?.className).toContain('motion-safe:animate-pulse');
    expect(block?.className).not.toMatch(/(^|\s)animate-pulse/);
  });
});

describe('ProgressSteps e FormActionBar', () => {
  it('ProgressSteps: <ol> com 3 itens, aria-current só no passo atual e o texto visível', () => {
    render(
      <ProgressSteps
        stepNames={['Sua loja', 'Plano do iFood', 'Promoções']}
        current={2}
        label="Passo 2 de 3 · Plano do iFood"
      />,
    );
    const items = within(screen.getByRole('list')).getAllByRole('listitem');

    expect(screen.getByText('Passo 2 de 3 · Plano do iFood')).toBeDefined();
    expect(items.map((item) => item.getAttribute('aria-current'))).toEqual([null, 'step', null]);
  });

  it('FormActionBar fica preso embaixo no celular, com área segura, e solto a partir de md', () => {
    const { container } = render(
      <FormActionBar>
        <button type="submit">Continuar</button>
      </FormActionBar>,
    );
    const classes = container.firstElementChild?.className.split(' ') ?? [];

    expect(classes).toEqual(expect.arrayContaining(['sticky', 'bottom-0', 'pb-safe', 'md:static']));
  });
});
