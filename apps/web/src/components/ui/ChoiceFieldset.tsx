import { type ReactNode, useId } from 'react';

export interface ChoiceFieldsetProps {
  readonly legend: string;
  readonly hint?: string | undefined;
  readonly error?: string | null | undefined;
  readonly children: ReactNode;
}

/**
 * `<fieldset>` + `<legend>` dos grupos de cartões: legenda 14px/700, dica e erro abaixo ligados
 * por `aria-describedby`, e a grade de 2 colunas no celular e 3 a partir de `sm` (UI-SPEC).
 * Exemplo: <ChoiceFieldset legend="Tipo de cardápio" error={error}>{cards}</ChoiceFieldset>
 */
export function ChoiceFieldset({ legend, hint, error, children }: ChoiceFieldsetProps) {
  const id = useId();
  const hintId = hint === undefined ? null : `${id}-hint`;
  const errorId = error === undefined || error === null ? null : `${id}-error`;
  const describedBy = [errorId, hintId].filter((value) => value !== null).join(' ');
  return (
    <fieldset
      className="flex min-w-0 flex-col gap-2"
      aria-describedby={describedBy === '' ? undefined : describedBy}
    >
      <legend className="mb-2 text-label font-bold">{legend}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{children}</div>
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
    </fieldset>
  );
}
