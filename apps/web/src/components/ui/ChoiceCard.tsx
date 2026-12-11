import type { ChangeEvent, Ref } from 'react';
import { Icon } from './Icon';

export interface ChoiceCardProps {
  readonly type: 'radio' | 'checkbox';
  readonly name: string;
  readonly value: string;
  readonly label: string;
  readonly isChecked: boolean;
  readonly isInvalid: boolean;
  readonly onCheckedChange: (isChecked: boolean) => void;
  readonly inputRef?: Ref<HTMLInputElement> | undefined;
}

// A partir de sm: alvo de 56px (16px em cima e embaixo + indicador de 24px, UI-SPEC). No celular
// o indicador fica acima do rótulo: em 2 colunas de 320px, lado a lado, "Hamburgueria" quebrava
// no meio da palavra (visto no navegador real, plan 01-11).
const CARD_CLASSES =
  'flex cursor-pointer flex-col items-start gap-2 rounded-md bg-surface px-3 py-3 text-body sm:flex-row sm:items-center sm:py-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-link';
const CHECKED_CARD = 'border-2 border-brand bg-surface-soft font-bold';
const UNCHECKED_CARD = 'border border-border';
const INVALID_CARD = 'border-2 border-error-border';
const INDICATOR_CLASSES = 'inline-flex size-6 shrink-0 items-center justify-center border-2';
const CHECKED_INDICATOR = 'border-brand bg-brand text-surface';
const UNCHECKED_INDICATOR = 'border-text-muted bg-surface';

function cardClasses(props: ChoiceCardProps): string {
  if (props.isChecked) return `${CARD_CLASSES} ${CHECKED_CARD}`;
  return `${CARD_CLASSES} ${props.isInvalid ? INVALID_CARD : UNCHECKED_CARD}`;
}

function indicatorClasses(props: ChoiceCardProps): string {
  const shape = props.type === 'radio' ? 'rounded-full' : '';
  const state = props.isChecked ? CHECKED_INDICATOR : UNCHECKED_INDICATOR;
  return `${INDICATOR_CLASSES} ${shape} ${state}`;
}

/**
 * Cartão de escolha com o `<input>` nativo dentro do `<label>`: o leitor de tela ouve o grupo, a
 * opção e o estado; o teclado funciona como num rádio ou checkbox comum. Usado por
 * `RadioCardGroup` e `CheckboxCardGroup`, nunca sozinho.
 * Exemplo: <ChoiceCard type="radio" name="menuType" value="burger" label="Hamburgueria" isChecked ... />
 */
export function ChoiceCard(props: ChoiceCardProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    props.onCheckedChange(event.target.checked);
  }
  return (
    <label className={cardClasses(props)}>
      <input
        ref={props.inputRef}
        className="sr-only"
        type={props.type}
        name={props.name}
        value={props.value}
        checked={props.isChecked}
        onChange={handleChange}
      />
      <span aria-hidden="true" className={indicatorClasses(props)}>
        {props.isChecked ? <Icon name="check" size={16} /> : null}
      </span>
      <span className="min-w-0">{props.label}</span>
    </label>
  );
}
