# Ambiente de dev: contas, segredos e onde cada um mora

Guia do dono para preparar o ambiente de desenvolvimento na internet (D-11) e na sua máquina. Você cria as contas e guarda os valores. O time de desenvolvimento só recebe os **nomes** e nunca vê um valor.

> **Regras que valem para todo o guia**
>
> - **Nenhum valor de segredo no repositório nem no chat.** Nem chave, nem senha, nem token, nem "só para testar". Os valores ficam no seu cofre de senhas e no lugar indicado na tabela de nomes.
> - **MFA ligado** (verificação em duas etapas) no GitHub, na Cloudflare, no Supabase e no Google Cloud, antes de criar qualquer coisa.
> - **Quem cria contas e projetos é você.** O executor (Claude) nunca cria conta, projeto, chave nem segredo, e nunca roda nada no projeto hospedado sem você pedir.
> - Se um valor vazar (colado num chat, num print ou num commit), troque-o na hora no painel de origem e avise o time.

## O que você vai ter no fim

- Um repositório privado no GitHub.
- Uma conta Cloudflare com o subdomínio `workers.dev`, onde vão morar dois Workers de dev: o do app com a API e o do site.
- Um projeto Supabase `audry-dev` em São Paulo (`sa-east-1`).
- Um cliente OAuth do Google ligado ao Supabase.
- Os segredos do Worker gravados com `wrangler secret put`.
- O Docker Desktop instalado para o banco local.

Ainda não há domínio próprio (D-12). Em dev, o app e a API respondem no mesmo endereço `*.workers.dev`.

## Passo a passo

### 1. Repositório no GitHub

1. Crie o repositório **privado** e ative o GitHub Actions.
2. Não é preciso licença do gitleaks: a CI usa o binário, não a action paga.
3. O remoto só é ligado e o push só é feito quando você pedir.

### 2. Cloudflare

1. Crie a conta e escolha o seu subdomínio `workers.dev`.
2. Anote o **Account ID** (não é segredo, mas não precisa ir para o repositório).
3. Recomendado antes do teste em aparelho: assinar o **Workers Paid** (US$ 5/mês). O plano grátis tem 10 ms de CPU por requisição e o login pode passar disso.

### 3. Projeto Supabase `audry-dev`

1. Crie o projeto `audry-dev` na região **São Paulo (`sa-east-1`)**.
2. Gere uma senha forte para o banco e guarde só no seu cofre.
3. Anote o `<ref>` do projeto (o pedaço do endereço `https://<ref>.supabase.co`).

### 4. Configurações do Auth no painel do Supabase

Confira cada item com a checklist [seguranca-supabase.md](../seguranca/seguranca-supabase.md).

1. **Data API desligada** (o app não usa a API REST automática do banco).
2. Migre o JWT para **chaves assimétricas** (o Worker confere o token por ES256).
3. **Validade do JWT: 900 segundos** (15 minutos).
4. **Rotação do refresh ligada**, com intervalo de reuso de 10 segundos.
5. Provedores: só **Google** e **e-mail**. Login anônimo desligado. Confirmação de e-mail ligada.
6. **Site URL** e **URLs de redirecionamento exatas**, sem curinga: o callback do Worker de dev (`https://<worker-do-app>.workers.dev/api/v1/auth/callback`).
7. Modelo do e-mail de login em português, com a marca Audry, o link e o código de 6 dígitos. O texto está em `supabase/templates/magic_link.html`; copie para o painel. **Atenção:** o Supabase hospedado só deixa editar os modelos depois de configurar um SMTP próprio. Sem ele, o e-mail sai no modelo padrão em inglês e o login por e-mail do app não funciona; no dev, teste com o Google.
8. Limites de taxa do Auth nos valores padrão ou mais baixos.

### 5. E-mail de login no dev (SMTP)

No dev, o e-mail de login sai pelo **SMTP embutido do Supabase** (D-20, decisão 3 do dono).

