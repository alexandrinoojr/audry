// Data do calendário (AAAA-MM-DD) não tem fuso: formata em UTC para não andar um dia.
const CALENDAR_DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' });

/**
 * Data do calendário no formato do dono, `dd/mm/aaaa` (UI-SPEC, Typography).
 * Exemplo: formatCalendarDate('2026-12-11') === '11/12/2026'
 */
export function formatCalendarDate(isoDate: string): string {
  return CALENDAR_DATE_FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}
