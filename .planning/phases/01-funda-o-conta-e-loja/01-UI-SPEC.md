---
phase: "1"
slug: "funda-o-conta-e-loja"
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-11"
---

# Fase 1 — Contrato de design da interface

> Contrato visual e de interação da Fase 1 (Fundação + Conta e loja). Gerado pelo `gsd-ui-researcher`, verificado pelo `gsd-ui-checker`. Documento em pt-BR; termos técnicos ficam em inglês. Todo texto de interface fica em pt-BR e, no app, em `apps/web/src/lib/messages.ts`.

**Superfícies cobertas:** (A) landing de vendas `apps/site` (Astro, estática); (B) login do app; (C) cadastro da loja em 3 passos; (D) tela Início vazia; (E) "Minha loja"; (F) sair da conta. Fora desta fase: envio do relatório, achados, lucro, instalação do PWA, central de ajuda completa, política e termos.

## Fontes e decisões herdadas

Nada abaixo reabre uma decisão travada. Onde o upstream não decidiu, o item vem marcado **[Recomendação]** (escolha do pesquisador, o dono pode trocar).

| Fonte | O que este contrato herda |
|-------|---------------------------|
| Pedido do dono (travado) | Paleta café (tokens exatos), Plus Jakarta Sans auto-hospedada, número de destaque 48px/700, verde = dinheiro, vermelho = perda, cor nunca é o único sinal, alvos de toque ≥ 44px, contraste AA |
| `docs/design/identidade-visual.md` | Tokens, regra fixa de cor, princípios de tela (uma pergunta e um botão principal; número antes do texto; linguagem do dono; estimativa com "estimado" e "Está certo?") |
| Skill `frontend` §0 e §2 | Tailwind só com tokens (sem valor arbitrário nem `style` inline), escala de espaço base 4, componentes base únicos, estados obrigatórios, `messages.ts`, `Intl` pt-BR/BRL, campos de 16px, `HelpLink` em toda tela |
| CONTEXT D-01..D-09 | Ordem e regras dos 3 passos, canais (≥ 1), "Faço depois", "Não ativei nenhuma promoção", "plano a confirmar", comissão de referência vinda da API, "Não sei meu plano" abre o artigo 2 |
| CONTEXT D-14..D-20 | Landing separada, botão "Entrar" no canto superior direito, animações HTML/CSS com dados fictícios, planos e garantia, Início vazio, mobile primeiro com menu lateral a partir do tablet |
| RESEARCH Padrão 12 / Open Question 7 | Campo "Digite o código" de 6 dígitos no login (contingência do link mágico no PWA do iPhone) |
| RESEARCH §Banco | Promoções com dias da semana explícitos, "Encerrar" antes de "Remover", plano com histórico |

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (sistema próprio em `apps/web/src/components/ui`, sem shadcn) |
| Preset | not applicable |
| Component library | none (elementos HTML nativos + componentes próprios; sem Radix nem base-ui) |
| Icon library | Conjunto próprio de SVG inline (`Icon`), com os traços copiados do Lucide (licença ISC, registrar em `THIRD-PARTY-LICENSES`). Sem dependência nova. Tamanhos 16, 20 e 24. Traço 2px, `currentColor`, `aria-hidden="true"` quando decorativo |
| Font | Plus Jakarta Sans Variable, auto-hospedada (`@fontsource-variable/plus-jakarta-sans`, subset `latin`, `font-display: swap`, preload do woff2 crítico, fallback `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`). Só os pesos 400 e 700 são usados |

**Por que `Tool: none`:** o projeto é greenfield (não existe `components.json`, `tailwind.config.*`, `apps/` nem `packages/`; verificado em 2026-12-11), a skill `frontend` exige um único componente por tipo base e Tailwind restrito aos tokens do tema café, e o shadcn traria tokens, raios e cores próprios para desfazer. **[Recomendação]** Não adotar shadcn nesta fase. Gate de registro: não se aplica.

**Inventário de componentes:** a seção "Component Inventory" do template foi omitida de propósito (`Tool: none`, nenhum pacote de design system instalado para enumerar). A lista da próxima seção é o **contrato do que será criado**, não uma enumeração de pacote.

### Componentes base a criar (contrato desta fase)

Um componente por arquivo, em `apps/web/src/components/ui/`, com props tipadas e fechadas. O site reaproveita os tokens (e, se o planner quiser, os SVG), nunca os componentes React.

| Componente | Variações e regras |
|------------|--------------------|
| `Button` | `variant`: `primary` (torrado, texto branco), `secondary` (borda torrado 2px, texto torrado-link, fundo transparente), `ghost` (sem borda, texto torrado-link, sublinhado no hover), `danger` (cereja, texto branco, só confirmação de remoção). `size`: `lg` 48px (padrão) e `md` 44px (cabeçalho e uso inline). `isLoading` troca o rótulo ("Salvando…") e bloqueia duplo toque. Com `href` renderiza `<a>` (navegação), nunca `<div>` |
| `Field`, `Input` | Rótulo sempre visível acima (14px/700), dica e erro abaixo (14px), `id` ↔ `label`, `aria-describedby`, `aria-invalid`. Altura 48px, raio 12px, borda 1px `texto-suave`, fundo `surface`, texto 16px |
| `RadioCardGroup`, `CheckboxCardGroup` | `<input type="radio\|checkbox">` nativo dentro de `<label>`, no `<fieldset><legend>`. Cartão mínimo 56px de altura, borda 1px `crema`, indicador de 24px com borda 2px `texto-suave`. Selecionado: borda 2px `torrado`, fundo `cafe-com-leite`, indicador preenchido com ícone de check |
| `SegmentedControl` | 2 opções ("R$" / "%"), `role="radiogroup"`, cada opção 44px de altura |
| `WeekdayChips` | 7 botões `aria-pressed` (Dom a Sáb), 48×48px, `flex-wrap` com gap 8px. Selecionado: fundo `torrado`, texto branco, borda 2px. Não selecionado: fundo `surface`, borda 1px `texto-suave`. Linha de resumo em texto abaixo ("Vale em: seg, ter, qua") como sinal sem cor |
| `Badge` | Altura 28px, raio total, 14px/700, ícone 16px + rótulo. Tons: `neutral` (fundo `cafe-com-leite`, texto `espresso`, borda `crema`), `warning` (fundo `#F3E0BD`, texto `#6A4210`, ícone de alerta), `money` (fundo `#E3EEDF`, texto `#2C5A37`, ícone de check), `loss` (fundo `#F6E1DC`, texto `#8E1D17`, ícone de seta para baixo). Não interativo |
| `Alert` | Tons: `info`, `success`, `warning`, `error`. Sempre ícone + texto. `role="status"` (info/success) ou `role="alert"` (error). Ver regra de cor do `success` na seção Color |
| `Card` | Fundo `surface`, borda 1px `crema`, raio 16px, padding 24px (16px abaixo de `md`), sem sombra, sem margem externa |
| `Modal` | `placement`: `center` (confirmação) ou `bottom` (folha da conta no celular). Título obrigatório, foco preso, fecha com `Esc`, devolve o foco ao acionador, rola o conteúdo se não couber. Fundo escurecido com `espresso` a 60% |
| `ProgressSteps` | 3 segmentos de 8px de altura (preenchido `torrado`, vazio `crema`) + texto "Passo X de 3 · Nome". `<ol>` com `aria-current="step"` |
| `AppShell` (`TopBar`, `TabBar`, `SideMenu`) | Ver "Layout e responsividade" |
| `HelpLink` | Botão-ícone "?" 44×44px, `aria-label="Ajuda: {assunto} (abre em nova aba)"`, `target="_blank" rel="noopener noreferrer"` |
| `Icon`, `Skeleton`, `Spinner`, `Logo` | `Skeleton` fundo `crema`, pulso só sob `prefers-reduced-motion: no-preference`. `Spinner` 20px; com movimento reduzido vira o texto "Carregando…". `Logo` = mascote (rosto redondo com um olho em forma de lupa) + palavra "Audry" 700 |

---

## Spacing Scale

