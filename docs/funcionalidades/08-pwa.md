# Bloco 08 · PWA: app no celular

## Objetivo
O dono usa a Audry como um aplicativo, sem passar por loja de apps.

## Regras de negócio
1. **Instalação:**
   - **Android:** mostrar o botão "Instalar a Audry".
   - **iPhone:** mostrar a tela com os passos (Compartilhar → Adicionar à Tela de Início).
2. **Funcionamento sem internet:**
   - sem internet, o app abre e mostra "Sem conexão. Seus números aparecem quando a internet voltar";
   - o simulador de preço funciona offline;
   - números da loja **não** ficam guardados no aparelho, porque a skill de segurança proíbe cache de respostas autenticadas.
3. **Atalhos do ícone:** "Ver achados" e "Simular preço".
4. **Share Target (Android):** o dono compartilha o relatório baixado para a Audry.
5. **Atualização:** quando existe uma versão nova, mostrar "Nova versão. Toque para atualizar", sem recarregar sozinho no meio de um fluxo.

## Execução por camada
- **Front-end:**
  - `vite-plugin-pwa`;
  - `manifest.webmanifest` com nome, ícones de 192 e 512 px e maskable, tema café (`#7A5135`), fundo `#FBF7F2`, `display: standalone`, `shortcuts` e `share_target`;
  - service worker com cache só do shell, dos assets, da fonte e do simulador (nunca de respostas de `/api/*`);
  - inscrição de push.
- **Back-end:** rota que recebe o `share_target` (POST multipart) e encaminha o arquivo para a importação do bloco 02.
- **Segurança:**
  - nenhum token no navegador: a sessão fica em cookies `HttpOnly` definidos pelo Worker;
  - o cache offline é limpo ao sair da conta.

## Critérios de aceite
- [ ] Nota "Installable" no Lighthouse e acessibilidade ≥ 90.
- [ ] A instalação funciona no Chrome Android e no Safari iOS 16.4+.
- [ ] Em modo avião, o app abre com a mensagem de sem conexão e o simulador funciona.
- [ ] Compartilhar um CSV no Android cria uma importação.

## Fora do escopo
Publicar na Play Store (TWA) e na App Store (Capacitor). Ficam para quando houver demanda.
