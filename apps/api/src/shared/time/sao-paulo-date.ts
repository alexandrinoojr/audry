import type { Clock } from '../clock';

// 'en-CA' formata como AAAA-MM-DD. O fuso é fixo: o negócio (iFood, pedidos, cadastro) é do Brasil
// e a data do dia tem de ser a do dono, não a do servidor (UTC).
const SAO_PAULO_DATE_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Data de hoje no fuso de São Paulo, `AAAA-MM-DD`, a partir do relógio injetado.
 * Exemplo: todayInSaoPaulo(systemClock) === '2026-12-11' (às 01:30 UTC do dia 12, ainda é dia 11)
 */
export function todayInSaoPaulo(clock: Clock): string {
  return SAO_PAULO_DATE_FORMAT.format(new Date(clock.nowMs()));
}
