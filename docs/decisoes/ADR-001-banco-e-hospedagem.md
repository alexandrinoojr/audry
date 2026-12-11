# ADR-001 · Banco de dados e hospedagem com custo baixo

- **Status:** aprovada em 11/12/2026, com a condição de reforçar a segurança do Supabase (ver [seguranca-supabase.md](../seguranca/seguranca-supabase.md))
- **Data:** 11/12/2026
- **Contexto de custo:** zero até os primeiros clientes pagantes e no máximo ~R$ 200/mês até cerca de 300 lojas.

## Contexto

O que o Audry precisa da infraestrutura:
- guardar dinheiro e pedidos com consistência, para comparar repasse previsto e pago, somar por semana e por canal e cruzar pedidos com lançamentos;
- isolar os dados de cada loja (multi-tenant) e cumprir a LGPD;
- rodar jobs agendados: sincronizar o iFood todo dia, conferir o repasse no dia do pagamento e mandar os resumos;
- receber arquivos (relatório do iFood) por upload e por e-mail encaminhado;
- servir um PWA rápido no celular;
- ter login simples: Google e e-mail com link mágico (WhatsApp depois).

## Decisão

| Camada | Escolha | Por quê |
|---|---|---|
| Banco | **PostgreSQL no Supabase**, região São Paulo (`sa-east-1`) | Os dados são relacionais (loja → pedido → lançamento → repasse → achado) e o produto é feito de somas e cruzamentos, que é o forte do SQL. O Row Level Security isola cada loja no próprio banco. A região São Paulo ajuda na LGPD e na latência |
| Login | **Supabase Auth** com **Google** e link mágico por e-mail | Já vem junto, sem outro fornecedor. O Google é um toque para quem já tem Gmail no celular, e o link mágico atende quem não usa Google. Login por WhatsApp (OTP) entra depois |
| Arquivos | **Supabase Storage** (bucket privado) | Relatórios enviados e planilhas de provas geradas |
| API e jobs | **Cloudflare Workers** com Hono e TypeScript | Plano grátis generoso e uso comercial permitido. Cron Triggers para a sincronização diária, Queues para processar loja a loja, sem servidor para manter |
| E-mail de entrada | **Cloudflare Email Routing** → Worker | O endereço `relatorio@dominio` recebe o e-mail do iFood e o Worker lê o anexo. Custo zero |
| Front-end | **React + Vite + vite-plugin-pwa** no **Cloudflare Pages** | É um PWA estático, sem necessidade de servidor. Hospedagem grátis com uso comercial e domínio próprio |
| Notificações | Web Push (VAPID) e **WhatsApp Cloud API** (Meta) | O push é grátis. No WhatsApp se paga por mensagem de modelo enviada, e o volume por loja é baixo |
| Pagamentos | A decidir no ADR-002 (Asaas, Mercado Pago ou Stripe) | Precisa de Pix e cartão recorrente no Brasil |
| Monorepo | pnpm workspaces: `apps/web`, `apps/api`, `packages/auditoria`, `supabase/` | As regras de achado ficam num pacote puro, testável e compartilhado |

## Custo estimado por fase

| Fase | Lojas | Itens pagos | Custo/mês aprox. |
|---|---|---|---|
| Construção e beta fechado | até ~20 | Só o domínio (~R$ 40/ano) | ~R$ 0 |
| Primeiros clientes pagantes | até ~300 | Supabase Pro (US$ 25), Workers Paid (US$ 5) e WhatsApp por uso | ~R$ 170 a R$ 220 |
| Crescimento | 300 a 2.000 | O Supabase cobra extra por espaço e computação; o resto escala por uso | Acompanhar mês a mês; a margem por loja continua acima de 90% |

**Por que pagar o Supabase Pro antes do primeiro cliente pagante:**
- o plano grátis **pausa o projeto** depois de uma semana sem uso;
- o plano grátis **não tem backup**;
- com dinheiro e dados de clientes, ter backup diário é obrigatório.

**Tamanho estimado dos dados:**
- uma loja com ~1.500 pedidos/mês ocupa ~2 a 4 MB/mês com os lançamentos;
- 300 lojas ocupam ~1 GB/ano, o que cabe com folga nos 8 GB do Pro.

> **Confirmar antes de contratar:** os preços e limites são de memória e podem ter mudado. Antes de contratar, conferir nas páginas de preço do Supabase, da Cloudflare e da Meta (WhatsApp) em reais.

## Modelo multitenant

O Audry é **multitenant com banco e schema compartilhados** (modelo "pool"). Todas as lojas ficam nas mesmas tabelas, e cada linha tem `store_id`.

- **Isolamento:**
  - é feito pelo **Row Level Security** do Postgres, uma política por tabela;
  - as políticas liberam a linha só se o usuário logado for membro daquela loja (`store_members`);
  - o isolamento acontece dentro do banco, então um erro no código do front ou da API não vaza dados de outra loja.
