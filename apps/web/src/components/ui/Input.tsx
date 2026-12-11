import type { ChangeEvent, Ref } from 'react';
import type { FieldControlProps } from './Field';

export interface InputProps extends FieldControlProps {
  readonly name: string;
  readonly type: 'email' | 'text' | 'date';
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly onBlur?: () => void;
  readonly autoComplete: string;
  readonly inputMode?: 'email' | 'numeric' | 'decimal' | 'text';
  readonly maxLength?: number;
  readonly isReadOnly?: boolean;
  /** Números (código, valores): `tabular-nums`. */
  readonly isNumeric?: boolean;
  /** Unidade fixa à direita, dentro do campo (ex.: "%"); o leitor de tela a lê logo depois do campo. */
  readonly suffix?: string;
  readonly ref?: Ref<HTMLInputElement>;
}

const BASE_CLASSES =
  'h-12 w-full rounded-md border border-text-muted bg-surface px-4 text-body text-text aria-invalid:border-2 aria-invalid:border-error-border read-only:bg-surface-soft';

function inputClasses(props: InputProps): string {
  const numeric = props.isNumeric === true ? ' tabular-nums' : '';
  const suffixRoom = props.suffix === undefined ? '' : ' pr-12';
  return `${BASE_CLASSES}${numeric}${suffixRoom}`;
}

/**
 * Campo de texto de 48px e 16px (sem zoom no iOS), para usar dentro do `Field`.
 * Exemplo: <Input {...control} name="email" type="email" value={email} onValueChange={setEmail} autoComplete="email" />
 */
export function Input(props: InputProps) {
  const { onValueChange, isReadOnly, isNumeric: _numeric, suffix, ...native } = props;
  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    onValueChange(event.target.value);
  }
  const input = (
    <input
      {...native}
      readOnly={isReadOnly === true}
      onChange={handleChange}
      className={inputClasses(props)}
    />
  );
  if (suffix === undefined) return input;
  return (
    <div className="relative">
      {input}
      <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-body text-text-muted">
        {suffix}
      </span>
    </div>
  );
}
