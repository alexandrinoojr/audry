# API Coverage — Supabase Auth (GoTrue REST), com Google por meio do Supabase

> Full coverage by default. Opt-outs are explicit, reasoned decisions.
> A fase chama o GoTrue só pelo servidor (BFF), atrás da interface `AuthGateway` (plans 01-06 e 01-08). O Google nunca é chamado direto: o login passa pelo `/authorize` do Supabase. Postgres via Hyperdrive e o `wrangler` não são APIs de runtime desta fase.

| capability | decision | reason |
|---|---|---|
| otp-email-send (POST /otp) | INTEGRATE | |
| otp-verify-code (POST /verify type email) | INTEGRATE | |
| otp-verify-token-hash (POST /verify token_hash) | INTEGRATE | |
| oauth-authorize-google-pkce (GET /authorize) | INTEGRATE | |
| token-pkce-exchange (POST /token grant_type=pkce) | INTEGRATE | |
| token-refresh-rotation (POST /token grant_type=refresh_token) | INTEGRATE | |
| logout-local (POST /logout scope=local) | INTEGRATE | |
| jwks-verification (GET /.well-known/jwks.json) | INTEGRATE | |
| resend (POST /resend) | OPT-OUT | O reenvio usa de novo POST /otp pela rota própria com limite de envios; um segundo caminho só duplicaria o controle |
| get-user (GET /user) | OPT-OUT | As claims do JWT verificado por JWKS bastam; evita uma ida à rede por requisição |
| update-user (PUT /user) | OPT-OUT | Troca de e-mail e edição do perfil de login não estão na fase 1 |
| password-signup-and-login (POST /signup, grant_type=password) | OPT-OUT | Produto sem senha por decisão; login só por Google e por e-mail |
| password-recovery (POST /recover, /reauthenticate) | OPT-OUT | Não há senha para recuperar nem reautenticar |
| logout-global-and-others (scope=global/others) | OPT-OUT | Fase 1 só pede sair deste aparelho (CONTA-05); sair de todos fica para depois |
| anonymous-sign-in | OPT-OUT | Desligado por segurança (skill seguranca e config do Auth) |
| phone-otp-sms | OPT-OUT | Sem login por telefone no produto |
| other-oauth-providers | OPT-OUT | Só Google e e-mail, decisão de produto (CONTA-01) |
| manual-identity-linking (/user/identities) | OPT-OUT | CONTA-03 usa a vinculação automática por e-mail verificado do Supabase |
| mfa-factors (/factors) | OPT-OUT | Fora dos requisitos da fase 1; login sem senha; avaliar com o dono antes da produção |
| sso-saml (/sso) | OPT-OUT | Público é dono de pequeno delivery, sem SSO corporativo |
| invite-user (/invite) | OPT-OUT | Convite de equipe para a loja não está na fase 1 |
| admin-api (/admin/*) | OPT-OUT | Exige service_role, que fica fora da aplicação por regra de segurança |
| settings (GET /settings) | OPT-OUT | A configuração do Auth é fixa e versionada em supabase/config.toml; não é lida em runtime |
