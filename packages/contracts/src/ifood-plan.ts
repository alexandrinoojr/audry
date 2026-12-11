import { z } from 'zod';
import { DecimalRateSchema } from './decimal-rate';

/** Planos do iFood aceitos (iguais ao CHECK ck_store_ifood_plans_plan_type do banco). */
export const IFOOD_PLAN_TYPES = ['basic', 'delivery'] as const;

export type IfoodPlanType = (typeof IFOOD_PLAN_TYPES)[number];

/**
 * Comissão como fração decimal em texto (`'0.2300'` = 23%). A conversão 23 ↔ 0,23 é só
 * formatação de exibição no app (D-07). Exemplo: CommissionRateSchema.parse('0.125')
 */
export const CommissionRateSchema = DecimalRateSchema;

/**
 * Corpo de `PUT /api/v1/stores/:storeId/ifood-plan` (passo 2 e Minha loja). `validFromDate` é
 * opcional (`AAAA-MM-DD`): o primeiro plano vale desde o cadastro da loja e os seguintes desde a
 * data informada (padrão: hoje em São Paulo); a regra fica no back-end (`resolveValidFromDate`).
 * Exemplo: IfoodPlanInputSchema.parse({ planType: 'delivery', commissionRate: '0.2300' })
 */
export const IfoodPlanInputSchema = z.strictObject({
  planType: z.enum(IFOOD_PLAN_TYPES),
  commissionRate: CommissionRateSchema,
  validFromDate: z.iso.date().optional(),
});

export type IfoodPlanInput = z.infer<typeof IfoodPlanInputSchema>;

/**
 * Plano vigente da loja como a API devolve (resposta do PUT e campo `ifoodPlan` do resumo).
 * Exemplo: IfoodPlanViewSchema.parse({ planType: 'delivery', commissionRate: '0.2300', validFromDate: '2026-12-11' })
 */
export const IfoodPlanViewSchema = z.strictObject({
  planType: z.enum(IFOOD_PLAN_TYPES),
  commissionRate: CommissionRateSchema,
  validFromDate: z.iso.date(),
});

export type IfoodPlanView = z.infer<typeof IfoodPlanViewSchema>;

/**
 * Resposta de `GET /api/v1/reference/ifood-plans`: comissão de referência de cada plano, para
 * pré-preencher o campo (D-06). Plano sem referência simplesmente não aparece na lista; o app
 * deixa o campo vazio. Os números moram só no back-end.
 * Exemplo: IfoodReferencePlansSchema.parse({ plans: [{ planType: 'basic', commissionRate: '0.1200' }] })
 */
export const IfoodReferencePlansSchema = z.strictObject({
  plans: z.array(
    z.strictObject({ planType: z.enum(IFOOD_PLAN_TYPES), commissionRate: CommissionRateSchema }),
  ),
});

export type IfoodReferencePlans = z.infer<typeof IfoodReferencePlansSchema>;
