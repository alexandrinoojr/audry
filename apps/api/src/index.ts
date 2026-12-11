import { createApp } from './app';
import { createProductionDeps } from './production-deps';

// O runtime acha a classe do Durable Object pelo export do módulo principal (wrangler.jsonc).
export { AuthThrottle } from './shared/rate-limit/auth-throttle';

// Um app por isolate: a config fica em cache no carregador e as rotas são montadas uma vez.
// O que é de cada requisição (conexão do banco) nasce em createRequestServices.
const app = createApp(createProductionDeps());

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Cloudflare.Env>;
