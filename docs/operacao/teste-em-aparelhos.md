# Teste em aparelhos: login, conta única e saída (fase 1)

Roteiro repetível para provar no celular de verdade o que o computador não prova: o login no Android, no Safari do iPhone e no app instalado na tela de início do iPhone (CONTA-01), a conta única por Google e por e-mail (CONTA-03), a saída da conta (CONTA-05), o link do e-mail e o bloqueio de segredo no commit (FUND-03).

> **Regras do roteiro**
>
> - Use o **app de dev**: o endereço é o `APP_ORIGIN` do ambiente `dev` em `apps/api/wrangler.jsonc` (hoje, `https://audry-dev.appaudry.workers.dev`). Nunca teste com a loja de um cliente.
> - Crie a loja de teste com dados fictícios: **Hamburgueria do Bairro**, em **Campinas**.
> - As contas de teste são citadas só pelo papel: "conta Google de teste do dono" e "e-mail de teste do time". Não escreva endereço de e-mail neste arquivo, no chat nem em print. Nos exemplos, use só `voce@example.com`.
> - As conferências no banco são **só contagens** no SQL Editor do Supabase (seção "Contagens no SQL Editor"). Nenhuma consulta mostra e-mail, nome ou token.
> - Anote o resultado de cada seção como **OK**, **Falhou** ou **Pendente**, com o motivo. O resultado entra na verificação de fim de fase.

> **E-mail no dev hospedado (decisão do dono, 13/12/2026).** O projeto `audry-dev` ainda não tem SMTP próprio, então o e-mail de login sai no modelo padrão do Supabase, sem o código de 6 dígitos nem o link `/entrar/confirmar` que o app espera. Até o SMTP próprio entrar, os passos marcados com **(e-mail)** ficam como **Pendente SMTP** no dev. O login por e-mail segue provado no ambiente local (Mailpit), pelo smoke.

## CONTA-01-android — Google e e-mail no Chrome do Android

1. No Android, abra o **Chrome** numa aba anônima e entre no app de dev.
2. Na tela **Entre na Audry**, toque em **Entrar com Google**.
3. Escolha a conta Google de teste do dono e confirme.
4. Confira que você voltou para a Audry, no passo 1 do cadastro (**Sua loja**) ou na tela **Início**, se a loja já existir.
5. Conte os toques entre **Entrar com Google** e o passo 1: são no máximo 2 (escolher a conta e confirmar).
6. **(e-mail)** Toque em **Sair da conta**. Na tela **Entre na Audry**, escreva o e-mail de teste do time em **Seu e-mail** e toque em **Receber link por e-mail**. Toque em **Digite o código do e-mail**, escreva o código e toque em **Entrar com o código**.

### Resultado esperado

O Google devolve você para a Audry já com a sessão aberta, sem tela de erro, em até 2 toques. Com o SMTP próprio, o código do e-mail também entra.

### Se falhar

Anote a tela em que parou e o texto que apareceu. Se o Google voltar para **Entre na Audry** com "Não deu para entrar agora. Tente de novo em instantes.", anote o horário: o time procura o log `oauth_callback_failed` no `wrangler tail` desse horário.

## CONTA-01-iphone-safari — Google e e-mail no Safari do iPhone

1. No iPhone, abra o **Safari** numa aba privada e entre no app de dev.
2. Toque em **Entrar com Google**.
3. Escolha a conta Google de teste do dono e confirme.
4. Confira que você voltou para a Audry, no passo 1 do cadastro ou na tela **Início**.
5. Crie a loja de teste: **Hamburgueria do Bairro**, **Campinas**, **Hamburgueria**, **iFood**, e toque em **Continuar para o plano**. Toque em **Faço depois** nos passos 2 e 3.
6. **(e-mail)** Saia e entre de novo pelo código do e-mail, como no passo 6 da seção do Android.

### Resultado esperado