Valores declarados (todos múltiplos de 4; token = `--space-*`). **Esta é a escala oficial do projeto**, definida na skill `frontend` §2.4 (`.claude/skills/frontend/SKILL.md`, linha 145: "Escala única de espaçamento, base 4px: `0, 4, 8, 12, 16, 24, 32, 48, 64, 96`"). A skill é do projeto e prevalece sobre o conjunto padrão do checker; `12` e `96` fazem parte da escala, não são extensões.

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Espaço entre ícone e texto, padding vertical de selo |
| sm | 8px | Gap entre chips, entre rótulo e campo, dentro de cartões compactos |
| sm+ | 12px | Padding horizontal interno de chips e selos |
| md | 16px | Espaço padrão entre campos, padding de cartão no celular, gutter mobile |
| lg | 24px | Padding de cartão a partir de `md`, gap entre seções de formulário, gutter tablet |
| xl | 32px | Gap entre blocos de uma tela, gutter desktop |
| 2xl | 48px | Intervalo entre seções da landing no celular, altura de controle `lg` |
| 3xl | 64px | Altura do cabeçalho e da barra de abas, intervalo entre seções da landing no tablet |
| 4xl | 96px | Espaço vertical entre seções da landing a partir de `lg` |

A escala é fechada: nenhum outro valor de espaçamento é permitido (o `0` da skill vale como "sem espaço").

Exceções declaradas: alturas de controle de toque **44px** (`md`, botão-ícone, `HelpLink`) e **48px** (`lg`, padrão de campo e botão) pela regra de alvo mínimo; bordas de 1px e 2px (selecionado, foco); anel de foco de 2px com `offset` de 2px; largura do menu lateral `16rem`; larguras máximas de conteúdo (`max-w-md` login, `max-w-xl` cadastro, `max-w-3xl` páginas do app, `max-w-5xl` landing) vindas do tema Tailwind, nunca valor arbitrário. `padding-bottom: env(safe-area-inset-bottom)` sai de uma utilidade do tema (`pb-safe`), não de valor arbitrário.

---

## Typography

Quatro tamanhos e dois pesos para toda a fase (app e site). Subconjunto da escala da skill (`12…48`, pesos 400/500/600/700): a skill permite mais, este contrato usa menos.

| Role | Size | Weight | Line Height | Uso |
|------|------|--------|-------------|-----|
| Body | 16px | 400 | 1.5 | Texto corrido, campos, botões (700), descrição de cartões, FAQ |
| Label | 14px | 700 (rótulos, selos, abas, "Passo X de 3") ou 400 (dicas, erros, rodapé) | 1.5 | Rótulos de campo, dicas, mensagens de erro, selos, legendas das animações |
| Heading | 30px | 700 | 1.2 | `h1` das telas do app e `h2` da landing; `h1` da landing abaixo de 768px; preço dos planos |
| Display | 48px | 700 | 1.2 | Número de destaque ("R$ 1.558"); `h1` da landing a partir de 768px. `letter-spacing: -0.02em` |

Regras:
- Os pesos 800 do protótipo viram 700. Subtítulo e título de cartão = Body 16px com peso 700 (não existe um quinto tamanho).
- Números de dinheiro e contadores usam `font-variant-numeric: tabular-nums`.
- Campos de formulário sempre 16px (evita o zoom do iOS).
- Heading level segue o documento (um `h1` por página, sem pular nível), nunca o tamanho.
- Linha de texto corrido limitada a ~`65ch` (`max-w-prose`).
- Moeda com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`; números de destaque sem centavos (`maximumFractionDigits: 0`) e com espaço não separável após "R$". Datas `dd/mm/aaaa` em `America/Sao_Paulo`.

---

## Color

Tokens exatos do tema café (fonte única `packages/brand-tokens` → `apps/web/src/styles/tokens.css`, usado também pelo site). Tailwind só expõe estes nomes.

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `leite` `#FBF7F2` | Fundo do app e da landing, fundo de telas de login e cadastro |
| Secondary (30%) | `surface` `#FFFFFF`, `cafe-com-leite` `#F3E9DD`, `espresso` `#2B1A12` | Cartões e campos (`surface`); caixas de dica, selo neutro, seções alternadas e faixa da garantia (`cafe-com-leite`); menu lateral e rodapé da landing (`espresso`) |
| Accent (10%) | `torrado` `#7A5135` (hover/pressionado `torrado-escuro` `#4E3020`; links `torrado-link` `#6A4329`) | Ver lista abaixo |
| Destructive | `cereja` `#B3261E` | Só o botão "Remover promoção" na confirmação e o texto de erro de formulário |
| Money | `folha` `#3F7D4E` (texto `#2C5A37`, fundo `#E3EEDF`) | Somente dinheiro: número "A Audry achou", "Recuperado", lucro positivo, "+R$" |
| Loss | `cereja` `#B3261E` (texto `#8E1D17`, fundo `#F6E1DC`) | Somente perda: valor negativo com "−" |
| Warning | `caramelo` `#C98A2E` (texto `#6A4210`, fundo `#F3E0BD`) | "Plano a confirmar", "Contestado" na animação |
| Suporte | `texto-suave` `#7A6656`, `crema` `#E2CFB6` | Texto secundário, dicas; bordas decorativas, trilho da barra de progresso, skeleton |

**Accent reservado para (lista fechada):**
1. Botão `primary` (um por tela ou seção).
2. Segmentos preenchidos da barra de progresso do cadastro.
3. Borda de 2px e indicador de uma opção selecionada (cartão de tipo de cardápio, canal, plano, tipo de promoção) e do dia da semana selecionado.
4. Mascote e palavra "Audry" no `Logo`; ícone do PWA.
5. Indicador da aba ativa no celular.
Nunca em: títulos, ícones comuns, parágrafos, bordas de cartão, fundos de seção. Links usam `torrado-link`.

**Decisões de cor sobre as regras fixas (Recomendação):**
- **Verde só é dinheiro.** Mensagens de sucesso ("Plano salvo.") usam o tom neutro: fundo `cafe-com-leite`, borda `crema`, ícone de check em `torrado-link` e texto `espresso`. Não usam verde.
- **Vermelho é perda; erro de formulário é a única exceção.** O tema só tem um vermelho. Erro de validação usa texto `#8E1D17`, borda de campo `cereja` de 2px e ícone de alerta, e nunca aparece ao lado de um valor em reais. O dono pode trocar por `espresso` + ícone se preferir manter o vermelho só para perda.
- Estado nunca só por cor: "Plano a confirmar", "Em breve", "Recuperado" levam rótulo e ícone; valores levam "+" ou "−".
- A tela é só em tema claro (`color-scheme: light`). Sem modo escuro nesta fase.

### Contraste (WCAG 2.1 AA) — razões calculadas em 2026-12-11

Fórmula de luminância relativa do WCAG; texto normal exige 4,5:1, texto ≥ 24px (ou ≥ 18,66px em negrito) e componentes/ícones exigem 3:1.

