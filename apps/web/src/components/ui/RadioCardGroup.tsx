import type { Ref } from 'react';
import { ChoiceCard } from './ChoiceCard';
import { ChoiceFieldset } from './ChoiceFieldset';

export interface ChoiceOption<Value extends string> {
  readonly value: Value;
  readonly label: string;
}

export interface RadioCardGroupProps<Value extends string> {
  readonly legend: string;
  readonly name: string;
  readonly options: readonly ChoiceOption<Value>[];
  readonly value: Value | null;
  readonly onValueChange: (value: Value) => void;
  readonly hint?: string;
  readonly error?: string | null;
  /** Ref do primeiro rádio: a tela leva o foco a ele quando o grupo é o primeiro inválido. */
  readonly firstInputRef?: Ref<HTMLInputElement>;
}

/**
 * Grupo de escolha única em cartões (tipo de cardápio, plano, tipo de promoção), com rádio
 * nativo: "Tipo de cardápio, Hamburgueria, selecionado, 1 de 6" no leitor de tela.
 * Exemplo: <RadioCardGroup legend="Tipo de cardápio" name="menuType" options={opts} value={v} onValueChange={setV} />
 */
export function RadioCardGroup<Value extends string>(props: RadioCardGroupProps<Value>) {
  const isInvalid = props.error !== undefined && props.error !== null;
  return (
    <ChoiceFieldset legend={props.legend} hint={props.hint} error={props.error}>
      {props.options.map((option, index) => (
        <ChoiceCard
          key={option.value}
          type="radio"
          name={props.name}
          value={option.value}
          label={option.label}
          isChecked={props.value === option.value}
          isInvalid={isInvalid}
          inputRef={index === 0 ? props.firstInputRef : undefined}
          onCheckedChange={() => props.onValueChange(option.value)}
        />
      ))}
    </ChoiceFieldset>
  );
}
