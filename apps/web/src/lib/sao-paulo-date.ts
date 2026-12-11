// 'en-CA' formata como AAAA-MM-DD. Mesmo fuso da API (todayInSaoPaulo): o dia é o do dono.
const SAO_PAULO_DATE_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Data de um instante no fuso de São Paulo, `AAAA-MM-DD` (padrão do campo "Vale desde").
 * Exemplo: saoPauloDate(new Date('2026-12-12T01:30:00Z')) === '2026-12-11'
 */
export function saoPauloDate(instant: Date): string {
  return SAO_PAULO_DATE_FORMAT.format(instant);
}