| Texto / elemento | Fundo | Razão | Veredito |
|------------------|-------|-------|----------|
| `espresso` `#2B1A12` | `leite` | 15,64:1 | Aprovado (corpo) |
| `espresso` | `surface` | 16,68:1 | Aprovado |
| `espresso` | `cafe-com-leite` | 13,91:1 | Aprovado |
| `texto-suave` `#7A6656` | `leite` | 5,10:1 | Aprovado (dicas, rodapé) |
| `texto-suave` | `surface` | 5,44:1 | Aprovado |
| `texto-suave` | `cafe-com-leite` | 4,53:1 | Aprovado por pouco; só em 14px/16px, nunca menor |
| `surface` (texto do botão) | `torrado` `#7A5135` | 6,87:1 | Aprovado (`primary`) |
| `surface` | `torrado-escuro` `#4E3020` | 11,88:1 | Aprovado (hover/pressionado) |
| `surface` | `cereja` `#B3261E` | 6,54:1 | Aprovado (`danger`) |
| `torrado-link` `#6A4329` | `leite` | 8,04:1 | Aprovado (links, `secondary`, `ghost`) |
| `torrado-link` | `surface` | 8,58:1 | Aprovado |
| `torrado-link` | `cafe-com-leite` | 7,15:1 | Aprovado |
| `torrado` | `leite` | 6,44:1 | Aprovado (logotipo, indicadores) |
| `torrado` | `cafe-com-leite` | 5,73:1 | Aprovado (borda do selecionado) |
| `torrado` (preenchimento da barra) | `crema` (trilho) | 4,53:1 | Aprovado (≥ 3:1 para não texto) |
| `#2C5A37` (texto dinheiro) | `#E3EEDF` | 6,69:1 | Aprovado |
| `#2C5A37` | `surface` / `leite` | 8,00:1 / 7,50:1 | Aprovado |
| `folha` `#3F7D4E` | `surface` | 4,94:1 | Aprovado (número grande 48px e ícones; também texto) |
| `folha` | `leite` | 4,63:1 | Aprovado (número grande, ≥ 3:1 exigido) |
| `#8E1D17` (texto perda/erro) | `#F6E1DC` | 7,15:1 | Aprovado |
| `#8E1D17` | `surface` / `leite` | 8,98:1 / 8,42:1 | Aprovado (mensagens de erro) |
| `cereja` `#B3261E` | `surface` | 6,54:1 | Aprovado (borda de campo com erro, ícone) |
| `#6A4210` (texto atenção) | `#F3E0BD` | 6,75:1 | Aprovado |
| `#6A4210` | `surface` / `leite` | 8,75:1 / 8,20:1 | Aprovado |
| `leite` | `espresso` (menu lateral, rodapé) | 15,64:1 | Aprovado |
| `crema` (texto do menu inativo) | `espresso` | 10,99:1 | Aprovado |
| `leite` | `torrado-escuro` (item ativo do menu) | 11,14:1 | Aprovado |
| `crema` (barra do item ativo) | `torrado-escuro` | 7,83:1 | Aprovado |
| `texto-suave` (borda de campo e de indicador) | `surface` / `leite` | 5,44:1 / 5,10:1 | Aprovado (≥ 3:1, WCAG 1.4.11) |
| Anel de foco `torrado-link` | `leite` / `surface` / `cafe-com-leite` | 8,04 / 8,58 / 7,15 | Aprovado |
| Anel de foco `crema` sobre `espresso` | `espresso` | 10,99:1 | Aprovado |

**Pares proibidos (reprovam o AA; o executor não pode usar):**

| Par | Razão | Use em vez disso |
|-----|-------|------------------|
| `caramelo` `#C98A2E` como texto ou ícone sobre `leite`/`surface` | 2,75:1 / 2,93:1 | Texto `#6A4210`; `caramelo` só como faixa decorativa de 4px junto de um rótulo |
| `surface` como texto sobre `caramelo` | 2,93:1 | `espresso` sobre `caramelo` (5,68:1) se um dia houver fundo `caramelo` cheio |
| `crema` `#E2CFB6` como borda de campo ou de indicador | 1,42:1 sobre `leite` | Borda `texto-suave`; `crema` só em bordas decorativas de cartão e trilhos |
| `torrado` como texto ou ícone sobre `espresso` | 2,43:1 | `crema` ou `leite` |
| `texto-suave` sobre `#F3E0BD` | 4,20:1 | `#6A4210` |
| `texto-suave` sobre `torrado-escuro` | 2,19:1 | `crema` |
| `folha` `#3F7D4E` como texto pequeno sobre `#E3EEDF` | 4,13:1 | `#2C5A37` |
| `folha` como texto pequeno sobre `cafe-com-leite` | 4,12:1 | `#2C5A37` |

---

## Layout e responsividade

- **Breakpoints (tokens):** `sm` 640, `md` 768, `lg` 1024, `xl` 1280. Mobile primeiro, `min-width` sempre. Sem rolagem horizontal de 320px a 1920px; teste obrigatório em 320px.
- **Raios:** `md` 12px (campo, botão), `lg` 16px (cartão), `xl` 24px (tela do celular desenhado na landing, folha da conta), `2xl` 32px (moldura do celular da landing), total (selo, chip). **Sombra:** só `shadow-overlay` (`0 8px 24px` com `espresso` a 12%) para folha, diálogo e moldura do celular; cartões são planos. **Camadas:** `base` 0, `sticky` 10, `overlay` 20, `modal` 30.
- **Movimento:** transições de 150ms (cor, borda) e 200ms (abrir/fechar). Tudo sob `prefers-reduced-motion: no-preference`; com movimento reduzido, estados mudam sem transição.
- **Foco:** `outline: 2px solid torrado-link; outline-offset: 2px` em todo elemento focável (`crema` sobre `espresso`). Nunca `outline: none` sem substituto.
- **`viewport-fit=cover`** no app e no site, com `pb-safe` na barra de abas e no rodapé fixo dos formulários.

### Casca do app autenticado (`AppShell`) — D-19

Mesmo componente, três modos:

| Largura | Navegação | Conteúdo |
|---------|-----------|----------|
| Abaixo de 768px (celular) | `TopBar` 64px (logo à esquerda; à direita `HelpLink` "?" e botão da conta 44px com `aria-label="Abrir menu da conta"`) + `TabBar` fixa embaixo (64px + `pb-safe`) com **Início** e **Minha loja** (cresce até 5 abas nas próximas fases) | Coluna única, gutter 16px, `max-w-3xl` |
| 768px a 1023px (tablet) | `SideMenu` fixo à esquerda, `16rem`, fundo `espresso` | Gutter 24px, `max-w-3xl`, `TopBar` some (o "?" vai para o cabeçalho da página) |
| 1024px ou mais | Igual ao tablet | Gutter 32px, conteúdo centralizado |

- **Aba/Item ativo (celular):** ícone + rótulo 14px/700 em `torrado-link`, barra de 4px `torrado` no topo da aba, `aria-current="page"`. Inativo: `texto-suave` (5,44:1). Cada aba tem pelo menos 64×64px de toque.
- **Item ativo (menu lateral):** fundo `torrado-escuro`, texto `leite`, barra de 4px `crema` à esquerda, `aria-current="page"`. Inativo: texto `crema`, ícone 20px. Hover: fundo `torrado-escuro`.
- **Rodapé do menu lateral:** nome da loja (14px/700, `leite`, uma linha com reticências e `title`), e-mail (14px/400, `crema`, reticências) e o item "Sair da conta" (ícone `log-out`), com o mesmo estilo dos itens de navegação.
- **Conta no celular:** o botão de 44px mostra a foto do Google (somente `https://lh3.googleusercontent.com`, `referrerpolicy="no-referrer"`, `alt=""`) ou a inicial do nome em círculo `torrado` com texto branco. Abre um `Modal` `bottom` "Sua conta" com nome, e-mail e o botão "Sair da conta" (`secondary`).
- **Cadastro (3 passos) e login:** sem `TabBar` nem `SideMenu`. Cabeçalho simples: `Logo` à esquerda; nos passos do cadastro, "Sair da conta" (`ghost`, `md`) à direita, para cumprir "sair em qualquer tela" (CONTA-05).
- **Rodapé de ação dos formulários (celular):** barra fixa embaixo (`surface`, borda superior `crema`, `pb-safe`, z `sticky`) com o botão `primary` em largura total. A partir de `md`, o rodapé deixa de ser fixo e fica no fim do formulário, alinhado à direita (`primary` por último). O conteúdo ganha `padding-bottom` para o rodapé fixo não cobrir campos nem o foco.

### Rotas e guardas (apenas UX; a autorização é do back-end)

`/entrar` · `/entrar/confirmar` · `/cadastro/1` · `/cadastro/2` · `/cadastro/3` · `/` (Início) · `/minha-loja` · página "Não achamos essa página" (404). Sem sessão → `/entrar`. Sessão sem cadastro concluído → `/cadastro/{próximo passo}` (retoma de onde parou, com os dados já salvos). Cadastro concluído em `/cadastro/*` → `/`.

---

## Contrato das telas

### A. Landing de vendas (`apps/site`, estática)

