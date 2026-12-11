import { type ReactNode, useId } from 'react';

/** Props de acessibilidade que o `Field` entrega ao controle (normalmente um `Input`). */
export interface FieldControlProps {
  readonly id: string;
  readonly 'aria-describedby'?: string;
  readonly 'aria-invalid'?: true;
}

export interface FieldProps {
  readonly label: string;
  readonly hint?: string;
  readonly error?: string | null;
  readonly children: (control: FieldControlProps) => ReactNode;
}

function describedBy(ids: readonly (string | null)[]): string | undefined {
  const present = ids.filter((id): id is string => id !== null);
  return present.length > 0 ? present.join(' ') : undefined;
}

function controlProps(id: string, hintId: string | null, errorId: string | null) {
  const describedById = describedBy([errorId, hintId]);
  const props: FieldControlProps = {
    id,
    ...(describedById === undefined ? {} : { 'aria-describedby': describedById }),
    ...(errorId === null ? {} : { 'aria-invalid': true }),
  };
  return props;
}

/**
 * Rótulo sempre visível acima, dica e erro abaixo, ligados ao controle por `aria-describedby`
 * (UI-SPEC, Field). O erro usa só os tokens isolados de erro (decisão 11 do dono).
 * Exemplo: <Field label="Seu e-mail" error={emailError}>{(c) => <Input {...c} type="email" />}</Field>
 */
export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId();
  const hintId = hint === undefined ? null : `${id}-hint`;
  const errorId = error === undefined || error === null ? null : `${id}-error`;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-label font-bold">
        {label}
      </label>
      {children(controlProps(id, hintId, errorId))}
      {hintId === null ? null : (
        <p id={hintId} className="text-label text-text-muted">
          {hint}
        </p>
      )}
      {errorId === null ? null : (
        <p id={errorId} className="text-label text-error-text">
          {error}
        </p>
      )}
    </div>
  );
}
