# Bloco 01 · Conta, loja e configuração

## Objetivo
O dono entra em segundos, sem senha, e deixa a loja pronta para a Audry conferir. Com os dados de configuração, a Audry consegue apontar cobranças que a API do iFood sozinha não revela.

## Regras de negócio
1. **Login sem senha**, com duas opções na mesma tela:
   - **Entrar com Google** (OAuth): é a opção principal e o botão de cima.
   - **Link mágico por e-mail**: para quem não usa Google.
2. **A mesma pessoa não pode ter duas contas.** Se o e-mail do Google for igual ao de uma conta criada por link mágico, as duas formas entram na mesma conta (vinculação automática por e-mail verificado).
3. Uma conta tem 1 loja no MVP. Várias lojas por conta ficam para o plano Pro (bloco 07).
4. Na criação, a loja recebe nome, cidade, tipo de cardápio (hamburgueria, açaí, marmitaria, pizzaria, lanchonete ou outro) e os canais que usa (iFood, WhatsApp e balcão).
5. **Plano do iFood:**
   - O dono informa o plano (Básico ou Entrega) e a comissão do contrato.
   - Se não souber, pode enviar um print da tela "Meu plano", que a equipe lê.
   - Enquanto o plano não for informado, a Audry estima a comissão pela taxa mais frequente nos pedidos e marca o valor como "estimado".
6. **Campanhas da loja:** o dono marca quais descontos foram ideia dele. Um desconto pago pela loja fora dessa lista vira achado (bloco 03).
7. A conta pode ser excluída pelo próprio dono, com todos os dados apagados em até 30 dias (LGPD).

## Dados e fontes
- **Google:** nome, e-mail e foto. Não pedimos nenhum escopo além de `openid`, `email` e `profile`.
- **Dono:** loja, plano e campanhas.
- **iFood:** a comissão aplicada em cada pedido, usada para estimar o plano.

## Telas (protótipo)
- `Conectar` (celular) e `Web 0. Conectar a loja`, com os passos 1 a 3: conectar, plano e promoções.
- **Ainda não está no protótipo:** a tela de entrada, com "Entrar com Google" em destaque e "Receber link por e-mail" logo abaixo.

## Execução por camada
- **Front-end:**
  - tela de entrada com os dois botões;
  - fluxo de cadastro em 3 passos com barra de progresso;
  - edição do plano e das campanhas em "Minha loja".
- **Back-end:**
  - o Worker faz o papel de BFF do Supabase Auth: inicia o OAuth/OTP com PKCE, recebe o callback em `/api/v1/auth/callback` e grava a sessão em cookies `HttpOnly` (o navegador nunca vê os tokens);
  - a rota de onboarding `POST /api/v1/onboarding` cria o perfil e a loja no primeiro login (sem trigger no banco, conforme a skill `database`);
  - rota `PATCH /stores/:id/settings`.
- **Banco de dados:**
  - tabelas `profiles`, `stores`, `store_members` (preparada para várias lojas), `store_ifood_plan` e `store_campaigns`;
  - RLS por `store_members`.
- **Segurança:**
  - provedor Google configurado no Supabase, com Client ID e Secret só no painel do Supabase e nunca no repositório;
  - URLs de redirecionamento restritas aos domínios do Audry (prod, dev e localhost);
  - links mágicos expiram em 1 hora;
  - limite de tentativas por e-mail.

## Critérios de aceite
- [ ] Entrar com Google leva da tela inicial ao passo 1 do cadastro em até 2 toques, no Android e no iPhone, inclusive com o app instalado como PWA.
- [ ] Entrar por link mágico funciona com e-mail que não é do Google.
- [ ] O mesmo e-mail entrando pelas duas formas cai na mesma conta e na mesma loja.
- [ ] Uma loja nunca vê dados de outra loja (teste de RLS automatizado).
- [ ] Sem plano informado, a tela mostra "Plano estimado: X%. Está certo?".
- [ ] A exclusão da conta remove os dados da loja e revoga o token do iFood.

## Fora do escopo
Login com Apple, login por WhatsApp (OTP), senha tradicional, vários usuários por loja (funcionário ou contador).

> **Atenção no PWA do iPhone:** o OAuth do Google abre o navegador do sistema. Testar o retorno ao app instalado: se ele cair no Safari e não no PWA, usar o fluxo com redirecionamento e sessão guardada antes de sair.