- Ele só entrega para os **membros do time** do projeto Supabase. Convide no painel quem vai testar.
- O limite é de **2 e-mails por hora** no projeto todo. Nos testes, prefira entrar com o Google e use o e-mail com calma.
- O SMTP próprio de produção (por exemplo, Resend ou SES) é decidido antes do lançamento.

### 6. Google Cloud (login com Google)

1. Crie um projeto no Google Cloud.
2. Configure a tela de consentimento só com os escopos `openid`, `email` e `profile`.
3. Crie um cliente OAuth do tipo **Aplicativo da Web**, com o URI de redirecionamento `https://<ref>.supabase.co/auth/v1/callback`.
4. Cole o **Client ID** e o **Client Secret** **somente** no painel do Supabase, em Auth → Providers → Google. Eles nunca vão para o Worker, para o repositório nem para o chat.
5. Enquanto o app estiver em modo de teste no Google, adicione os e-mails de quem vai testar como usuários de teste.

### 7. Senha do papel `audry_app`

O app acessa o banco com o papel `audry_app`, que não passa por cima da RLS. Depois que as migrations rodarem no `audry-dev`:

1. Abra o **SQL Editor** do Supabase.
2. Defina a senha do papel com `ALTER ROLE audry_app WITH PASSWORD` seguido da senha entre aspas simples. Gere a senha no seu cofre e cole direto no editor.
3. Guarde a senha só no cofre. Ela vai ser usada uma única vez, no Hyperdrive (passo 8).

O papel `audry_migrator`, só para migrations, fica para antes da produção (decisão 6 do dono).

### 8. Hyperdrive (conexão do Worker com o banco)

Na sua máquina, com o `wrangler` logado na sua conta:

1. Rode `wrangler hyperdrive create audry-dev --caching-disabled --connection-string="<conexão direta do Supabase com o usuário audry_app>"`.
2. O cache precisa ficar **desligado**: com RLS, cada usuário vê linhas diferentes para a mesma consulta.
3. Passe ao time só o **ID** do Hyperdrive. A senha do `audry_app` fica dentro do Hyperdrive e em nenhum outro lugar.
4. A conexão direta do Supabase (`db.<ref>.supabase.co`) é só IPv6. Se o Hyperdrive não conectar, use a do **Session pooler** (porta 5432, em Supabase → Connect), com o usuário `audry_app.<ref>`. É a que o `audry-dev` usa.
5. Para não deixar a senha no histórico do terminal, prefira criar o Hyperdrive pelo painel da Cloudflare (Workers & Pages → Hyperdrive), com o cache desligado. Confira depois com `wrangler hyperdrive get <ID>`.

### 9. Segredos do Worker

Para cada nome marcado como "segredo do Worker" na tabela abaixo, rode na pasta `apps/api`:

```
pnpm exec wrangler secret put <NOME> --env dev
```

O `wrangler` pede o valor no terminal. Cole ali, nunca na linha de comando. Gere cada chave de assinatura com pelo menos 32 caracteres aleatórios (por exemplo, `openssl rand -base64 48`). O ambiente `dev` do `wrangler.jsonc` é preparado pelo time na plan de deploy.

### 9.1 Publicar e conferir o dev

Com o `wrangler` logado e os passos acima feitos, na raiz do repositório:

1. `node scripts/deploy-dev.mjs --check`: confere que o `env.dev` não tem mais valor de exemplo (não publica nada).
2. `pnpm deploy:dev`: builda o app e o site e publica os dois Workers (`audry-dev` e `audry-site-dev`).
3. `pnpm smoke:remote --from-config`: confere CSP, HSTS, `no-store`, o redirecionamento do Google e o `noindex` do site.
4. Sempre que entrar uma migration nova em `supabase/migrations/` (por exemplo a `20261213120000`, que encerra a sessão quando o reuso do refresh é detectado), rode `pnpm exec supabase db push --remote --yes` na raiz para aplicá-la no `audry-dev`.