O login pelo Google volta para o Safari com a sessão aberta e a loja de teste aparece na **Início**. É a primeira vez que o banco hospedado recebe uma sessão real pelo Hyperdrive: se a loja foi criada, essa ligação está provada.

### Se falhar

Se o passo 5 mostrar "Algo deu errado aqui. Tente de novo.", anote o horário e avise o time (pode ser a ligação do Worker com o banco). Se o Google não voltar, anote como no Android.

## CONTA-01-iphone-app — app instalado na tela de início do iPhone

1. No Safari do iPhone, com o app de dev aberto, toque no botão **Compartilhar** (quadrado com seta para cima).
2. Toque em **Adicionar à Tela de Início** e depois em **Adicionar**.
3. Feche o Safari e abra a **Audry** pelo ícone novo na tela de início. Ela abre sem a barra de endereço do Safari.
4. Se já estiver dentro da conta, toque em **Sair da conta**.
5. **(e-mail)** Na tela **Entre na Audry**, escreva o e-mail de teste do time e toque em **Receber link por e-mail**. O campo **Código de 6 dígitos** já aparece aberto. Escreva o código do e-mail e toque em **Entrar com o código**.
6. Saia de novo e toque em **Entrar com Google**. Escolha a conta e confirme.
7. Anote para onde o Google voltou: (a) para o app instalado, já dentro da conta; (b) para o Safari, e o app instalado continua na tela **Entre na Audry**; ou (c) outra coisa.

### Resultado esperado

O código de 6 dígitos entra dentro do app instalado. O Google, de preferência, volta para o app instalado (resposta a). Se o Google voltar para o Safari (resposta b) e o código funcionar, o item passa como **"código OK, Google com desvio pendente"**, e o time abre o plano de correção do Google com `/gsd-plan-phase 1 --gaps` (decisão 7 do dono).

### Se falhar

Se o código também não entrar no app instalado, o item **falha**. Enquanto o dev não tiver SMTP próprio, o passo 5 fica **Pendente SMTP**: anote só a resposta do passo 7. Com a resposta (b), o desvio do Google já vira plano de correção, e o código é conferido quando o SMTP entrar.

## CONTA-03 — mesma conta por Google e por e-mail, nas duas ordens

Use dois e-mails diferentes, um para cada ordem. Cada um precisa ser uma conta Google e também receber e-mail (por exemplo, duas contas Gmail de teste do time). Antes de começar, rode as contagens 1 e 2 da seção "Contagens no SQL Editor" e anote os números.

1. **(e-mail)** **Ordem A, Google primeiro.** Com o primeiro e-mail, toque em **Entrar com Google**, crie a loja de teste e toque em **Sair da conta**.
2. **(e-mail)** Entre pelo código do e-mail com **o mesmo endereço** do passo 1.
3. Confira que a **Início** mostra a mesma loja, sem pedir o cadastro de novo.
4. **(e-mail)** **Ordem B, e-mail primeiro.** Com o segundo e-mail, entre pelo código do e-mail, crie a loja de teste e saia.
5. Toque em **Entrar com Google** com **o mesmo endereço** do passo 4 e confira a mesma loja.
6. Rode de novo as contagens 1 e 2.

### Resultado esperado

Nas duas ordens, a segunda forma de entrar cai na mesma loja. A contagem 1 subiu só 2 (uma conta por e-mail, não quatro), e a contagem 2 subiu 2: cada conta tem as duas formas de entrar no mesmo usuário (o mesmo `sub`).

### Se falhar

Se a segunda forma pedir o cadastro de novo, ou a contagem 1 subir mais que 2, o Supabase criou outra conta para o mesmo e-mail. Avise o time com o resultado das contagens (só os números). Enquanto o dev não tiver SMTP próprio, a seção fica **Pendente SMTP**.

## CONTA-05 — sair da conta encerra a sessão