**Pergunta da página:** "Isso acha o dinheiro que o iFood me deve?" **Botão principal:** "Testar 15 dias grátis" (leva a `/entrar` do app). **Botão "Entrar":** `secondary` `md` (44px) no canto superior direito em **todas** as larguras.

Requisitos globais (SITE-01..04, D-15, D-16):
- Estrutura semântica: `header`, `main` com `section`s, `footer`; um `h1`; `lang="pt-BR"`; "pular para o conteúdo" como primeiro foco.
- `h1` em Display (48px) a partir de 768px e Heading (30px) abaixo. `h2` em Heading 30px. Seções alternam `leite` e `cafe-com-leite`; rodapé em `espresso`. Intervalo vertical entre seções: 48px (celular), 64px (tablet), 96px (`lg`+). Largura `max-w-5xl`.
- **CSP sem `unsafe-inline`:** zero `<style>`, zero atributo `style=""`, zero `on*=`. Larguras de barras e posições das animações vêm de classes do CSS, nunca de `style`. CSS e JS em arquivos próprios (`inlineStylesheets: 'never'`). O `csp-lint` do `dist` precisa passar.
- Textos, preços, perguntas e legendas ficam em `apps/site/src/content/site.ts` (D-16). O rascunho completo dos textos de venda passa pelo checkpoint do dono (D-17); este contrato fixa a estrutura, os títulos e os textos-âncora. Não prometer data de recurso que ainda não existe e não citar depoimento ou cliente real.
- Imagens (OG e ícones): WebP/AVIF ou SVG, com `width` e `height`. Fonte com preload. Metas: LCP ≤ 2,5s com o `h1` como elemento de LCP (nunca o número animado), CLS ≤ 0,1, Lighthouse ≥ 90 em desempenho e acessibilidade.
- SEO: `<title>` "Audry: descubra quanto o iFood ficou devendo à sua loja" (≤ 60 caracteres), descrição ≤ 155 caracteres, Open Graph (imagem 1200×630 com tokens café e o número "R$ 1.558" fictício), `canonical`, `sitemap.xml`, `robots.txt`.
- Aviso de marca no rodapé: "iFood é marca de seus respectivos donos. A Audry não tem ligação com o iFood." **[Recomendação]** Sem links de política e termos até a Fase 9 (links mortos reprovam a revisão).

#### Seções, em ordem

| # | Seção | Conteúdo-âncora (copy base; texto final aprovado pelo dono) | Elemento visual |
|---|-------|------------------------------------------------------------|-----------------|
| 1 | Cabeçalho | `Logo` à esquerda; a partir de `lg`, âncoras "Como funciona", "Planos", "Perguntas"; **"Entrar"** à direita | — |
| 2 | Hero | `h1`: "Descubra quanto o iFood ficou devendo à sua loja." Subtítulo: "A Audry confere cada repasse, acha o que foi cobrado a mais e mostra como pedir de volta. E ainda mostra quanto sobra de verdade em cada prato." Botão `primary` "Testar 15 dias grátis". Linha de apoio: "15 dias grátis, sem cartão. A Audry nunca pede a senha do seu Portal do iFood." | **Animação A1** (celular desenhado em CSS) |
| 3 | A dor | `h2`: "Vendeu bastante e o dinheiro não bate?" Três cartões em linguagem do dono: "O repasse veio menor do que deveria." / "Desconto que você nem ativou saiu do seu bolso." / "Você não sabe se o prato dá lucro." | Ícones 24px; sem foto |
| 4 | Como funciona | `h2`: "Como a Audry funciona". Três passos numerados: "Envie o relatório do iFood" / "A Audry confere cada pedido" / "Você vê o dinheiro e pede de volta" | Lista ordenada `<ol>`; cada passo com 1 frase |
| 5 | Achados | `h2`: "Cada cobrança a mais, explicada em uma frase." Mostra o número "A Audry achou R$ 1.558" e a lista de achados | **Animação A1 (versão em tela larga)** reaproveitada ou estática |
| 6 | Recuperação | `h2`: "Peça de volta em poucos toques." Mensagem pronta, planilha de provas, acompanhamento do crédito | **Animação A2** |
| 7 | Lucro | `h2`: "Quanto sobra de verdade em cada prato e em cada canal." | **Animação A3** |
| 8 | App no celular | `h2`: "No seu celular, sem loja de aplicativos." Texto curto sobre instalar pelo navegador | Moldura de celular **estática** com a tela Início |
| 9 | Planos | `h2`: "Escolha seu plano". Faixa em destaque acima dos cartões: "15 dias grátis, sem cartão". Três cartões (ver abaixo) | Cartões `Card`; o recomendado (Essencial) com borda 2px `torrado` e selo "Mais escolhido" **[Recomendação]** |
| 10 | Garantia | `h2`: "Garantia Audry". "Se a Audry não achar pelo menos o valor da sua mensalidade nos primeiros 30 dias pagos, você recebe o dinheiro de volta." | Faixa `cafe-com-leite`, ícone de escudo 24px, largura total, acima do FAQ |
| 11 | Perguntas frequentes | `h2`: "Perguntas frequentes". 6 a 8 itens em `<details><summary>` nativos (sem JS), `summary` com 48px de altura mínima. Primeira pergunta: "A Audry pede a senha do meu Portal do iFood?" Resposta: "Não. Nunca. Você só envia o relatório que já baixa no Portal." | — |
| 12 | Chamada final | `h2`: "Veja quanto o iFood pode estar devendo a você." Botão `primary` "Testar 15 dias grátis" | Fundo `cafe-com-leite` |
| 13 | Rodapé | `Logo` em `leite`, link "Entrar", aviso de marca, ano | Fundo `espresso`, texto `crema` |

**Cartões de planos (D-16, doc 07):**

| Plano | Preço (Heading 30/700 + "/mês" 14/400) | Linhas (ícone de check + texto) | Botão |
|-------|----------------------------------------|----------------------------------|-------|
| Grátis | R$ 0 | 1 loja; total achado no mês; lucro por canal resumido | `secondary` "Começar no plano Grátis" |
| Essencial | R$ 59/mês | Achados com provas; recuperação guiada; avisos no celular e no WhatsApp; lucro por canal | `primary` "Testar 15 dias grátis" |
| Pro | R$ 99/mês | Tudo do Essencial; lucro por prato; simulador de preço; histórico de 12 meses | `secondary` "Testar 15 dias grátis" |

Abaixo dos cartões, em Label: "Plano anual: 2 meses grátis (Essencial R$ 590/ano, Pro R$ 990/ano). Loja adicional: + R$ 39/mês." Em celular os cartões empilham (Essencial primeiro **[Recomendação]**); a partir de `lg`, três colunas iguais. Preços e linhas vêm de `site.ts`.

#### Animações em HTML/CSS (SITE-02, D-15)

Mockups desenhados em HTML/CSS (sem imagem raster de tela), com a moldura de celular (`2xl`, `shadow-overlay`) e a tela interna com os tokens do app. Dados fictícios da "Hamburgueria do Bairro". Cada mockup tem a legenda visível (Label, `texto-suave`) "Exemplo com dados fictícios", `aria-hidden="true"` no desenho e um texto equivalente só para leitor de tela (`sr-only`) descrevendo o resultado.

| Animação | Sequência (uma vez, sem repetição) | Estado final estático |
|----------|------------------------------------|-----------------------|
| **A1 — O valor achado sobe** (hero, e seção Achados) | Rótulo "A Audry achou" (Label); o número em Display `folha` sobe de R$ 0 a **R$ 1.558** em 1.200ms (ease-out); em seguida três linhas de achado entram, 200ms uma da outra: "Repasse veio menor — R$ 487", "Cobraram mais que o seu plano — R$ 612", "Desconto que você pagou sem saber — R$ 459" (soma = 1.558) | Número "R$ 1.558" e as três linhas visíveis |
| **A2 — O achado vira "recuperado"** (Recuperação) | Cartão do achado "Cobraram mais que o seu plano — R$ 612" com selo `warning` "Contestado" → após 1.200ms o selo troca para `money` "Recuperado" (ícone de check) e abaixo aparece "Você já recuperou R$ 612" em `folha` | Selo "Recuperado" e a linha do placar |
| **A3 — O saldo positivo aparece** (Lucro) | Três linhas por canal (iFood, WhatsApp, Balcão) com barras que crescem (800ms, escalonadas): "+ R$ 1.240", "+ R$ 2.050", "+ R$ 880" em `folha`; abaixo, "Lucro do mês + R$ 4.170". Uma linha extra de exemplo: "X-Bacon no iFood − R$ 1,20" em `#8E1D17` com selo `loss` "Prejuízo" | Barras completas e valores visíveis |

