import { type ChangeEvent, type Ref, useId } from 'react';

export interface SegmentedOption<Value extends string> {
  readonly value: Value;
  readonly label: string;
}

export interface SegmentedControlProps<Value extends string> {
  /** Nome do grupo para o leitor de tela (ex.: "Desconto em reais ou em porcentagem"). */
  readonly label: string;
  readonly options: readonly SegmentedOption<Value>[];
  readonly value: Value;
  readonly onValueChange: (value: Value) => void;
  /** Ref do rádio marcado: a tela leva o foco a ele quando precisa. */
  readonly checkedInputRef?: Ref<HTMLInputElement>;
}

const OPTION_CLASSES =
  'inline-flex min-h-11 min-w-12 cursor-pointer items-center justify-center rounded-md px-4 text-body font-bold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-link';
const CHECKED_OPTION = 'bg-brand text-surface';
const UNCHECKED_OPTION = 'text-link hover:bg-surface-soft';

/**
 * Escolha curta entre 2 opções lado a lado ("R$ | %", UI-SPEC): `role="radiogroup"` com rádios
 * nativos (setas do teclado funcionam), cada opção com 44px de altura.
 * Exemplo: <SegmentedControl label="Desconto em reais ou em porcentagem" options={kinds} value={kind} onValueChange={setKind} />
 */
export function SegmentedControl<Value extends string>(props: SegmentedControlProps<Value>) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={props.label}
      className="inline-flex gap-1 self-start rounded-md border border-text-muted bg-surface p-1"
    >
      {props.options.map((option) => (
        <SegmentedOptionLabel key={option.value} name={name} option={option} props={props} />
      ))}
    </div>
  );
}

function SegmentedOptionLabel<Value extends string>(input: {
  readonly name: string;
  readonly option: SegmentedOption<Value>;
  readonly props: SegmentedControlProps<Value>;
}) {
  const { option, props } = input;
  const isChecked = props.value === option.value;
  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    if (event.target.checked) props.onValueChange(option.value);
  }
  return (
    <label className={`${OPTION_CLASSES} ${isChecked ? CHECKED_OPTION : UNCHECKED_OPTION}`}>
      <input
        ref={isChecked ? props.checkedInputRef : undefined}
        className="sr-only"
        type="radio"
        name={input.name}
        value={option.value}
        checked={isChecked}
        onChange={handleChange}
      />
      {option.label}
    </label>
  );
}
