import type { Ref } from 'react';
import { ChoiceCard } from './ChoiceCard';
import { ChoiceFieldset } from './ChoiceFieldset';
import type { ChoiceOption } from './RadioCardGroup';

export interface CheckboxCardGroupProps<Key extends string> {
  readonly legend: string;
  readonly name: string;
  readonly options: readonly ChoiceOption<Key>[];
  readonly values: Readonly<Record<Key, boolean>>;
  readonly onToggle: (key: Key, isChecked: boolean) => void;
  readonly hint?: string;
  readonly error?: string | null;
  /** Ref do primeiro checkbox: a tela leva o foco a ele quando o grupo é o primeiro inválido. */
  readonly firstInputRef?: Ref<HTMLInputElement>;
}

/**
 * Grupo de escolha múltipla em cartões (canais de venda), com checkbox nativo. Nenhuma opção vem
 * marcada nem travada pelo componente (D-02): o estado é todo de quem usa.
 * Exemplo: <CheckboxCardGroup legend="Onde você vende?" name="channels" options={opts} values={v} onToggle={toggle} />
 */
export function CheckboxCardGroup<Key extends string>(props: CheckboxCardGroupProps<Key>) {
  const isInvalid = props.error !== undefined && props.error !== null;
  return (
    <ChoiceFieldset legend={props.legend} hint={props.hint} error={props.error}>
      {props.options.map((option, index) => (
        <ChoiceCard
          key={option.value}
          type="checkbox"
          name={props.name}
          value={option.value}
          label={option.label}
          isChecked={props.values[option.value]}
          isInvalid={isInvalid}
          inputRef={index === 0 ? props.firstInputRef : undefined}
          onCheckedChange={(isChecked) => props.onToggle(option.value, isChecked)}
        />
      ))}
    </ChoiceFieldset>
  );
}