Contrato técnico das animações:
- **O estado final é o padrão.** O HTML já traz os números finais (serve a SEO, leitor de tela e quem desliga o JavaScript).
- Todo `@keyframes` e `animation` fica dentro de `@media (prefers-reduced-motion: no-preference)`. Com movimento reduzido, nada se mexe e o estado final aparece.
- **A contagem do número (A1)** é aprimoramento progressivo: um único arquivo `site.js` próprio (≤ 2 KB, `defer`, `script-src 'self'`) lê `data-value`, formata com `Intl.NumberFormat('pt-BR')` e usa `IntersectionObserver` para marcar `data-play` quando o bloco entra na tela. As demais animações (A2, A3, entrada das linhas) são só CSS, ligadas por `[data-play]`. No hero, o CSS toca ao carregar. Sem JS: estado final.
- Duração total de cada animação ≤ 3s; toca uma vez; nunca em laço (WCAG 2.2.2). Nada pisca mais de 3 vezes por segundo.
- Proibido biblioteca de animação, vídeo ou GIF.

### B. Login do app (`/entrar`)

**Pergunta:** "Como você quer entrar?" **Botão principal:** "Entrar com Google". Layout: coluna `max-w-md`, centralizada; a partir de `md`, dentro de um `Card`. `HelpLink` "?" (artigo 1) no canto.

Ordem dos elementos (CONTA-01, CONTA-02, Padrão 12):
1. `Logo` (mascote 48px) + `h1` "Entre na Audry" + subtítulo "Sem senha. Leva menos de um minuto."
2. **"Entrar com Google"**: `Button` `primary` `lg`, largura total, `<a href="/api/v1/auth/google/start">` com o "G" do Google (SVG local) dentro de um círculo branco de 24px à esquerda do rótulo. **[Recomendação]** Se a revisão de marca do Google pedir o botão oficial, usar o estilo neutro (fundo `surface`, borda `texto-suave`, texto `espresso`), no mesmo tamanho e lugar. O comportamento de navegação no PWA do iPhone é decidido pelo spike (Padrão 12); a interface não muda.
3. Divisor "ou" (Label, `texto-suave`).
4. Campo "Seu e-mail" (`type="email"`, `autocomplete="email"`, `inputmode="email"`, 16px) com a dica "Use o mesmo e-mail da sua conta Google, se tiver." e o botão `secondary` "Receber link por e-mail".
5. Rodapé (Label, `texto-suave`): "A Audry nunca pede a senha do seu Portal do iFood."

**Estados do e-mail:**
- **Enviando:** botão com `isLoading` ("Enviando…"), campo bloqueado.
- **Enviado (resposta sempre genérica):** o formulário dá lugar a um painel `info` com `h2` "Olhe seu e-mail" (recebe o foco), texto "Se o endereço estiver certo, o link chega em instantes. Ele vale por 1 hora e só funciona uma vez.", e abaixo o **campo do código**.
- **Código de 6 dígitos (fallback):** rótulo "Código de 6 dígitos", `inputmode="numeric"`, `autocomplete="one-time-code"`, `maxlength=6`, 16px, `tabular-nums`, dica "Está no mesmo e-mail, abaixo do botão.", botão `primary` "Entrar com o código" (neste painel o botão do código passa a ser o `primary`; o do Google fica `secondary`). Fica **aberto por padrão** quando o app roda instalado (`display-mode: standalone`) e recolhido atrás de um botão `ghost` "Digite o código do e-mail" nos demais casos.
- Ações do painel: `ghost` "Usar outro e-mail"; `ghost` "Reenviar link" desativado por 60s, com a contagem em texto ("Reenviar em 45s").
- **Retorno do link:** `/entrar/confirmar?token_hash=…` mostra `h1` "Quase lá", "Toque no botão para entrar na Audry." e o botão `primary` "Entrar na Audry". **Só o toque no botão consome o token** (leitores de e-mail não gastam o link).
- **Erros (`Alert` `error`, `role="alert"`, acima do formulário, com mensagem mapeada do código da API):** ver Copywriting. Erros de `?erro=` na URL são lidos uma vez e removidos da barra de endereço.
- **Depois de sair da conta:** `Alert` `info` "Você saiu da conta."

### C. Cadastro da loja em 3 passos (`/cadastro/1..3`)

Cabeçalho do passo: `ProgressSteps` ("Passo 2 de 3 · Plano do iFood"), `h1` (recebe o foco ao trocar de passo, e o `<title>` muda), texto de apoio de uma frase, formulário, rodapé de ação. Cada passo tem **uma pergunta e um botão `primary`**. Passos 2 e 3 têm "Voltar ao passo anterior" (`ghost`, com os dados preservados).

**Passo 1 — Sua loja** (`HelpLink` → artigo 1)
- `h1` "Conte sobre a sua loja". Campos: "Nome da loja" (texto, obrigatório, máx. 60), "Cidade" (texto, obrigatório), "Tipo de cardápio" (`RadioCardGroup`, 6 opções: Hamburgueria, Açaí, Marmitaria, Pizzaria, Lanchonete, Outro; grade de 2 colunas no celular, 3 a partir de `sm`), "Onde você vende?" (`CheckboxCardGroup`: iFood, WhatsApp, Balcão; dica "Marque todos que usa. Pelo menos um.").
- Nenhum canal vem marcado nem travado (D-02). **`primary`: "Continuar para o plano".**
- A regra de pelo menos um canal é espelho de UX; a regra real é do Zod do back-end. Erros da API (422) vão para o campo certo.

**Passo 2 — Plano do iFood** (`HelpLink` → artigo 2)
- `h1` "Qual é o seu plano no iFood?". Apoio: "Com o plano e a comissão, a Audry vê se o iFood cobrou mais do que o combinado."
- `RadioCardGroup` com "Plano Básico" e "Plano Entrega" (descrição curta de uma linha em cada cartão, **a confirmar no artigo 2** antes de publicar).
- Ao escolher: aparece o campo **"Comissão do seu contrato"** (`inputmode="decimal"`, sufixo "%", vírgula decimal), **preenchido com o valor de referência vindo da API** (nunca fixo no front) e a dica "Valor de referência. Confira no seu contrato." A conversão 12 ↔ 0,12 é só formatação de exibição.
- **`primary`: "Continuar para as promoções".** `ghost`: "Faço depois" (segue para o passo 3 com a loja em "plano a confirmar"). `ghost` com ícone de link externo: **"Não sei meu plano"**: abre o artigo 2 em nova aba, marca "plano a confirmar", limpa a escolha e mostra, no mesmo passo, um `Alert` `info`: "Tudo bem. Marcamos como plano a confirmar. Quando achar, volte aqui ou em Minha loja." O "Continuar para as promoções" fica ativo nesse estado.
- Sem plano escolhido e sem tocar nas saídas, "Continuar para as promoções" mostra o erro de campo (não fica desativado em silêncio).

**Passo 3 — Promoções** (`HelpLink` → artigo 3)
- `h1` "Você ativou alguma promoção?". Apoio: "Marque só as que foram ideia sua. Desconto que você não pediu pode ser cobrança a mais, e a Audry avisa."
- Lista de promoções já salvas (cartões) e, abaixo, o botão. **O botão `primary` muda conforme o estado, e há sempre um só:**
  - Nenhuma promoção: `primary` "Adicionar promoção"; `secondary` "Não ativei nenhuma promoção"; `ghost` "Faço depois". Os dois últimos concluem o cadastro e levam ao Início.
  - Uma ou mais: `primary` "Concluir cadastro"; `secondary` "Adicionar outra promoção".