### 10. Máquina local

1. Instale e abra o **Docker Desktop** antes de `pnpm db:start`.
2. O banco local sobe com `pnpm db:start` (Supabase CLI), igual ao da CI.
3. Copie `apps/api/.dev.vars.example` para `apps/api/.dev.vars` e troque os valores fictícios. O `.dev.vars` está no `.gitignore` e nunca vai para o repositório.

## Nomes dos segredos e das variáveis

Só nomes. Nenhum valor aparece neste arquivo.

| Nome | Tipo | Onde mora | Para quê |
|---|---|---|---|
| `SUPABASE_PUBLISHABLE_KEY` | segredo do Worker | `wrangler secret` (dev e produção); `apps/api/.dev.vars` no local | Header `apikey` das chamadas do Worker ao Supabase Auth (não vai ao navegador) |
| `CSRF_SIGNING_KEY` | segredo do Worker | `wrangler secret`; `.dev.vars` | Assinatura do token CSRF |
| `COOKIE_SIGNING_KEY` | segredo do Worker | `wrangler secret`; `.dev.vars` | Assinatura do cookie do login com Google (`__Host-audry-flow`) |
| `RATE_LIMIT_PEPPER` | segredo do Worker | `wrangler secret`; `.dev.vars` | Esconde o e-mail nas chaves dos limites de envio |
| `SUPABASE_URL` | variável (não secreta) | `wrangler.jsonc`, em `vars` de cada ambiente | Endereço do Supabase Auth e das chaves públicas do JWT |
| `APP_ENV` | variável | `wrangler.jsonc` `vars` | `local`, `dev` ou `production` |
| `APP_ORIGIN` | variável | `wrangler.jsonc` `vars` | Endereço do app, usado no callback do login |
| `ALLOWED_ORIGINS` | variável | `wrangler.jsonc` `vars` | Lista de origens aceitas nas mutações (Origin e CSRF) |
| `HYPERDRIVE` | binding | `wrangler.jsonc` (só o ID); a senha do `audry_app` mora na configuração do Hyperdrive | Conexão com o Postgres |
| `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` | variável local | Shell ou `localConnectionString` do `wrangler.jsonc` local | Banco local do `supabase start` (senha fictícia do seed) |
| `AUTH_THROTTLE` | binding (Durable Object) | `wrangler.jsonc` | Limites de envio e de tentativa do login |
| Google Client ID e Client Secret | credencial | **Somente** o painel do Supabase (Auth → Providers → Google) | Login com Google |
| Senha do banco (`postgres`) | credencial | Seu cofre de senhas | Migrations e manutenção |
| Senha do `audry_app` | credencial | Seu cofre e o Hyperdrive | Acesso do Worker ao banco |
| `PUBLIC_SITE_ENV`, `PUBLIC_SITE_URL`, `PUBLIC_APP_URL` | variáveis de build | Ambiente do build do `apps/site` | Link "Entrar", sitemap e `noindex` fora da produção |
| `VITE_SITE_URL` | variável de build | Ambiente do build do `apps/web` | Link do "?" de cada tela para `/ajuda/SLUG` no site |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | opcionais | Secrets do GitHub Actions, **só se** houver deploy automático | Deploy do Worker pela CI |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` | opcionais | Secrets do GitHub Actions, **só se** houver deploy automático de migrations | Fora da CI de pull request |
| `GITLEAKS_LICENSE` | **não usar** | — | Só existiria para a action paga, que não usamos |

## Fica para antes da produção

- Domínio próprio: `app.<dominio>` para o app e a API, e o domínio raiz para o site.
- SMTP próprio para os e-mails de login.
- Papel `audry_migrator` para as migrations.
- Supabase Pro (backup diário e sem pausa por falta de uso), conforme a [ADR-001](../decisoes/ADR-001-banco-e-hospedagem.md).
- Confirmar com fonte oficial os valores de referência da comissão do iFood.

Atualizado em 13/12/2026
