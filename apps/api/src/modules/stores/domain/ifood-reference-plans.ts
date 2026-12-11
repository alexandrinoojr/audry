import type { IfoodPlanType } from '@audry/contracts/ifood-plan';

/** Comissão de referência de um plano do iFood, só para pré-preencher o passo 2 (D-06). */
export type IfoodReferencePlan = {
  readonly planType: IfoodPlanType;
  /** Fração decimal em texto, como o numeric(7,4) do banco: '0.1200' = 12%. */
  readonly commissionRate: string;
};

/**
 * Valores de referência da comissão (D-06, RESEARCH Pattern 13). O app nunca fixa esses números:
 * ele os lê de `GET /api/v1/reference/ifood-plans` e mostra "Confira no seu contrato".
 *
 * Fonte: FONTES DE TERCEIROS, sem fonte oficial do iFood encontrada. Artigo da Saipos "Planos
 * iFood" (saipos.com/integracoes/ifood/planos-ifood, atualizado em 23/06/2025) e outras fontes de
 * 2026 trazem 12% (Básico) e 23% (Entrega). Incerteza alta: o Plano Entrega não existe em todas as
 * cidades e há relato de 27% em comentários de donos. Conferido em 2026-12-11; confirmar com
 * fonte oficial antes da produção (Deferred da fase 1).
 */
export const IFOOD_REFERENCE_PLANS: readonly IfoodReferencePlan[] = [
  { planType: 'basic', commissionRate: '0.1200' },
  { planType: 'delivery', commissionRate: '0.2300' },
];