- **Formulário de promoção** (abre na própria página, no lugar do rodapé; "Salvar promoção" é o `primary` do momento e "Descartar promoção" é `ghost`; descartar fecha o formulário sem salvar):
  1. "Que tipo de promoção?" (`RadioCardGroup`): Cupom, Desconto em item, Entrega grátis, % no cardápio.
  2. "Valor do desconto": **Cupom** e **Desconto em item** mostram o `SegmentedControl` "R$ | %" (padrões: R$ no cupom, % no item); **% no cardápio** só aceita %; **Entrega grátis** não mostra valor.
  3. "Começa em (opcional)" e "Termina em (opcional)": `type="date"`, 16px.
  4. "Em quais dias vale?": `WeekdayChips`, todos os 7 marcados por padrão, mais o botão `ghost` "Todos os dias". Resumo em texto abaixo.
- Cartão de promoção salva: título em Body 700 ("Cupom de R$ 10,00"), linha de detalhe em Label ("Todos os dias" / "Seg a sex · até 31/12/2026"), ações `ghost` "Editar promoção", "Encerrar promoção" (esconde se já encerrada) e "Remover promoção" (`danger` apenas na confirmação).

### D. Início vazio (`/`) — D-18

**Pergunta:** "O que falta para a Audry começar?" Sem botão `primary` nesta fase (nenhuma ação nova existe ainda); o próximo passo útil é "Editar minha loja" (`secondary`) e, se o plano estiver a confirmar, "Informar plano" (`primary` apenas nesse caso, no cartão da loja).

**Ponto focal:** o `h1` "Falta só trazer seus números" seguido do cartão "Enviar relatório do iFood" (primeiro cartão, ícone de upload de 24px e o maior peso visual da tela). O cartão "Sua loja" é secundário (sem ícone grande, texto 16px).

Ordem:
1. Eyebrow (Label 700, `texto-suave`): nome da loja. `h1` (Heading): **"Falta só trazer seus números"**. Apoio: "Assim que você enviar o relatório do iFood, a Audry confere seus repasses e mostra se tem dinheiro a recuperar."
2. **Cartão "Enviar relatório do iFood"**: ícone de upload, `Badge` `neutral` **"Em breve"**, texto "Aqui você vai mandar o relatório de conciliação do Portal." Não é um botão nem um link (sem controle morto); `aria-label` do bloco não é necessário, o texto já informa. Primeiro cartão da tela (D-01).
3. **Cartão "Sua loja"** (resumo): linhas rótulo/valor (Label 700 `texto-suave` / Body): Cidade, Cardápio, Onde vende (selos neutros por canal), Plano, Promoções. Botão `secondary` "Editar minha loja" (→ `/minha-loja`).
   - **Plano informado:** "Plano Entrega · comissão 23%".
   - **Plano a confirmar:** `Badge` `warning` "Plano a confirmar" + frase "Sem o plano, a Audry não consegue dizer se a comissão veio certa." + `Button` `primary` `md` "Informar plano" (→ `/minha-loja#plano`).
   - **Promoções:** "Nenhuma promoção cadastrada" / "1 promoção cadastrada" / "{n} promoções cadastradas".
- "Plano estimado: X%. Está certo?" **não aparece nesta fase** (é a Fase 3).
- Estados: carregando (esqueleto dos 2 cartões, sem salto), erro (`Alert` `error` + `Button` `secondary` "Tentar de novo"), `HelpLink` → artigo 1.

### E. Minha loja (`/minha-loja`)

**Ponto focal:** a seção "Plano do iFood" (primeiro cartão abaixo do resumo; quando o plano está a confirmar, o selo `warning` e o botão `primary` "Informar plano" são o foco da tela). A seção "Promoções" vem logo abaixo, no mesmo peso visual de cartão.

**Pergunta:** "O que mudou na sua loja?" Título `h1` "Minha loja". Resumo somente leitura no topo (nome, cidade, cardápio, canais). **[Recomendação]** Editar nome, cidade e canais fica fora da fase (nenhum requisito pede); se sobrar folga, reaproveitar o formulário do passo 1.

**Seção "Plano do iFood"** (`id="plano"`, `HelpLink` → artigo 2)
- Leitura: "Plano Entrega · comissão 23%" + Label "Vale desde 11/12/2026" + `ghost` "Editar plano". Se a loja está a confirmar: `Badge` `warning` "Plano a confirmar" + `primary` "Informar plano".
- Edição: o mesmo `PlanForm` do passo 2 (plano, comissão com valor de referência, "Não sei meu plano"). `primary` "Salvar plano", `ghost` "Descartar alteração" (fecha a edição sem salvar). **[Recomendação]** Em edição, um `ghost` "Mudou de plano? Informe desde quando" abre o campo de data "Vale desde" (padrão: hoje). Mudar o plano grava uma linha nova no histórico (D-09); nenhuma linha antiga é apagada nem exibida como apagável.
- Sucesso: `Alert` `success` "Plano salvo." (permanece até a próxima edição).

**Seção "Promoções"** (`HelpLink` → artigo 3)
- Lista dos mesmos cartões do passo 3 + `secondary` "Adicionar promoção" (abre o `PromotionForm` na própria página, com `primary` "Salvar promoção").
- Vazio: `h2`-nível Body 700 "Nenhuma promoção cadastrada" + "Se você ativou cupom, desconto ou entrega grátis no iFood, cadastre aqui. Assim a Audry não confunde com cobrança a mais." + `secondary` "Adicionar promoção" + link para o artigo 3.
- **"Encerrar promoção"** (ação principal de saída): preenche o fim com a data de hoje, sem confirmação, com `Alert` "Promoção encerrada hoje." **"Remover promoção"** (secundária): abre o `Modal` de confirmação (ver Copywriting).

### F. Sair da conta (CONTA-05)

- Disponível em toda tela autenticada, inclusive o cadastro: menu lateral (tablet+), folha da conta (celular) e cabeçalho do cadastro.
- Toque em "Sair da conta": o botão entra em `isLoading` ("Saindo…"); na resposta o app limpa o cache do TanStack Query, vai para `/entrar` e mostra "Você saiu da conta." Sem confirmação (não é destrutivo).
- Falha de rede: permanece na tela, `Alert` `error` "Não deu para sair agora. Confira a internet e tente de novo." e a pessoa continua autenticada (a sessão só some quando o servidor confirma).
- Sessão que expira (401 depois da renovação automática falhar): vai a `/entrar` com "Sua sessão acabou. Entre de novo."

### G. Estados globais

- **Carregando:** `Skeleton` que preserva o layout (cartões, linhas); nunca tela em branco. Ação: `Button` com `isLoading`.
- **Sem conexão:** `Alert` `error` "Sem conexão. Confira a internet e tente de novo." com botão de repetir. (O modo offline do PWA é da Fase 6.)
- **404 e loja de outra pessoa:** mesma tela "Não achamos essa página" + `Button` `primary` "Voltar ao início". Nunca revelar que o ID existe (CONTA-12).
- **403:** "Você não tem acesso a essa loja." + "Voltar ao início".
- **Erro de renderização:** `ErrorBoundary` por rota com "Algo deu errado aqui. Tente de novo." e `Button` "Recarregar a página".

---

## Copywriting Contract

Tom: linguagem do dono, frases curtas, "você", verbo de toque ("Toque"), sem termo técnico ("repasse veio menor", não "divergência"). Todo texto vem de `messages.ts` (app) ou `site.ts` (site).

