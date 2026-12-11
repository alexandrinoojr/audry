import { type AppDeps, createApp } from './app';
import { createConfigLoader } from './shared/config';
import { createJsonLogger } from './shared/logger';

/** Dependências reais do Worker. Testes montam as suas com fakes nomeados. */
function createProductionDeps(): AppDeps {
  return { configLoader: createConfigLoader(), logger: createJsonLogger() };
}

// Um app por isolate: a config fica em cache no carregador e as rotas são montadas uma vez.
const app = createApp(createProductionDeps());

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Cloudflare.Env>;
