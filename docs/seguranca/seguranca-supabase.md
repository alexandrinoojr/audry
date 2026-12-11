# Segurança do Supabase · checklist obrigatório

Este checklist é condição da aprovação da [ADR-001](../decisoes/ADR-001-banco-e-hospedagem.md). Ele será incorporado à skill `seguranca` quando ela for adaptada ao projeto.

**Por que o cuidado é maior aqui:** no uso padrão do Supabase, o front-end conversa direto com o banco pela API pública, usando a chave `anon`. **No Audry isso não acontece:** o front-end fala só com o Worker (BFF), e o Worker acessa o banco com o papel `audry_app`, sem `BYPASSRLS`. A RLS continua obrigatória como segunda barreira. Isso não é um problema em si: a proteção vem do RLS. Mas uma tabela sem RLS, ou com uma política mal escrita, fica **aberta para a internet inteira**. Esse é o erro mais comum e mais grave em projetos Supabase.

## 1. Chaves e segredos
- [ ] Nenhuma chave do Supabase vai para o front-end, nem a `anon`. O login passa pelo Worker.
- [ ] A Data API (PostgREST) do schema `public` fica desligada.
- [ ] A chave `service_role` **nunca** vai para o front, para o repositório nem para os logs. Ela fica só nos segredos do Worker (`wrangler secret`).
- [ ] O JWT secret e a senha do banco ficam só no painel e no cofre de senhas da equipe.
- [ ] O Client Secret do Google fica só no painel do Supabase, em Auth → Providers.
- [ ] Existe um processo de rotação de chaves documentado. Toda suspeita de vazamento obriga a rotacionar.

## 2. Row Level Security (multitenant)
- [ ] **RLS ativa em 100% das tabelas do schema `public`**, sem exceção. Tabela nova sem RLS bloqueia o CI.
- [ ] Toda política filtra por loja através de uma função `is_store_member(store_id)`. Essa função é `security definer`, tem `search_path` fixo e consulta `store_members` com `auth.uid()`.
- [ ] As políticas são separadas por operação (`select`, `insert`, `update` e `delete`). Nada de `for all using (true)`.
- [ ] O `update` usa `with check`, para impedir que alguém troque o `store_id` de uma linha para outra loja.
- [ ] Tabelas que só o back-end escreve não têm política de escrita para `authenticated`:
  - `findings`;
  - `order_ledger_entries`;
  - `billing_events`;
  - `ifood_connections`.
- [ ] **Teste automatizado de isolamento** no CI: o usuário da loja A tenta ler, alterar e apagar dados da loja B em todas as tabelas, e tudo deve falhar.

## 3. Banco e API
- [ ] Views expostas usam `security_invoker = true`, senão ignoram a RLS.
- [ ] Funções `security definer` têm `set search_path = ''` e são revisadas uma a uma.
- [ ] Schemas internos (`private`, `audit`) não ficam expostos na API do Supabase (Data API).
- [ ] Tokens do iFood e telefones ficam cifrados (`bytea`) pelo back-end, com a chave fora do banco.
- [ ] O **Security Advisor** e o **Performance Advisor** do painel ficam zerados antes de cada deploy.
- [ ] Índices em `store_id` em todas as tabelas, para a RLS não deixar as consultas lentas.

## 4. Auth
- [ ] Os provedores ativos são só Google e link mágico por e-mail. Login anônimo e cadastro com senha ficam desligados.
- [ ] As URLs de redirecionamento são uma lista fechada: domínio de produção, de dev e localhost.
- [ ] O link mágico expira em 1 hora, com limite de envios por e-mail e por IP.
- [ ] A confirmação de e-mail é obrigatória para vincular contas Google e link mágico.
- [ ] SMTP próprio (não o do Supabase) para os e-mails de login em produção.

## 5. Storage
- [ ] Os buckets `imports` e `evidence` são **privados**.
- [ ] O caminho dos arquivos começa por `store_id/`, com políticas de Storage que conferem a loja.
- [ ] O download é sempre por URL assinada de curta duração (5 a 15 minutos).
- [ ] Os limites de tamanho e de tipo de arquivo são validados no upload.

## 6. Operação e LGPD
- [ ] Projetos separados para dev e prod. Dados reais nunca vão para o dev.
- [ ] Supabase Pro em produção, com backup diário e, depois, PITR (restauração por ponto no tempo).
- [ ] O MFA está ativo em todas as contas do painel do Supabase, da Cloudflare e do GitHub.
- [ ] Os logs não registram dados pessoais nem tokens. O formato é JSON estruturado, conforme o CLAUDE.md.
- [ ] A exclusão de conta apaga os dados da loja e revoga o token do iFood (bloco 01).
- [ ] A política de privacidade e os termos estão publicados antes do primeiro cliente.

## Revisões
- **Em cada PR que mexe em `supabase/migrations/`:** revisão com a skill `seguranca` e teste de isolamento passando.
- **Uma vez por mês:** conferir o Security Advisor e os acessos ao painel.
