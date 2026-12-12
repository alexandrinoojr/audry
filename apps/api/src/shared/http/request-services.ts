import type { AuthGateway } from '../../modules/auth/application/auth-gateway';
import type { SessionStatus } from '../../modules/auth/application/session-status';
import type { TokenVerifier } from '../../modules/auth/application/token-verifier';
import type { MeReader } from '../../modules/me/application/me-reader';
import type { StoreCreator } from '../../modules/onboarding/application/store-creator';
import type { CampaignStore } from '../../modules/stores/application/campaign-store';
import type { OnboardingCompleter } from '../../modules/stores/application/complete-onboarding';
import type { IfoodPlanStore } from '../../modules/stores/application/ifood-plan-store';
import type { StoreReader } from '../../modules/stores/application/store-reader';
import type { StoreProfileUpdater } from '../../modules/stores/application/update-store-profile';
import type { Config } from '../config';
import type { RateLimitStore } from '../rate-limit/rate-limit-store';

/**
 * Serviços de uma requisição. O resto da API depende só destas interfaces; produção monta em
 * `production-deps.ts` e os testes em `buildTestDeps` com fakes nomeados.
 * `release()` devolve o fechamento da conexão do banco (para o `waitUntil`) ou null se nada abriu.
 */
export type RequestServices = {
  readonly authGateway: AuthGateway;
  readonly tokenVerifier: TokenVerifier;
  readonly sessionStatus: SessionStatus;
  readonly meReader: MeReader;
  /** Passo 1 do cadastro: perfil + loja + vínculo numa transação. */
  readonly storeCreator: StoreCreator;
  /** Resumo da loja por id, sob RLS (null para loja alheia ou inexistente). */
  readonly storeReader: StoreReader;
  /** Histórico do plano do iFood da loja, sob RLS (passo 2 e Minha loja). */
  readonly ifoodPlanStore: IfoodPlanStore;
  /** Promoções da loja, sob RLS, sempre pela cadeia loja → promoção (passo 3 e Minha loja). */
  readonly campaignStore: CampaignStore;
  /** Conclusão do cadastro (passo 3), sob RLS. */
  readonly onboardingCompleter: OnboardingCompleter;
  /** Edição do perfil da loja (nome, cidade, cardápio, canais), sob RLS. */
  readonly storeProfileUpdater: StoreProfileUpdater;
  /** Contadores dos limites de `/api/v1/auth` (Durable Object `AuthThrottle` em produção). */
  readonly rateLimitStore: RateLimitStore;
  readonly release: () => Promise<void> | null;
};

/** O que a fábrica recebe: bindings do Worker (HYPERDRIVE) e a config já validada. */
export type RequestScope = {
  readonly env: Cloudflare.Env;
  readonly config: Config;
};

/** Exemplo: const services = createRequestServices({ env: c.env, config: c.var.config }); */
export type RequestServicesFactory = (scope: RequestScope) => RequestServices;