| Element | Copy |
|---------|------|
| Primary CTA (landing) | "Testar 15 dias grátis" |
| Primary CTA (login) | "Entrar com Google" |
| Primary CTA (cadastro, passos 1 e 2) | "Continuar para o plano" (passo 1) / "Continuar para as promoções" (passo 2) |
| Primary CTA (passo 3) | "Adicionar promoção" (sem promoção salva) / "Concluir cadastro" (com promoção salva) |
| Primary CTA (planos) | "Salvar plano" / "Salvar promoção" |
| Empty state heading (Início) | "Falta só trazer seus números" |
| Empty state body (Início) | "Assim que você enviar o relatório do iFood, a Audry confere seus repasses e mostra se tem dinheiro a recuperar." |
| Empty state (promoções) | "Nenhuma promoção cadastrada. Se você ativou cupom, desconto ou entrega grátis no iFood, cadastre aqui. Assim a Audry não confunde com cobrança a mais." |
| Error state (genérico) | "Não deu para carregar agora. Seus dados estão salvos. Tente de novo." + botão "Tentar de novo" |
| Error state (salvar) | "Não deu para salvar agora. O que você digitou continua aqui. Tente de novo." |
| Error state (sem rede) | "Sem conexão. Confira a internet e tente de novo." |
| Destructive confirmation | Remover promoção: título "Remover esta promoção?", corpo "Vamos apagar “{descrição da promoção}”. Se o iFood já descontou isso de pedidos antigos, a Audry pode achar que foi cobrança a mais. Se a promoção só terminou, use Encerrar.", botões "Remover promoção" (`danger`) e "Manter promoção" (`secondary`, recebe o foco) |

### Textos por tela (para `messages.ts`)

**Login**
- Título "Entre na Audry" · subtítulo "Sem senha. Leva menos de um minuto." · divisor "ou"
- Campo "Seu e-mail" · dica "Use o mesmo e-mail da sua conta Google, se tiver." · botão "Receber link por e-mail" · carregando "Enviando…"
- Enviado: "Olhe seu e-mail" / "Se o endereço estiver certo, o link chega em instantes. Ele vale por 1 hora e só funciona uma vez."
- Código: botão "Digite o código do e-mail" · rótulo "Código de 6 dígitos" · dica "Está no mesmo e-mail, abaixo do botão." · botão "Entrar com o código" · "Usar outro e-mail" · "Reenviar link" / "Reenviar em {n}s"
- Confirmação do link: "Quase lá" / "Toque no botão para entrar na Audry." / "Entrar na Audry"
- Rodapé: "A Audry nunca pede a senha do seu Portal do iFood."
- Erros: e-mail incompleto "Esse e-mail parece incompleto. Exemplo: nome@email.com." · código errado "Esse código não confere ou venceu. Confira o e-mail ou peça um novo link." · muitas tentativas "Muitas tentativas. Espere um pouco e peça um novo link." · limite de envios "Você já pediu vários links. Tente de novo mais tarde ou entre com o Google." · link vencido "Esse link venceu ou já foi usado. Peça um novo link." · Google cancelado "Você cancelou o login com Google. Pode tentar de novo." · falha geral "Não deu para entrar agora. Tente de novo em instantes."
- Avisos: "Você saiu da conta." · "Sua sessão acabou. Entre de novo."

**Cadastro**
- Barra: "Passo {n} de 3 · {Sua loja | Plano do iFood | Promoções}"
- Passo 1: título "Conte sobre a sua loja" · "Nome da loja" · "Cidade" · "Tipo de cardápio" (Hamburgueria, Açaí, Marmitaria, Pizzaria, Lanchonete, Outro) · "Onde você vende?" · dica "Marque todos que usa. Pelo menos um." (iFood, WhatsApp, Balcão)
- Erros do passo 1: "Escreva o nome da loja." · "Escreva a cidade." · "Escolha o tipo de cardápio." · "Marque pelo menos um lugar onde você vende."
- Passo 2: título "Qual é o seu plano no iFood?" · "Plano Básico" · "Plano Entrega" · "Comissão do seu contrato" · dica "Valor de referência. Confira no seu contrato." · "Faço depois" · "Não sei meu plano" · aviso "Tudo bem. Marcamos como plano a confirmar. Quando achar, volte aqui ou em Minha loja." · erros "Escolha um plano, ou toque em “Faço depois”." e "Digite um número de 0 a 100. Exemplo: 12,5."
- Passo 3: título "Você ativou alguma promoção?" · apoio "Marque só as que foram ideia sua. Desconto que você não pediu pode ser cobrança a mais, e a Audry avisa." · "Não ativei nenhuma promoção" · "Faço depois" · "Concluir cadastro" · "Adicionar outra promoção"
- Formulário de promoção: "Que tipo de promoção?" (Cupom, Desconto em item, Entrega grátis, % no cardápio) · "Valor do desconto" · "Começa em (opcional)" · "Termina em (opcional)" · "Em quais dias vale?" (Dom, Seg, Ter, Qua, Qui, Sex, Sáb) · "Todos os dias" · "Salvar promoção" · "Descartar promoção" · erros "Escolha o tipo de promoção." · "Digite o valor do desconto." · "A data final não pode ser antes da inicial." · "Marque pelo menos um dia."
- Resumo da promoção: "Cupom de R$ 10,00 · todos os dias" · "Entrega grátis · seg a sex · até 31/12/2026" · "10% no cardápio · sáb e dom"

**Início e Minha loja**
- "Falta só trazer seus números" · "Enviar relatório do iFood" · selo "Em breve" · "Aqui você vai mandar o relatório de conciliação do Portal." · "Sua loja" · "Editar minha loja" · "Plano a confirmar" · "Sem o plano, a Audry não consegue dizer se a comissão veio certa." · "Informar plano"
- "Minha loja" · "Plano do iFood" · "Vale desde {data}" · "Mudou de plano? Informe desde quando" · "Promoções" · "Editar plano" · "Editar promoção" · "Encerrar promoção" · "Remover promoção" · "Descartar alteração"
- Sucesso: "Plano salvo." · "Promoção salva." · "Promoção encerrada hoje." · "Promoção removida."

**Conta e globais**
- "Sua conta" · "Sair da conta" · "Saindo…" · "Não deu para sair agora. Confira a internet e tente de novo." · "Não achamos essa página." · "Voltar ao início" · "Você não tem acesso a essa loja." · "Algo deu errado aqui. Tente de novo." · "Recarregar a página"

---

## UI Considerations