- **Jobs do back-end:**
  - usam uma conexão de serviço e **sempre filtram por `store_id`**;
  - esse filtro é forçado pela interface `packages/db`, que não aceita consulta sem loja.
- **Por que não um banco ou um schema por loja:** com centenas de lojas pequenas, isso multiplica custo, migrações e backups sem ganho real. O modelo pool é o padrão de SaaS de pequeno e médio porte.
- **Saída futura:** se uma rede grande exigir isolamento físico, ela pode ganhar um projeto Supabase dedicado com o mesmo schema, porque as migrações são as mesmas.

## Custos da Cloudflare (conferidos em 11/12/2026 em fontes secundárias; validar na página oficial)

| Serviço | Plano grátis | Workers Paid (US$ 5/mês por conta) |
|---|---|---|
| Workers (API e jobs) | 100 mil requisições/dia e **10 ms de CPU por requisição** | 10 milhões de requisições e 30 milhões de ms de CPU por mês incluídos; excedente de US$ 0,30 por milhão de requisições e US$ 0,02 por milhão de ms de CPU; até 30 s de CPU por requisição |
| Cron Triggers | Até 5 agendamentos, com o mesmo limite de CPU | Incluído, com até 15 min de CPU para crons de 1 hora ou mais |
| Queues | — | 1 milhão de operações/mês incluídas; excedente de US$ 0,40 por milhão |
| Pages (PWA estático) | Grátis, com tráfego estático sem custo | Igual |
| Email Routing | Grátis | Grátis |
| Domínio (Registrar) | Preço de custo do registro, cerca de R$ 40 a R$ 80/ano para `.com.br` ou `.com` | Igual |

- **Conclusão:** o plano grátis serve para o protótipo, mas **o US$ 5 entra cedo**, já na fase de beta com dados reais.
- **Motivo:** ler um relatório de 1.500 pedidos ou rodar as regras de achado passa com folga dos 10 ms de CPU do plano grátis.
- **Volume previsto até 300 lojas:**
  - menos de 1 milhão de requisições/mês;
  - poucas dezenas de milhares de mensagens na fila;
  - tudo dentro do incluído nos US$ 5.
- **Custo previsto da Cloudflare:** ~US$ 5/mês (~R$ 30) mais o domínio.

## Alternativas consideradas

| Opção | Por que não agora |
|---|---|
| Neon (Postgres serverless) com auth própria | É mais barato no começo, mas exige montar login, armazenamento e RLS por fora, o que dá mais trabalho e mais risco |
| Firebase (Firestore) | Banco de documentos ruim para somas e conciliação financeira, e o custo por leitura cresce de forma imprevisível |
| Vercel | O plano grátis (Hobby) não permite uso comercial, e o Pro custa US$ 20 por pessoa |
| VPS própria (Hetzner ou DigitalOcean) com Postgres | É barata, mas backup, segurança e atualização ficam por nossa conta. Não compensa com um time pequeno |
| Next.js | O app é um PWA sem necessidade de SEO por tela, e o Vite é mais simples de hospedar como site estático |

## Adendo de 11/12/2026: acesso ao banco pelo Worker (BFF)

Esta decisão foi tomada ao adaptar as skills de segurança, back-end e banco ao projeto.

- **O front-end não usa `supabase-js` nem guarda tokens no navegador.** Esse modo grava a sessão no `localStorage`, o que a skill de segurança proíbe.
- **Login:** o Worker faz o login com o Supabase Auth (Google e link mágico, com PKCE) e mantém a sessão em cookies `__Host-` `HttpOnly; Secure; SameSite=Strict`.
- **Mesmo domínio:** a API fica em `app.<dominio>/api/*`, no mesmo domínio do app, o que elimina o CORS.
- **Acesso ao banco:** o Worker usa o **Hyperdrive** com o papel `audry_app` (DML, sem `BYPASSRLS`) e define o usuário da requisição em cada transação, para a RLS valer.
  - A `service_role` não é usada pela aplicação.
  - A Data API do schema `public` fica desligada.
- **Custo:** o Hyperdrive está incluído no Workers Paid (US$ 5), então o custo não muda.

## Consequências

- **Dependemos de dois fornecedores, Supabase e Cloudflare.** Para não ficar preso:
  - o banco é Postgres padrão, com migrações em SQL versionadas em `supabase/`;
  - os Workers acessam o banco por uma interface própria (`packages/db`), conforme a regra de envolver bibliotecas de terceiros em uma camada nossa.
- **Segredos:**
  - os tokens do iFood ficam criptografados no banco, com chave guardada só nos segredos do Worker;
  - a `service_role` do Supabase nunca vai para o front-end.
- **Ambientes:** dois projetos Supabase (`audry-dev` e `audry-prod`) e dois ambientes de Worker.
