/**
 * Teto de promoções abertas por loja. Suposição do planner (UI Considerations, overflow de muitas
 * promoções; nenhum requisito pede número): 20 cobre com folga quem ativa cupom, entrega grátis e
 * descontos ao mesmo tempo, e protege a lista e a regra 3 da fase 3 de volume sem sentido
 * (T-01-46). Promoções encerradas antes de hoje não contam. Rever com uso real.
 */
export const MAX_OPEN_CAMPAIGNS_PER_STORE = 20;

/**
 * Aberta em `today` (AAAA-MM-DD): sem fim ou com fim hoje ou depois.
 * Exemplo: isCampaignOpen('2026-12-10', '2026-12-11') === false
 */
export function isCampaignOpen(endDate: string | null, today: string): boolean {
  return endDate === null || endDate >= today;
}

/**
 * Mais uma promoção aberta passaria do teto? Exemplo: wouldExceedOpenLimit(20) === true
 */
export function wouldExceedOpenLimit(openCount: number): boolean {
  return openCount >= MAX_OPEN_CAMPAIGNS_PER_STORE;
}
