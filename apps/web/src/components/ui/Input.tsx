import type { ChangeEvent, Ref } from 'react';
import type { FieldControlProps } from './Field';

export interface InputProps extends FieldControlProps {
  readonly name: string;
  readonly type: 'email' | 'text';
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly onBlur?: () => void;
  readonly autoComplete: string;
  readonly inputMode?: 'email' | 'numeric' | 'text';
  readonly maxLength?: number;
  readonly isReadOnly?: boolean;
  /** Números (código, valores): `tabular-nums`. */
  readonly isNumeric?: boolean;
  readonly ref?: Ref<HTMLInputElement>;
}

const BASE_CLASSES =
  'h-12 w-full rounded-md border border-text-muted bg-surface px-4 text-body text-text aria-invalid:border-2 aria-invalid:border-error-border read-only:bg-surface-soft';

/**
 * Campo de texto de 48px e 16px (sem zoom no iOS), para usar dentro do `Field`.
 * Exemplo: <Input {...control} name="email" type="email" value={email} onValueChange={setEmail} autoComplete="email" />
 */
export function Input(props: InputProps) {
  const { onValueChange, isReadOnly, isNumeric, ...native } = props;
  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    onValueChange(event.target.value);
  }
  return (
    <input
      {...native}
      readOnly={isReadOnly === true}
      onChange={handleChange}
      className={isNumeric === true ? `${BASE_CLASSES} tabular-nums` : BASE_CLASSES}
    />
  );
}
