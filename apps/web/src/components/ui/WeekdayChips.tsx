import { WEEKDAYS } from '@audry/contracts/campaign';
import { type Ref, useId } from 'react';
import { describeWeekdays } from '../../lib/campaign-summary';
import { messages } from '../../lib/messages';
import { Button } from './Button';

export interface WeekdayChipsProps {
  readonly legend: string;
  /** Dias marcados, 0 = domingo … 6 = sábado. */
  readonly value: readonly number[];
  readonly onValueChange: (weekdays: number[]) => void;
  readonly error?: string | null;
  /** Ref do primeiro chip: a tela leva o foco a ele quando o grupo é o primeiro inválido. */
  readonly firstChipRef?: Ref<HTMLButtonElement>;
}

const CHIP_CLASSES =
  'inline-flex size-12 shrink-0 items-center justify-center rounded-full text-label font-bold motion-safe:transition-colors';
const SELECTED_CHIP = 'border-2 border-brand bg-brand text-surface';
const UNSELECTED_CHIP = 'border border-text-muted bg-surface text-text';

function toggleDay(value: readonly number[], day: number): number[] {
  const next = value.includes(day) ? value.filter((item) => item !== day) : [...value, day];
  return next.sort((a, b) => a - b);
}

/**
 * Dias da semana em que a promoção vale (UI-SPEC, WeekdayChips): 7 botões `aria-pressed` de
 * 48×48px que quebram linha com gap de 8px em 320px, o `ghost` "Todos os dias" e o resumo em
 * texto ("Vale em: seg a sex"), que dá o estado sem depender de cor.
 * Exemplo: <WeekdayChips legend="Em quais dias vale?" value={days} onValueChange={setDays} />
 */
export function WeekdayChips(props: WeekdayChipsProps) {
  const id = useId();
  const hasError = props.error !== undefined && props.error !== null;
  const summaryId = `${id}-summary`;
  const errorId = hasError ? `${id}-error` : null;
  return (
    <fieldset
      className="flex min-w-0 flex-col gap-2"
      aria-describedby={[errorId, summaryId].filter((item) => item !== null).join(' ')}
    >
      <legend className="mb-2 text-label font-bold">{props.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {WEEKDAYS.map((day) => (
          <DayChip key={day} day={day} props={props} />
        ))}
      </div>
      <div>
        <Button
          type="button"
          variant="ghost"
          size="md"
          onClick={() => props.onValueChange([...WEEKDAYS])}
        >
          {messages.promotionForm.allDays}
        </Button>
      </div>
      <p id={summaryId} className="text-label text-text-muted">
        {props.value.length === 0
          ? null
          : messages.promotionForm.weekdaysSummary(describeWeekdays(props.value))}
      </p>
      {errorId === null ? null : (
        <p id={errorId} className="text-label text-error-text">
          {props.error}
        </p>
      )}
    </fieldset>
  );
}

function DayChip(input: { readonly day: number; readonly props: WeekdayChipsProps }) {
  const { day, props } = input;
  const isSelected = props.value.includes(day);
  return (
    <button
      ref={day === WEEKDAYS[0] ? props.firstChipRef : undefined}
      type="button"
      aria-pressed={isSelected}
      className={`${CHIP_CLASSES} ${isSelected ? SELECTED_CHIP : UNSELECTED_CHIP}`}
      onClick={() => props.onValueChange(toggleDay(props.value, day))}
    >
      {messages.weekdayChips[day]}
    </button>
  );
}