1. Entre na Audry (Google) no Chrome do Android ou no Safari do iPhone.
2. Toque no botão da sua conta, no alto da tela, à direita, e depois em **Sair da conta**.
3. Confira a tela **Entre na Audry** com "Você saiu da conta."
4. Toque no botão **Voltar** do navegador (ou deslize para voltar) até 3 vezes.
5. Feche a aba (ou o app instalado) e abra o app de dev de novo.
6. Repita os passos 1 a 5 no app instalado do iPhone.

### Resultado esperado

Depois de sair, nem o **Voltar** nem reabrir mostram a **Início** ou a loja: o app sempre pede login de novo.

### Se falhar

Se alguma tela com dados da loja aparecer depois de sair, anote qual e como chegou nela. É falha de segurança: o time corrige antes de fechar a fase.

## link-por-email — o link do e-mail abre /entrar/confirmar e entra

1. **(e-mail)** No celular, na tela **Entre na Audry**, escreva o e-mail de teste do time e toque em **Receber link por e-mail**.
2. **(e-mail)** Abra o e-mail no mesmo celular e toque no link.
3. Confira a tela **Quase lá**, no endereço `/entrar/confirmar`.
4. Toque em **Entrar na Audry**.
5. Toque no mesmo link de novo.

### Resultado esperado

O primeiro toque entra na conta. O segundo mostra "Esse link venceu ou já foi usado. Peça um novo link." No iPhone, o link abre no Safari, não no app instalado: no app instalado, o caminho é o código de 6 dígitos.

### Se falhar

Se o link abrir uma página do Supabase em inglês, ou a tela **Quase lá** não aparecer, o modelo de e-mail do projeto não é o da Audry (`supabase/templates/`). Enquanto o dev não tiver SMTP próprio, a seção fica **Pendente SMTP**.

## FUND-03 — commit com segredo fictício é bloqueado

Este passo roda na máquina do dono, onde o hook global (`core.hooksPath`) encadeia o hook do repositório. O time pode rodar por você e mostrar o resultado.

1. Num repositório git de rascunho, fora da pasta da Audry, copie o hook `pre-commit` da Audry (`.git/hooks/pre-commit`) para o `.git/hooks/` do rascunho.
2. Crie um arquivo com uma credencial **fictícia**, gerada na hora (por exemplo, no formato de chave da AWS). Nunca use uma chave real.
3. Rode `git add` e `git commit` nesse arquivo.
4. Apague o repositório de rascunho.

### Resultado esperado

O `git commit` falha com o aviso do gitleaks (`leaks found`) e nenhum commit é criado.

### Se falhar

Se o commit passar, confira se o `gitleaks` está no `PATH` (`gitleaks version`) e se o hook da Audry está instalado (`node scripts/install-git-hooks.mjs`). Não use `--no-verify` para contornar.

## Contagens no SQL Editor

No painel do Supabase, abra o projeto `audry-dev` e depois **SQL Editor**. Cole uma consulta por vez e anote só os números.

1. Contas criadas:

   ```sql
   select count(*) as contas from auth.users;
   ```

2. Contas com Google e e-mail no mesmo usuário (CONTA-03):

   ```sql
   select count(*) as contas_com_duas_formas
   from (
     select user_id from auth.identities
     group by user_id
     having count(distinct provider) >= 2
   ) as contas;
   ```

3. Esquema do refresh no projeto hospedado (decisão do reuso de refresh, pendência da plan 01-06). Rode depois do primeiro login real com Google:

   ```sql
   select count(*) as sessoes, count(refresh_token_hmac_key) as esquema_novo from auth.sessions;
   ```

   ```sql
   select count(*) as refresh_tokens, count(*) filter (where revoked) as revogados from auth.refresh_tokens;
   ```

Como ler a contagem 3: se `esquema_novo` for maior que 0, o projeto usa o esquema novo de refresh e a migration proposta na 01-06 (`private.is_session_active` olhando `auth.refresh_tokens`) **não serve**. Se `esquema_novo` for 0 e `refresh_tokens` for maior que 0, o esquema é o antigo e a migration proposta pode ser aplicada. Se a primeira consulta der erro de coluna inexistente, o esquema também é o antigo.