Applicable state considerations resolved: 24 covered, 3 backstop, 2 unresolved

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| empty | form (login, cadastro, formulário de promoção) | ✅ covered | Campos vazios mostram rótulo e dica; envio vazio mostra o erro do campo da Copywriting e leva o foco ao primeiro campo inválido |
| loading | form (login, cadastro, Minha loja) | ✅ covered | Botão com `isLoading` ("Enviando…", "Salvando…"), bloqueado contra duplo toque; campos preservam o valor |
| error | form (login, cadastro, Minha loja) | ✅ covered | Erro de campo junto ao campo (`aria-describedby`); erro de servidor no `Alert` acima do formulário com o copy "Não deu para salvar agora…"; dados digitados são mantidos |
| partial | form (cadastro retomado) | ✅ covered | Quem sai no passo 2 volta ao passo 2 com os passos salvos já preenchidos (`onboarding_completed_at` nulo); "plano pulado" é o estado "Plano a confirmar", não um erro |
| empty | list-collection (promoções em Minha loja e passo 3) | ✅ covered | Copy "Nenhuma promoção cadastrada…" com botão "Adicionar promoção" e link do artigo 3 |
| loading | list-collection (promoções, resumo da loja) | ✅ covered | `Skeleton` com a altura dos cartões, sem salto de layout |
| error | list-collection (promoções, resumo da loja) | ✅ covered | `Alert` `error` com "Tentar de novo"; o texto não mostra detalhe técnico |
| populated | list-collection (promoções) | ✅ covered | Cartões empilhados com gap 16px, título 700, linha de detalhe e as ações Editar, Encerrar, Remover |
| zero-one-many | list-collection (promoções) | ✅ covered | Contador com plural correto ("Nenhuma promoção…", "1 promoção…", "{n} promoções…"); passo 3 troca o botão `primary` entre 0 e 1 ou mais |
| partial | list-collection (promoção sem datas) | ✅ covered | Início e fim vazios mostram "Sem data definida" no detalhe; sem dias marcados é erro de formulário (sempre 1 ou mais dias) |
| overflow | list-collection (muitas promoções) | ⚠ unresolved | Sem limite definido por requisito. O planner assume rolagem da página (sem paginação) e recomenda teto de 20 no Zod |
| long-text | nav (nome da loja no menu lateral e no cabeçalho) | ✅ covered | Reticências em uma linha com `title`; nos cartões, quebra de linha (`break-words`), nunca corta |
| long-text | static-content (nome da loja e cidade no resumo e na legenda) | 🧪 backstop | Teste visual com nome de 60 caracteres sem espaço em 320px, sem rolagem horizontal |
| long-text | interactive-control (rótulos de botão em 320px) | ✅ covered | Rótulos quebram em até 2 linhas e a altura cresce; nunca ficam cortados nem reduzem a fonte |
| overflow | nav (barra de abas com 5 itens nas próximas fases) | ⚠ unresolved | Hoje são 2 abas. O rótulo de 14px/700 cabe até 5 abas de 64px; a partir de 6 vira revisão de design |
| error | nav (conta e "Sair da conta") | ✅ covered | Falha de rede mantém a sessão e mostra o `Alert`; 401 leva a `/entrar` com aviso |
| loading | interactive-control (login com Google, código) | ✅ covered | Google é navegação (`<a>`); o código usa `isLoading`; reenviar link tem contagem de 60s visível em texto |
| error | interactive-control (código de 6 dígitos) | ✅ covered | Erro "Esse código não confere ou venceu…" e mensagem de limite "Muitas tentativas…" |
| empty | media (animações da landing) | ✅ covered | Sem JS ou com movimento reduzido: o HTML mostra o estado final e a legenda "Exemplo com dados fictícios" |
| loading | media (fonte e animação do hero) | ✅ covered | `font-display: swap` com fallback de métrica próxima; a moldura do celular tem `aspect-ratio` fixo (sem CLS) |
| error | media (JS do site falha) | ✅ covered | O número final já está no HTML; só a contagem some |
| populated | media (animações A1, A2 e A3) | ✅ covered | Sequências e estados finais definidos na seção A |
| overflow | static-content (landing em 320px) | 🧪 backstop | Teste de Lighthouse e de viewport 320px sem rolagem horizontal; preços e FAQ quebram linha |
| long-text | static-content (FAQ) | ✅ covered | `<details>` com `summary` que quebra em até 3 linhas e altura mínima de 48px |
| zero-one-many | list-collection (cartões de plano e FAQ) | ✅ covered | Conteúdo fixo de 3 planos; empilha no celular e vira 3 colunas em `lg` |
| error | nav (cabeçalho do site e botão "Entrar") | ✅ covered | "Entrar" é um `<a>` simples que funciona sem JS e em qualquer largura |
| overflow | interactive-control (`WeekdayChips` em 320px) | ✅ covered | `flex-wrap` com gap de 8px; os chips mantêm 48×48px |
| empty | form (comissão sem referência da API) | 🧪 backstop | Se a API não devolver a comissão de referência, o campo fica vazio com a dica "Confira no seu contrato." e o teste de componente cobre esse ramo |
| populated | list-collection (`Início` com plano informado) | ✅ covered | "Plano Entrega · comissão 23%" sem o selo de atenção |

---

## Acessibilidade e interação (WCAG 2.1 AA)

- Navegação completa por teclado; foco visível; ordem de foco = ordem visual. Troca de passo, painel "Olhe seu e-mail" e abertura de formulário movem o foco para o título ou primeiro campo (`tabindex="-1"` no título).
- Mensagens dinâmicas: `role="status"` (aviso, sucesso) e `role="alert"` (erro). A contagem regressiva do "Reenviar link" não é anunciada a cada segundo (anuncia só no início e quando libera).
- Campos: `label` associado, `autocomplete` correto (`email`, `one-time-code`, `organization`, `address-level2` para cidade), 16px, validação no `blur` e no envio, nunca a cada tecla.
- Alvos de toque ≥ 44×44px em tudo (botão-ícone, aba, chip, resumo do FAQ, `HelpLink`); espaço mínimo de 8px entre alvos vizinhos.
- Cartões de rádio e de checkbox usam o input nativo; o leitor de tela ouve "Tipo de cardápio, Hamburgueria, selecionado, 1 de 6".
- Toda estimativa leva "estimado" e "Está certo?" (princípio 4). Nesta fase não há estimativa; o valor de referência da comissão leva a dica "Confira no seu contrato".
- Imagens informativas com `alt`; decorativas com `alt=""`. Mascote do `Logo` é decorativo ao lado da palavra "Audry".
- `<title>` único por rota ("Passo 2 de 3 · Plano do iFood — Audry"); `lang="pt-BR"`; zoom de 200% sem perda de conteúdo.
- Verificação obrigatória pelo executor: navegador real em 320, 768 e 1280px; estados vazio e de erro; teclado; `prefers-reduced-motion` ligado e desligado.

---

## Ativos de marca a produzir nesta fase

| Ativo | Especificação |
|-------|---------------|
| Mascote (SVG) | Rosto redondo `torrado` com um olho em forma de lupa. **Falta o arquivo no repositório:** exportar do protótipo ou redesenhar. Versões: `torrado` sobre `leite` (claro) e `leite` sobre `espresso` (menu e rodapé) |
| Ícones do PWA (casca) | `manifest.webmanifest`: `name` "Audry", `theme_color` `#7A5135`, `background_color` `#FBF7F2`, `display: standalone`; ícones 192 e 512, versão maskable 512 (mascote em `leite` sobre `torrado`, dentro da zona segura de 80%), `apple-touch-icon` 180, `favicon.svg` |
| Imagem Open Graph | 1200×630, fundo `leite`, "R$ 1.558" em Display `folha` e a frase do `h1`, sem texto menor que 30px |
| "G" do Google | SVG local (CSP `img-src 'self' data:`); nada de CDN |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | nenhum (`Tool: none`) | not applicable |
| Terceiros | nenhum | not applicable (nenhum bloco de registro declarado; nada para `shadcn view`) |

Nenhum registro, bloco ou pacote de UI de terceiros entra neste contrato. Os traços dos ícones do Lucide são copiados como SVG (ISC) e não são dependência. Qualquer pacote de UI adicionado depois exige o checkpoint de legitimidade do RESEARCH.

---

## Decisões do pesquisador (para o planner e o dono)

1. **Sem shadcn** e sem biblioteca de ícones; conjunto próprio de SVG.
2. **Tipografia reduzida** a 4 tamanhos e 2 pesos (a skill permite mais). O botão usa 700.
3. **Sucesso é neutro, não verde** (verde = dinheiro). **Erro de formulário é a única exceção do vermelho** e o dono pode trocar.
4. **Botão `md` = 44px** nesta fase, apertando a skill §2.5 (que diz 40px) em nome do alvo de toque mínimo; vale a regra mais restritiva.
5. **Entrar com Google é o `primary` do login**; o botão do e-mail é `secondary`. Troca para o botão oficial do Google se a revisão de marca pedir.
6. **"Não ativei nenhuma promoção" e "Faço depois" têm o mesmo resultado nos dados** (cadastro concluído, sem promoção). Distinguir os dois exigiria uma coluna nova; não recomendado agora.
7. **Alvo dos `HelpLink`:** um mapa único `help-articles.ts` (artigo 1, 2, 3). Como a central de ajuda é da Fase 9 e os artigos "publicados" são critério desta fase, o planner decide onde ficam as páginas (sugestão: `apps/site/ajuda/<n>-<slug>`, gerada de `docs/manual/`, aberta em nova aba).
8. **Descrições dos planos Básico e Entrega** no passo 2 e as **linhas dos cartões de plano** da landing dependem de confirmação no artigo 2 e do checkpoint D-17.
9. **Pendente do dono:** arquivo do mascote; aprovação dos textos da landing (D-17); decisão sobre o vermelho nos erros.

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: FLAG (vermelho `cereja` nos erros de formulário — decisão pendente do dono, item 9)
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** approved 2026-12-11 (gsd-ui-checker, 2ª verificação; Dimensão 5 avaliada pela escala da skill `frontend` §2.4)
