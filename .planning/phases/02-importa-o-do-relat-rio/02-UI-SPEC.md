---
phase: "2"
slug: "importa-o-do-relat-rio"
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-13"
---

# Fase 2 — Contrato de design da interface

> Contrato visual e de interação da Fase 2 (Importação do relatório). Gerado pelo `gsd-ui-researcher`, verificado pelo `gsd-ui-checker`. Documento em pt-BR; termos técnicos ficam em inglês. Todo texto de interface fica em pt-BR e, no app, em `apps/web/src/lib/messages.ts`.

**Superfícies cobertas:** (A) Início com o cartão "Enviar relatório" (D-08); (B) tela "Enviar relatório" em `/relatorios` (D-07), com zona de envio, estados, resultado, recusas, "Como exportar no Portal" e lista "Relatórios enviados"; (C) Minha loja com "Envie um print da tela Meu plano" (D-10, CONTA-09); (D) abas e rotas novas. **Fora desta fase:** tela de equipe/admin (D-11, D-13), importação por e-mail (Fase 7), Share Target (Fase 6), achados (Fase 3), apagar ou desfazer importação (a trilha de auditoria não tem DELETE).

## Fontes e decisões herdadas

Este contrato **herda inteiro** o `01-UI-SPEC.md` (tokens, escala de espaço, tipografia, cor, componentes, tom de voz, regras de foco e movimento). Nada abaixo reabre uma decisão travada. Onde o upstream não decidiu, o item vem marcado **[Recomendação]** (escolha do pesquisador, o dono pode trocar). Nenhuma pergunta foi feita ao dono: tudo coube no sistema existente e no CONTEXT.

| Fonte | O que este contrato herda |
|-------|---------------------------|
| `01-UI-SPEC.md` | Design system próprio (`Tool: none`), Plus Jakarta Sans 400/700, 4 tamanhos (14/16/30/48), escala de espaço base 4, paleta café, regras "verde só dinheiro / vermelho só perda / cor nunca é o único sinal", alvos ≥ 44px, `AppShell`, `Card`, `Button`, `Badge`, `Alert`, `Skeleton`, `Spinner`, `HelpLink`, `Modal`, `LoadFailedAlert`, copy curta em "você" |
| CONTEXT D-07 | Tela dedicada "Enviar relatório": toque para escolher no celular, arrastar no desktop, "Como exportar no Portal" com imagens, barra de progresso, "Lendo seu relatório…", resultado, e abaixo a lista "Relatórios enviados" (mês, pedidos, data do envio, estado pronto/lendo/recusado com motivo) |
| CONTEXT D-08 | Botão na Início, em destaque enquanto não existe relatório |
| CONTEXT D-09, D-17 | Textos de recusa: formato desconhecido, mais de 20 MB, nem CSV nem XLSX, outra loja do iFood |
| CONTEXT D-06, D-15 | Resultado com contagens de novos / atualizados / já presentes |
| CONTEXT D-10, D-11, D-13 | Print do "Meu plano": confirmação "Recebemos seu print. Vamos ler e atualizar seu plano."; loja segue "Plano a confirmar"; sem tela de equipe |
| CONTEXT D-12 | Upload passa pelo Worker, mesma origem, XHR com progresso; CSP `connect-src 'self'` não muda |
| CONTEXT D-18, D-19 | "Importei N pedidos" (pedidos distintos com venda e sem cancelamento total); aviso de mês aberto "Este mês ainda não fechou no iFood: os números podem mudar." |
| RESEARCH (máquina de estados) | `awaiting_upload`/`uploaded`/`queued`/`reading` = "lendo"; `done` = "pronto"; `duplicate` = "Esse relatório já foi importado"; `rejected`/`failed` = "recusado" com motivo mapeado de `failure_code`; uma importação ativa por loja |
| Skill `frontend` | Sem `style` inline, textos em `messages.ts`, `Intl` pt-BR/BRL/`America/Sao_Paulo`, estados obrigatórios, validação de arquivo no cliente é só UX, nunca renderizar arquivo enviado |
| `_headers` (CSP lido em 2026-12-13) | `img-src 'self' data: https://lh3.googleusercontent.com`, `style-src 'self'`: imagens do passo a passo são arquivos próprios do app; **sem prévia de arquivo do usuário** (`blob:` não é permitido) e **sem `style=""`** na barra de progresso |

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (herdado da Fase 1; sistema próprio em `apps/web/src/components/ui`, sem shadcn) |
| Preset | not applicable |
| Component library | none (elementos HTML nativos + componentes próprios) |
| Icon library | `Icon` próprio (SVG inline, traços do Lucide, ISC). **Novo ícone nesta fase:** `file-text` (aba Relatórios e cartões de relatório), copiado do Lucide e registrado em `THIRD-PARTY-LICENSES`. `upload`, `check`, `clock`, `circle-check`, `circle-alert`, `triangle-alert`, `info` e `external-link` já existem. Sem dependência nova |
| Font | Plus Jakarta Sans Variable (herdada), pesos 400 e 700 |

**Gate do shadcn:** `components.json` não existe e a Fase 1 decidiu `Tool: none` (aprovado). Não se reabre. Gate de registro: não se aplica.

### Componentes desta fase

Esta tabela é o **contrato do que existe e do que será criado**, não uma enumeração de pacote (`Tool: none`; por isso não há a seção "Component Inventory" do template). Contagem de arquivos existentes: `ls apps/web/src/components/ui/*.tsx | wc -l` → 27 arquivos — `@audry/web@0.0.0` (sem pacote de design system) — 2026-12-13. A tabela abaixo **não é exaustiva**: lista só os componentes que esta fase usa ou cria. Reutilizar antes de criar (skill `frontend` §2.3); **nenhuma variação visual nova** de `Button`, `Badge`, `Alert` ou `Card`.

| Componente | Situação | Regras desta fase |
|------------|----------|-------------------|
| `Button`, `Card`, `Badge`, `Alert`, `Skeleton`, `Spinner`, `HelpLink`, `PageHeader`, `LoadFailedAlert`, `Icon` | existem | Usar como estão. Badge só com os 4 tons existentes (`neutral`, `warning`, `money`, `loss`) |
| `ProgressBar` (`components/ui/`) | **novo** | `<progress value max>` nativo (papel `progressbar` sem ARIA extra), sem `style` inline. Sem `value` = indeterminado. Trilho `crema`, preenchimento `torrado`, altura 8px, raio total; o visual vem de uma classe em `styles/app.css` com `var(--color-*)` (pseudo-elementos `::-webkit-progress-*` e `::-moz-progress-bar`), nunca valor arbitrário no Tailwind. `aria-label` obrigatório (prop `label`). Sem transição com movimento reduzido |
| `FilePickButton` (`components/ui/`) | **novo** | Envolve `<input type="file" hidden>` + `Button`. Props: `accept`, `label`, `variant`, `onPick(file)`, `isDisabled`. O clique do botão chama `input.click()`; é o **único controle de teclado** para escolher arquivo. Zera o `value` do input a cada escolha (permite reenviar o mesmo arquivo) |
| `ImportStatusBadge` (`features/imports/components`) | **novo** | Mapeia estado da API → `Badge` (ver "Estados e selos") |
| `ReportUploadZone` | **novo** | Região única da tela B que troca de estado (ver "Máquina de estados da zona"); só ela chama a mutação de envio, via container/hook |
| `UploadProgress` | **novo** | Nome do arquivo, tamanho, `ProgressBar`, percentual e "Cancelar envio" |
| `ImportResult` | **novo** | Resultado pronto e variante "já importado" |
| `ExportStepsGuide` | **novo** | "Como exportar no Portal" em `<details>` controlado, com 4 passos e imagens |
| `ImportList`, `ImportListItem` | **novo** | Lista "Relatórios enviados" (cartões em linha, sem `<table>`) |
| `UploadReportCard` (substitui `UploadSoonCard`) | **novo** | Cartão da Início com 4 variantes (ver seção A) |
| `PlanPrintBox` | **novo** | Caixa "Envie um print da tela Meu plano" dentro de `PlanSection` |

Tipos, nomes e estrutura de pastas seguem a skill `frontend` §2.1–2.2: `apps/web/src/features/imports/{components,containers,hooks,api}` e `features/store/components/PlanPrintBox.tsx`. O cliente HTTP do envio com progresso (XHR) fica em `apps/web/src/lib/upload-client.ts`, irmão do `api-client` (mesma base `/api/v1`, `credentials: 'same-origin'`, header CSRF, timeout de 5 min, tratamento central de 401 e 403). Nenhum `fetch`/XHR solto dentro de componente.

---

## Spacing Scale

Herdada sem mudança (escala oficial da skill `frontend` §2.4: 0, 4, 8, 12, 16, 24, 32, 48, 64, 96; tokens `--space-*`).

| Token | Value | Uso nesta fase |
|-------|-------|----------------|
| xs | 4px | Ícone ↔ rótulo nos selos e linhas de detalhe |
| sm | 8px | Gap entre linhas de detalhe (Label) dentro de um item da lista; entre percentual e barra |
| sm+ | 12px | Padding horizontal de selo; gap entre ícone e título do cartão |
| md | 16px | Padding de cartão no celular; padding interno da zona de envio no celular; gap entre itens da lista |
| lg | 24px | Padding de cartão a partir de `md`; padding interno da zona de envio a partir de `md`; gap interno do `Card` |
| xl | 32px | Gap entre os blocos da tela (zona, "Como exportar", lista) — mesmo gap vertical entre blocos de Início e Minha loja, vindo do `AppShell`; não criar outro |
| 2xl | 48px | Padding vertical da zona de arrastar no desktop (a partir de `md`); altura de controle `lg` |

Exceções declaradas: alvos de toque **44px** (`md`) e **48px** (`lg`); altura de **8px** da `ProgressBar` (mesma do `ProgressSteps`); bordas de 1px e 2px (zona de envio tracejada e em arraste: 2px); `summary` do `<details>` com 48px de altura mínima. As imagens do passo a passo têm `width` e `height` no HTML (razão fixa, evita salto de layout) e `max-width: 100%` por classe do tema; sem largura em px solta. Nenhum valor de espaço fora da escala.

---

## Typography

Os mesmos 4 tamanhos e 2 pesos da Fase 1. **Nenhum tamanho ou peso novo.**

| Role | Size | Weight | Line Height | Uso nesta fase |
|------|------|--------|-------------|----------------|
| Body | 16px | 400 / 700 | 1.5 | Texto corrido, passos de "Como exportar", mês na lista (700), título do cartão (700), botões (700) |
| Label | 14px | 700 (selos, rótulos) / 400 (detalhes, dicas) | 1.5 | Linhas de detalhe da lista, tamanho do arquivo, percentual, "Imagens com dados fictícios", dicas, contagens do resultado |
| Heading | 30px | 700 | 1.2 | `h1` "Enviar relatório"; `h2` do resultado "Importei 1.482 pedidos de novembro" |
| Display | 48px | 700 | 1.2 | **Não usado nesta fase.** O número de pedidos não é dinheiro e vai dentro da frase do `h2` (a frase exata do critério de aceite precisa ficar contígua para leitor de tela e teste). Display continua reservado a dinheiro ("A Audry achou R$ X", Fase 3) |

Regras: `tabular-nums` em percentual, contagens, pedidos e datas; nomes de arquivo com `wrap-anywhere` (nunca estouram em 320px) e, na lista, uma linha com reticências e `title`; níveis de heading seguem o documento: `h1` "Enviar relatório"; `h2` "Como exportar no Portal" e "Relatórios enviados"; o resultado é um `h2` dentro da região da zona. Datas `dd/mm/aaaa` e hora `HH:mm` em `America/Sao_Paulo`: "14/12/2026 às 09:41". Mês por extenso com `Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' })` sobre `competence_date` (é uma data civil, sem conversão de fuso). Ano só aparece quando a competência não é do ano corrente em São Paulo ("novembro de 2025"). Números com `Intl.NumberFormat('pt-BR')` ("1.482"); tamanhos de arquivo "2,4 MB" (uma casa decimal, vírgula).

---

## Color

Mesmos tokens e mesma divisão 60/30/10. **Nenhuma cor nova.**

| Role | Value | Uso nesta fase |
|------|-------|----------------|
| Dominant (60%) | `leite` `#FBF7F2` | Fundo da tela |
| Secondary (30%) | `surface` `#FFFFFF`, `cafe-com-leite` `#F3E9DD` | Cartões, zona de envio e itens da lista (`surface`); zona em arraste, caixa "Envie um print…" e selo neutro (`cafe-com-leite`) |
| Accent (10%) | `torrado` `#7A5135` (`torrado-link` `#6A4329` em links) | Lista fechada abaixo |
| Destructive | `cereja` `#B3261E` | **Nenhuma ação destrutiva nesta fase.** `cereja` só como borda e ícone de `Alert` `error` (texto `#8E1D17`), herdado |

**Accent reservado para (lista fechada = a da Fase 1 + 2 itens novos):**
1. Botão `primary` (um por tela ou seção): "Escolher arquivo" na tela B; "Enviar relatório" no cartão da Início quando não há relatório; "Tentar de novo" quando o envio caiu e o arquivo foi guardado.
2. Segmentos preenchidos da barra de progresso do cadastro (Fase 1).
3. Borda de 2px e indicador de uma opção selecionada (Fase 1).
4. Mascote e palavra "Audry"; ícone do PWA (Fase 1).
5. Indicador da aba ativa no celular (Fase 1), agora também na aba Relatórios.
6. **Novo:** preenchimento da `ProgressBar` de envio (`torrado` sobre trilho `crema`, 4,53:1, aprovado para não texto).
7. **Novo:** borda de 2px sólida da zona de envio enquanto um arquivo é arrastado sobre ela.

Nunca em: títulos, ícones comuns, o cartão da Início como um todo (o destaque vem da posição, do ícone de 24px e do botão `primary`, não de fundo ou borda colorida), selos de estado.

**Decisões de cor (herdam a Fase 1):**
- **Verde só é dinheiro.** O resultado da importação não usa verde: "Importei 1.482 pedidos" é contagem, em `espresso`. O selo "Pronto" é `neutral` com ícone de check. Valores em reais só aparecem na Fase 3.
- **Vermelho só é perda; erro de arquivo é a exceção já aberta na Fase 1** (`Alert` `error`: borda 2px `cereja`, texto `#8E1D17`, ícone de alerta; nunca ao lado de um valor em reais).
- **"Recusado" = selo `warning`** (`#F3E0BD` / `#6A4210`, ícone de alerta + rótulo), porque o `Badge` não tem tom de erro e `loss` é reservado a perda de dinheiro. O motivo vai em texto ao lado do selo; o sinal nunca é só a cor.
- **Estado nunca só por cor:** "Pronto", "Lendo…", "Recusado" e "Já importado" levam rótulo e ícone.
- Tema só claro (`color-scheme: light`).

### Contraste (WCAG 2.1 AA)

Todas as combinações usadas nesta fase já foram calculadas no `01-UI-SPEC.md` (razões copiadas dali, sem recalcular):

| Texto / elemento | Fundo | Razão | Onde |
|------------------|-------|-------|------|
| `espresso` | `surface` / `cafe-com-leite` | 16,68:1 / 13,91:1 | Corpo, zona de envio normal e em arraste |
| `texto-suave` | `surface` / `leite` | 5,44:1 / 5,10:1 | Linhas de detalhe, dicas, borda tracejada da zona (≥ 3:1 não texto) |
| `texto-suave` | `cafe-com-leite` | 4,53:1 | Dica dentro da caixa do print (14px ou 16px, nunca menor) |
| `torrado` (preenchimento) | `crema` (trilho) | 4,53:1 | `ProgressBar` |
| `torrado-link` | `surface` | 8,58:1 | Links "Veja como exportar", `ghost` |
| `surface` | `torrado` | 6,87:1 | Botão `primary` |
| `#6A4210` | `#F3E0BD` | 6,75:1 | Selo "Recusado" e `Alert` `warning` do mês aberto |
| `#8E1D17` | `surface` | 8,98:1 | `Alert` `error` |

**Pares proibidos** (herdados): borda tracejada da zona nunca em `crema` (1,42:1); `texto-suave` nunca sobre `#F3E0BD`; `caramelo` nunca como texto.

---

## Layout e responsividade

- **Breakpoints:** `sm` 640, `md` 768, `lg` 1024, `xl` 1280. Mobile primeiro. Testes obrigatórios em 320, 390, 768 e 1280px, sem rolagem horizontal.
- **Casca (`AppShell`):** conteúdo em coluna única `max-w-3xl`; gutter 16px (celular), 24px (tablet), 32px (desktop). `TopBar` com "?" no celular; cabeçalho da página com "?" a partir de `md`. A rota nova entra no `handle.help` como as demais.
- **Navegação [Recomendação]:** terceira aba **Relatórios** (ícone `file-text`), entre Início e Minha loja: `Início · Relatórios · Minha loja`. Motivo: o dono volta todo mês para enviar o relatório novo e o cartão da Início some do foco depois do primeiro envio. Fica dentro do teto de 5 abas da `TabBar` (`MAX_TAB_BAR_ITEMS`). Mesma entrada no `SideMenu`. Atualizar `APP_NAV_ITEMS` e `messages.shell`.
- **Rotas:** `/relatorios` (tela B, `isExact: false`); `/` e `/minha-loja#plano` já existem. Sem sessão → `/entrar`; loja de outra pessoa → 404 uniforme (herdado, CONTA-12). `<title>` "Enviar relatório · Audry".
- **Ajuda:** `HelpLink` da tela B aponta para o **artigo 4** do manual (como exportar o relatório). Chave nova em `help-articles.ts`: `'exportar-relatorio': '04-exportar-relatorio'` (**[Recomendação]** nome do arquivo; o planner confere com o artigo criado em `docs/manual/`). A caixa do print aponta para o artigo 2 (`plano-do-ifood`, já existe) na seção "Não sabe o seu plano?".
- **Movimento:** transições de 150ms sob `prefers-reduced-motion: no-preference`; `ProgressBar` sem transição e `Spinner` vira o texto "Carregando…" com movimento reduzido (herdado). Nada pisca nem anima em laço além do `Spinner`.
- **Foco:** anel de 2px `torrado-link` com `offset` de 2px (herdado).

---

## Contrato das telas

### A. Início (`/`) — cartão "Enviar relatório" (D-08)

`UploadSoonCard` ("Em breve") dá lugar a `UploadReportCard`, primeiro cartão da tela, com **4 variantes** escolhidas pelo estado das importações da loja (`useImports`, a mesma consulta da tela B). Estrutura comum: `Card` com linha de ícone de 24px (`upload` ou `file-text`) + `h2` (Body 700) + selo opcional, texto e ação. Sem controle morto: tudo que parece botão leva a algum lugar.

| Variante | Quando | Conteúdo | Ação |
|----------|--------|----------|------|
| **Sem relatório** (destaque) | Nenhuma importação `done` e nenhuma ativa | `h2` "Enviar relatório do iFood"; texto "Mande o relatório de conciliação do Portal. A Audry nunca pede a senha do seu Portal." | `Button` `primary` `lg` "Enviar relatório" → `/relatorios`, largura total no celular |
| **Lendo** | Há importação ativa (envio ou leitura) | `h2` "Lendo seu relatório…" + `Spinner`; texto "Pode fechar o app. O resultado fica em Relatórios." | `ghost` "Ver andamento" → `/relatorios` |
| **Com relatório** | Última importação `done` | `h2` "Último relatório: {mês}"; `Badge` `neutral` "Pronto"; texto "Importei {N} pedidos de {mês}." | `secondary` "Enviar outro relatório" → `/relatorios` |
| **Última recusada** (nenhum `done` ainda) | Última importação `rejected`/`failed` e nenhum `done` | Igual à "Sem relatório", com `Alert` `warning` acima do botão: "O último arquivo foi recusado." | `primary` "Enviar relatório" + `ghost` "Ver o motivo" → `/relatorios` |

- **Um único `primary` na Início.** Enquanto a variante "Sem relatório" ou "Última recusada" está na tela, o "Informar plano" do cartão "Sua loja" (plano a confirmar) **rebaixa para `secondary`**; volta a ser `primary` nas outras variantes. O `h1`/apoio mudam só quando há relatório `done` (**[Recomendação]**, a Fase 3 reescreve a Início): `h1` "Seus números estão na Audry"; apoio "Importei {N} pedidos de {mês}. Quando a conferência dos repasses ficar pronta, o resultado aparece aqui." Sem relatório: `h1` e apoio da Fase 1 ("Falta só trazer seus números").
- **Estados:** carregando (esqueleto do cartão, mesma estrutura, sem salto: ícone, título, texto, botão); erro (`LoadFailedAlert` com "Tentar de novo"); a consulta de importações que falhar **não** derruba a Início: mostra a variante "Sem relatório" e o `Alert` de erro pequeno só se a consulta da loja também falhou.
- `HelpLink` → artigo 1 (herdado).

### B. Enviar relatório (`/relatorios`)

**Pergunta:** "Qual relatório você quer mandar?" **Botão principal:** "Escolher arquivo". Ordem fixa no DOM (mobile e desktop):

1. `PageHeader` `h1` "Enviar relatório" + apoio (Body, `max-w-prose`): "Mande o relatório de conciliação que você baixa no Portal do iFood. A Audry nunca pede a senha do seu Portal." + `HelpLink` (artigo 4).
2. **Zona de envio** (`ReportUploadZone`), uma única região que troca de estado.
3. **"Como exportar no Portal"** (`ExportStepsGuide`).
4. **"Relatórios enviados"** (`ImportList`).

#### B1. Zona de envio — máquina de estados

A região é um `Card` com `aria-live="polite"` num contêiner de texto de estado (`role="status"`); erros usam `Alert` `error` (`role="alert"`). Estados e transições:

```
idle ──escolher/soltar arquivo──► preparing ──► uploading ──► reading ──► done | duplicate
  ▲        │                          │             │            │
  │   erro de cliente                 │        rede/timeout   rejected | failed
  └── (Alert error + idle)            └──────────────┴──► idle com Alert (arquivo guardado: "Tentar de novo")
```

Derivação: `preparing` e `uploading` são locais (cliente); `reading` = `awaiting_upload | uploaded | queued | reading` da API; `done`, `duplicate`, `rejected`, `failed` vêm do estado terminal. Se a página abre com uma importação ativa (voltou depois de fechar o app), a zona nasce em `reading` com o texto da importação ativa e o botão de escolher bloqueado (uma importação ativa por loja). O envio em andamento **vive no cache de mutations do TanStack Query** (não no componente): trocar de aba do app não cancela; fechar a aba do navegador cancela e a importação expira sozinha como `failed(upload_timeout)` em 1 h.

| Estado | O que aparece | Controles |
|--------|---------------|-----------|
| **idle — celular** (< `md`) | Ícone `upload` 24px, Body 700 "Escolha o relatório do iFood", Label "CSV ou XLSX, até 20 MB. Um mês por vez." | `FilePickButton` `primary` `lg`, largura total, "Escolher arquivo". Sem área tracejada (não há arrastar no celular). `accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"` |
| **idle — desktop** (≥ `md`) | Zona com borda tracejada 2px `texto-suave`, raio 16px, fundo `surface`, padding 48px vertical / 24px lateral, tudo centralizado: ícone `upload` 24px, Body 700 "Arraste o relatório até aqui", Label "ou", o botão, Label "CSV ou XLSX, até 20 MB. Um mês por vez." | O mesmo `FilePickButton` `primary` (largura do rótulo). A zona aceita `dragenter/over/leave/drop`; o botão é o controle de teclado e leitor de tela (`role="group"` com `aria-labelledby` no texto "Arraste…"; a zona **não** é focável nem clicável) |
| **idle — arrastando** | A mesma zona com borda **sólida** 2px `torrado`, fundo `cafe-com-leite`, texto trocado para "Solte o arquivo aqui" | Soltar dispara a escolha. Dois ou mais arquivos: usa nenhum e mostra o erro "Envie um arquivo por vez." Item que não é arquivo é ignorado. O app impede (`preventDefault`) o `drop` fora da zona para o navegador não abrir o arquivo e sair da tela |
| **preparing** (≤ ~1 s: calcula o SHA-256 e cria a importação) | Nome do arquivo + tamanho, `ProgressBar` indeterminada, texto "Preparando o arquivo…" | `ghost` "Cancelar envio" |
| **uploading** | Nome do arquivo (wrap-anywhere) + tamanho ("2,4 MB"), `ProgressBar` determinada, texto "Enviando seu relatório…" e percentual ("63%", `tabular-nums`, `aria-hidden`), Label "Não feche esta tela até o envio terminar." Se `lengthComputable` for falso, a barra fica indeterminada e o percentual some | `ghost` "Cancelar envio" (aborta o XHR, volta a `idle`, sem confirmação: não é destrutivo) |
| **reading** | `Spinner` 20px + `h2`-nível Body 700 "Lendo seu relatório…" + Label "Pode fechar o app. O resultado fica em Relatórios enviados." Barra indeterminada não é usada (o servidor não informa avanço; um `Spinner` não promete tempo). Passados 60 s: Label extra "Está demorando mais que o normal. Você pode sair desta tela, a leitura continua." | Nenhum botão. "Escolher arquivo" some da zona enquanto houver importação ativa |
| **done** | `h2` (Heading 30/700, recebe o foco) **"Importei 1.482 pedidos de novembro"** (singular "Importei 1 pedido de novembro"; ano só se não for o corrente); abaixo, `dl` de contagens (ver B2); Label "Confira se esse número bate com o do Portal."; se o mês é o corrente em São Paulo, o `Alert` `warning` do mês aberto (D-19) | `secondary` "Enviar outro relatório" (volta ao `idle`). Sem `primary` nesta tela no estado `done` |
| **duplicate** | `Alert` `info` com ícone: título (Body 700) **"Esse relatório já foi importado."** + texto "Nada mudou nos seus números." (D-06: mesmo hash = não faz nada) | `secondary` "Enviar outro relatório" |
| **rejected / failed** | `Alert` `error` com título, texto do motivo e, quando couber, o link "Veja como exportar" (abre e rola até o passo a passo); **a zona volta ao `idle` logo abaixo**, então o `primary` "Escolher arquivo" continua sendo o único botão principal | `FilePickButton` `primary` (foco volta para ele) |
| **falha de rede/timeout/5xx no envio** | `Alert` `error` com o texto de rede; o arquivo escolhido fica guardado em memória | `primary` "Tentar de novo" (reenvia o mesmo arquivo) e `ghost` "Escolher outro arquivo" |

**Gestão de foco e anúncio:** ao entrar em `uploading` o foco vai para o texto de estado (tabindex −1); ao entrar em `done` ou `duplicate` vai para o `h2`/título; em erro, o `Alert` anuncia sozinho (`role="alert"`) e o foco volta ao botão da zona. O percentual da barra é `aria-hidden`; o leitor de tela recebe só as trocas de estado ("Enviando seu relatório…", "Lendo seu relatório…", resultado), não cada 1%. `ProgressBar` tem `aria-label` "Envio do relatório".

**Validação no cliente (só UX; a regra real é do back-end):** tamanho > 20 MB, extensão fora de `.csv`/`.xlsx` e mais de um arquivo viram `Alert` `error` na hora, sem enviar nada. Qualquer coisa que o cliente deixar passar volta do servidor com o mesmo texto pelo código de erro. O app nunca interpreta o conteúdo do arquivo.

**401 durante o envio:** o cliente renova a sessão uma vez e reenvia o arquivo guardado; se ainda falhar, segue o fluxo global de sessão perdida (herdado, "Sua sessão acabou. Entre de novo.").

#### B2. Resultado (`done`) — contagens

`dl` simples (Label 700 rótulo / Body valor, `tabular-nums`, alinhado à esquerda), **só as linhas com valor maior que zero**:

| Linha | Texto | Quando aparece |
|-------|-------|----------------|
| Novos | "{n} lançamentos novos" | n > 0 (primeira importação: só esta) |
| Atualizados | "{n} lançamentos atualizados com os valores do arquivo mais novo" | n > 0 (D-06, mesma chave e valor diferente) |
| Já presentes | "{n} lançamentos já estavam na Audry" | n > 0 |

Singular "1 lançamento novo / atualizado / já estava na Audry". Dica (Label, `texto-suave`): "Lançamento é cada linha do relatório: venda, taxa, desconto ou repasse." Esta dica explica o termo uma vez; o resto da tela fala "pedidos".

**Mês aberto (D-19):** `Alert` `warning` com o texto "Este mês ainda não fechou no iFood: os números podem mudar." e a segunda linha "Envie o relatório de novo quando o mês fechar. A Audry junta só o que mudou." Aparece no resultado **e** como linha de detalhe na lista (ver B4).

#### B3. "Como exportar no Portal" (`id="como-exportar"`)

- `ExportStepsGuide`: `<details>` nativo controlado por estado do React, `summary` com 48px de altura, ícone, `h2` "Como exportar no Portal". **Aberto** quando a loja ainda não tem nenhum relatório `done`; **fechado** depois. O link "Veja como exportar" das recusas abre o bloco, rola até ele e põe o foco no `summary`.
- Conteúdo: `<ol>` de 4 passos, cada um com número (Body 700) + frase (Body) + imagem. Imagens em WebP, arquivos do app em `apps/web/src/assets/` (CSP `img-src 'self'`), `width`/`height` no HTML, `loading="lazy"`, `alt` que descreve o que a imagem mostra, borda 1px `crema`, raio 12px, largura 100% até `max-w-prose`. Todas com dados fictícios da "Hamburgueria do Bairro"; legenda Label `texto-suave` única no fim: "Imagens com dados fictícios." Sem ampliar ao toque nesta fase.
- **Texto dos passos (base; o conteúdo final vem do artigo 4 e dos nomes reais do Portal):**

  | Passo | Texto | Imagem (descrição para `alt`) |
  |-------|-------|-------------------------------|
  | 1 | "Entre no Portal do Parceiro do iFood e escolha a sua loja." | Tela inicial do Portal com o seletor de loja |
  | 2 | "Abra o menu Financeiro e toque em Conciliação." | Menu Financeiro com a opção Conciliação destacada |
  | 3 | "Escolha o mês que já fechou." | Seletor de mês com o mês anterior marcado |
  | 4 | "Toque em Exportar e salve o arquivo CSV ou XLSX no aparelho." | Botão Exportar e o arquivo salvo |

  **Suposição a confirmar:** os nomes de menu e a ordem dos passos não foram vistos no Portal real (o site `developer.ifood.com.br` e o Portal exigem login ou verificação anti-robô, D-02). O planner marca os 4 textos e as 4 imagens como pendentes até o dono exportar o mês real (D-03); as capturas finais saem do Portal com dados fictícios ou mascarados. Não publicar a tela com nomes de menu não conferidos.
- Dica abaixo do `<ol>` (`cafe-com-leite`, padrão de caixa de dica): "Exporte um mês fechado de uma loja por vez. Arquivo com mais de um mês ou mais de uma loja é recusado." `HelpLink`/link `ghost` externo "Ver o passo a passo completo" → artigo 4 (nova aba, `rel="noopener noreferrer"`, ícone `external-link`).

#### B4. Relatórios enviados (`ImportList`)

`h2` "Relatórios enviados" e uma `<ul>` de itens, mais recente primeiro, **cartões em linha** (sem `<table>`, para não rolar de lado em 320px). Cada `ImportListItem` é um `li` com borda 1px `crema`, raio 16px, `surface`, padding 16px (24px a partir de `md`), gap interno 8px:

1. Linha 1: mês em Body 700 ("novembro de 2026", ou "Mês não identificado" quando ainda não foi lido) e, à direita (embaixo no 320px), o `ImportStatusBadge`.
2. Linha 2 (Label 400, `texto-suave`): "{N} pedidos · enviado em 14/12/2026 às 09:41" (o trecho de pedidos só em `done`).
3. Linha 3 (Label 400): "Arquivo: {nome}" — texto puro, saneado pelo servidor, `wrap-anywhere`, uma linha com reticências e `title`.
4. Linha de motivo (só `rejected`/`failed`/`duplicate`, Body 400 `espresso`, ícone `circle-alert` 16px só nas recusadas): o mesmo texto de recusa da tabela de Copywriting (sem o link).
5. Linhas extras de auditoria (Label): se `rows_updated > 0` "{n} lançamentos atualizados"; se `done` e o mês é o corrente, "Mês ainda aberto: os números podem mudar."

**Selos (`ImportStatusBadge`):**

| Estado da API | Selo | Tom e ícone |
|---------------|------|-------------|
| `done` | "Pronto" | `neutral` + `check` |
| `awaiting_upload`, `uploaded`, `queued`, `reading` | "Lendo…" | `neutral` + `clock` |
| `rejected`, `failed` | "Recusado" | `warning` (ícone de alerta do tom) |
| `duplicate` | "Já importado" | `neutral` + `check` |

- **Estados da lista:** carregando = 3 esqueletos com a mesma estrutura (título, 2 linhas de detalhe, selo); vazio = Body 700 "Nenhum relatório enviado ainda." + "Quando você enviar o primeiro, ele aparece aqui com o mês, os pedidos e o estado."; erro = `LoadFailedAlert` "Tentar de novo"; parcial = itens em "Lendo…" convivem com os prontos.
- **Paginação do servidor:** 10 itens; se houver mais, `secondary` "Mostrar mais relatórios" (`isLoading` "Carregando…"). Nada de rolagem infinita nem virtualização nesta fase (poucos itens por loja).
- **Atualização:** a consulta de importações usa `refetchInterval` de 2 s nos primeiros 60 s e 5 s depois, **só enquanto algum item estiver ativo** (nenhum polling com tudo terminal); pausa com a aba oculta (padrão do TanStack Query, `refetchIntervalInBackground: false`) e refaz ao voltar ao foco. O polling não anuncia nada em leitor de tela; quem anuncia é a zona (B1).
- `key` = id da importação (nunca o índice). Sem ação de apagar, reabrir ou baixar o arquivo bruto (sem DELETE; o bruto some em 90 dias, IMPT-07).

### C. Minha loja — "Envie um print da tela Meu plano" (D-10, CONTA-09)

Dentro da seção "Plano do iFood" (`id="plano"`), **apenas quando a loja está em "Plano a confirmar"**. Aparece abaixo do selo `warning` e do botão `primary` "Informar plano" (que continua sendo o `primary` da seção), em uma `PlanPrintBox`: caixa `cafe-com-leite` com borda 1px `crema`, raio 12px, padding 16px, gap 8px.

| Estado | Conteúdo | Controles |
|--------|----------|-----------|
| **idle** | Body 700 "Envie um print da tela Meu plano"; texto "Não sabe o seu plano? Abra Meu plano no Portal do iFood, tire um print da tela inteira e mande aqui." + link `ghost` "Como achar meu plano" (artigo 2, nova aba) | `FilePickButton` `secondary` `md` "Escolher print"; `accept="image/png,image/jpeg,image/webp"` (no iPhone o seletor converte HEIC para JPEG por causa do `accept`); sem `capture` (o dono escolhe da galeria) |
| **uploading** | Nome do arquivo, tamanho, `ProgressBar` (`aria-label` "Envio do print"), "Enviando seu print…" + percentual | `ghost` "Cancelar envio" |
| **sent** (print `pending`, persiste ao recarregar) | `Alert` `success` (neutro, check em `torrado-link` — exceção herdada da Fase 1 para o ícone do `Alert` `success`, não um novo uso de accent): **"Recebemos seu print. Vamos ler e atualizar seu plano."**; Label "Enviado em 14/12/2026 às 09:41." O selo "Plano a confirmar" continua; o cartão não promete prazo | `ghost` "Enviar outro print" (reabre `idle`; o mais recente vale) |
| **discarded** (print marcado como ilegível no runbook) | `Alert` `warning`: "Não deu para ler o seu print. Envie outro, com a tela Meu plano inteira." | `FilePickButton` `secondary` "Escolher print" |
| **erro de arquivo** | `Alert` `error` (textos em Copywriting); a caixa volta ao `idle` | idem `idle` |

- **Quando o plano passa a "informado"** (a equipe gravou em `store_ifood_plans`), a caixa some no próximo carregamento e o resumo mostra "Plano {nome} · comissão {n}%" (Fase 1); não há notificação nesta fase (avisos são da Fase 10).
- **Início:** onde "Plano a confirmar" aparece (`StoreSummaryCard`), o botão "Informar plano" já leva a `/minha-loja#plano`, onde está a caixa; **nenhum upload novo na Início**. **Cadastro, passo 2:** nenhum upload (o formulário já tem muitas saídas); só o `Alert` de "Não sei meu plano" ganha uma frase (ver Copywriting) apontando para Minha loja. **[Recomendação]**
- **Sem prévia da imagem** (CSP `img-src` não permite `blob:` e a skill proíbe renderizar arquivo enviado). O nome do arquivo e o tamanho bastam.
- **Limite [Recomendação]:** PNG, JPG ou WebP até 8 MB (print de celular raramente passa de 5 MB; alinhado à pesquisa). O número oficial é do back-end; o cliente só espelha para dar erro rápido.
- Mesmo caminho de envio e mesmos componentes (`FilePickButton`, `ProgressBar`, XHR de `upload-client`); muda só o endpoint, o `accept` e o limite.

### D. Estados globais da fase

- **Sem conexão ao abrir `/relatorios`:** `Alert` `error` "Sem conexão. Confira a internet e tente de novo." com botão de repetir (herdado). O PWA offline é da Fase 6.
- **404 e loja de outra pessoa:** tela "Não achamos essa página." (herdada) para qualquer `storeId` ou `importId` que não seja da pessoa.
- **Erro de renderização:** `ErrorBoundary` por rota (herdado) para `/relatorios`.
- **Ações destrutivas nesta fase:** nenhuma (não há apagar importação; "Cancelar envio" não precisa de confirmação). Nenhum `Modal` novo.

---

## Copywriting Contract

Tom da Fase 1: linguagem do dono, frases curtas, "você", sem termo técnico ("lançamento" só com a dica que explica; nada de "conciliação" além do nome do relatório, que é o nome no Portal; nada de "parsing", "hash", "chave"). Todo texto em `messages.ts` (`messages.imports.*`, `messages.planPrint.*`, ajustes em `messages.home.*`, `messages.shell.*`).

| Element | Copy |
|---------|------|
| Primary CTA (tela B) | "Escolher arquivo" |
| Primary CTA (cartão da Início, sem relatório) | "Enviar relatório" |
| Primary CTA (envio que caiu) | "Tentar de novo" |
| Secondary CTA (print do plano) | "Escolher print" |
| Empty state heading (lista) | "Nenhum relatório enviado ainda." |
| Empty state body (lista) | "Quando você enviar o primeiro, ele aparece aqui com o mês, os pedidos e o estado." |
| Empty state (Início, sem relatório) | "Falta só trazer seus números" + "Mande o relatório de conciliação do Portal. A Audry nunca pede a senha do seu Portal." |
| Error state (carregar lista) | "Não deu para carregar agora. Seus dados estão salvos. Tente de novo." + "Tentar de novo" (herdado) |
| Error state (envio, rede) | "A internet caiu durante o envio. Nada foi importado. Tente de novo." |
| Destructive confirmation | Não se aplica: nenhuma ação destrutiva nesta fase |

### Textos por tela (para `messages.ts`)

**Navegação e Início**
- Aba: "Relatórios" · `h1` da tela B: "Enviar relatório" · `<title>`: "Enviar relatório · Audry"
- Cartão sem relatório: "Enviar relatório do iFood" · "Mande o relatório de conciliação do Portal. A Audry nunca pede a senha do seu Portal." · botão "Enviar relatório"
- Cartão lendo: "Lendo seu relatório…" · "Pode fechar o app. O resultado fica em Relatórios." · "Ver andamento"
- Cartão com relatório: "Último relatório: {mês}" · selo "Pronto" · "Importei {N} pedidos de {mês}." · "Enviar outro relatório"
- Cartão recusado: "O último arquivo foi recusado." · "Ver o motivo"
- Início com relatório: `h1` "Seus números estão na Audry" · "Importei {N} pedidos de {mês}. Quando a conferência dos repasses ficar pronta, o resultado aparece aqui."

**Zona de envio**
- Celular: "Escolha o relatório do iFood" · "CSV ou XLSX, até 20 MB. Um mês por vez." · "Escolher arquivo"
- Desktop: "Arraste o relatório até aqui" · "ou" · "Solte o arquivo aqui" (durante o arraste)
- Estados: "Preparando o arquivo…" · "Enviando seu relatório…" · "Não feche esta tela até o envio terminar." · "Cancelar envio" · "Lendo seu relatório…" · "Pode fechar o app. O resultado fica em Relatórios enviados." · "Está demorando mais que o normal. Você pode sair desta tela, a leitura continua."
- Resultado: "Importei {N} pedidos de {mês}" (com "de {ano}" fora do ano corrente) · "Importei 1 pedido de {mês}" · "{n} lançamentos novos" · "{n} lançamentos atualizados com os valores do arquivo mais novo" · "{n} lançamentos já estavam na Audry" · "Lançamento é cada linha do relatório: venda, taxa, desconto ou repasse." · "Confira se esse número bate com o do Portal." · "Enviar outro relatório"
- Mês aberto (D-19): "Este mês ainda não fechou no iFood: os números podem mudar." · "Envie o relatório de novo quando o mês fechar. A Audry junta só o que mudou."
- Sem pedidos no arquivo (D-18, `done` com 0): "Importei o relatório de {mês}, mas ele não tem pedidos." (sem o termo "0 pedidos")

**Recusas e falhas** (mesmo texto na zona e no motivo da lista; o mapeamento código → texto fica em `messages.imports.failures`; código desconhecido cai em "genérico")

| Código / origem | Título (Body 700) | Texto |
|-----------------|-------------------|-------|
| `unknown_format` (D-09, IMPT-04) | "Esse não parece o relatório de conciliação." | "Veja como exportar." (link para `#como-exportar`; a frase inteira é "Esse não parece o relatório de conciliação. Veja como exportar.") |
| `file_too_large` | "Esse arquivo passa de 20 MB." | "Exporte um mês só e tente de novo." |
| `bad_type` ou extensão no cliente | "Esse arquivo não é CSV nem XLSX." | "Envie o relatório no formato CSV ou XLSX." |
| vários arquivos (cliente) | "Envie um arquivo por vez." | "Escolha só o relatório do mês." |
| outra loja do iFood (D-17) | "Esse relatório é de outra loja do iFood." | "Confira se exportou a loja certa." |
| meses ou lojas misturados (D-17) | "Esse relatório mistura mais de um mês ou de uma loja." | "Exporte um mês de cada loja e envie um por vez." |
| importação em andamento (409) | "Já estamos lendo outro relatório seu." | "Espere terminar para enviar outro." |
| limite de envios (429) | "Você enviou muitos arquivos em pouco tempo." | "Espere um pouco e tente de novo." |
| `duplicate` (não é erro) | "Esse relatório já foi importado." | "Nada mudou nos seus números." |
| `failed(parse_error / db_error)` | "Não deu para terminar a leitura." | "Envie o arquivo de novo: a Audry não duplica nada." |
| `failed(timeout)` | "A leitura demorou demais e foi cancelada." | "Envie o arquivo de novo: a Audry não duplica nada." |
| `failed(upload_timeout)` | "O envio não terminou." | "Escolha o arquivo e envie de novo." |
| rede / timeout do XHR / 5xx no envio | "A internet caiu durante o envio." | "Nada foi importado. Tente de novo." / "O envio demorou demais. Confira a internet e tente de novo." |
| genérico | "Não deu para importar esse arquivo agora." | "Tente de novo em instantes." |

Observação sobre o ambiente de teste: a CONTEXT D-04 aceita que um XLSX real pode estourar a CPU do Workers Free no dev hospedado. O dono **não** vê um texto específico de "ambiente de teste": o caso cai em `failed(timeout)` acima. A mensagem sobre o limite do Free fica no log e no runbook, nunca no app.

**Lista "Relatórios enviados"**
- `h2` "Relatórios enviados" · selos "Pronto", "Lendo…", "Recusado", "Já importado" · "Mês não identificado" · "{N} pedidos · enviado em {dd/mm/aaaa} às {HH:mm}" (singular "1 pedido") · "Arquivo: {nome}" · "{n} lançamentos atualizados" · "Mês ainda aberto: os números podem mudar." · "Mostrar mais relatórios"

**Como exportar no Portal**
- `h2` "Como exportar no Portal" · passos 1–4 e "Imagens com dados fictícios." (ver B3) · dica "Exporte um mês fechado de uma loja por vez. Arquivo com mais de um mês ou mais de uma loja é recusado." · "Ver o passo a passo completo"

**Print do Meu plano**
- idle: "Envie um print da tela Meu plano" · "Não sabe o seu plano? Abra Meu plano no Portal do iFood, tire um print da tela inteira e mande aqui." · "Como achar meu plano" · "Escolher print"
- uploading: "Enviando seu print…" · "Cancelar envio"
- sent: **"Recebemos seu print. Vamos ler e atualizar seu plano."** · "Enviado em {dd/mm/aaaa} às {HH:mm}." · "Enviar outro print"
- discarded: "Não deu para ler o seu print. Envie outro, com a tela Meu plano inteira."
- erros: arquivo não é imagem aceita "Esse arquivo não é uma imagem. Envie um print em PNG, JPG ou WebP." · maior que 8 MB "Esse print passa de 8 MB. Tire outro print, só da tela Meu plano." · rede "A internet caiu durante o envio. Tente de novo." · limite de envios "Você enviou muitos arquivos em pouco tempo. Espere um pouco e tente de novo."
- Cadastro, passo 2 (`Alert` de "Não sei meu plano"), **texto ampliado**: "Tudo bem. Marcamos como plano a confirmar. Quando achar, volte aqui ou em Minha loja. Lá você também pode mandar um print da tela Meu plano." (substitui a frase da Fase 1).

---

## UI Considerations

Probe: `ui-consideration-probe.cjs` sobre 6 superfícies (E1 cartão da Início, E2 zona de envio, E3 lista "Relatórios enviados", E4 guia "Como exportar", E5 caixa do print do "Meu plano", E6 aba "Relatórios") — 38 considerações aplicáveis, 0 sem classificação. Resolvidas pelo orquestrador com base neste contrato, sob a instrução do dono de seguir as recomendações (2026-12-14): 33 explicit, 5 backstop, 0 unresolved. Esta seção referencia o "Copywriting Contract" em vez de repetir os textos.

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| empty | E1, E3 | ✅ explicit | E1 variante "Sem relatório" com `primary` "Enviar relatório"; E3 "Nenhum relatório enviado ainda." com a zona de envio acima |
| empty | E2, E4, E5 | ✅ explicit | E2 nasce em `idle` com "Escolher arquivo"; E4 fica aberto até existir o primeiro `done`; E5 em `idle` com "Escolher print" |
| loading | E1, E3 | ✅ explicit | Esqueletos com a mesma estrutura do conteúdo; `role="status"` "Carregando…" uma vez |
| loading | E2, E5 | ✅ explicit | `preparing` → `uploading` (`<progress>` nativo, percentual `aria-hidden`) → `reading` ("Lendo seu relatório…"); envio duplo bloqueado |
| loading | E4 | ✅ explicit | Imagens WebP com `width`/`height` fixos (sem salto) e `loading="lazy"` |
| loading | E6 | ✅ explicit | A aba aparece com a casca do app; sem estado de carregamento próprio |
| error | E1 | ✅ explicit | Variante "última recusada" mostra o motivo e leva à tela |
| error | E2 | ✅ explicit | Tabela de recusas do Copywriting (formato, 20 MB, tipo, outra loja, mistos, duplicado, em andamento, limite, leitura, rede) com "Tentar de novo" reenviando o mesmo arquivo |
| error | E3 | ✅ explicit | `LoadFailedAlert` com "Tentar de novo"; item recusado mostra o motivo em texto |
| error | E4 | ✅ explicit | Imagem que não carrega mostra o `alt` descritivo; o passo continua legível só pelo texto |
| error | E5 | ✅ explicit | Imagem inválida, acima de 8 MB, rede e limite de envios, textos no Copywriting |
| error | E6 | ✅ explicit | Rota sem permissão cai na tela de erro global da fase 1 |
| populated | E1 | ✅ explicit | Variante "Com relatório": último mês importado e link "Ver relatórios" |
| populated | E2 | ✅ explicit | Resultado `done`: "Importei N pedidos de <mês>" e contagens novas/atualizadas/já presentes (só > 0) |
| populated | E3 | ✅ explicit | Cartões em linha com mês, pedidos, data e selo; mais recente primeiro |
| populated | E4 | ✅ explicit | Com relatório `done`, o guia fica recolhido (`<details>` fechado) |
| populated | E5 | ✅ explicit | Estado `sent` persiste ao recarregar, com data do envio e "Enviar outro print" |
| partial | E1, E2, E3 | ✅ explicit | Importação ativa ao abrir: zona nasce em `reading` pelo servidor; polling 2 s → 5 s só enquanto houver item ativo; aviso de mês aberto (D-19) no resultado |
| partial | E5 | ✅ explicit | Print enviado e plano ainda "a confirmar": selo continua, sem promessa de prazo |
| zero-one-many | E1, E2, E3 | ✅ explicit | Singular/plural ("1 pedido", "1 lançamento novo"); resultado com 0 pedidos tem frase própria; "Mostrar mais relatórios" a partir de 10 |
| long-text | E2, E3 | ✅ explicit | Nome de arquivo com `wrap-anywhere` na zona; uma linha com reticências e `title` na lista; botões crescem em altura |
| long-text | E1, E5, E6 | ✅ explicit | Rótulos curtos fixos; em 320 px os textos quebram linha, nunca cortam |
| overflow | E1, E2, E3, E6 | ✅ explicit | Sem rolagem lateral em 320 px; lista sem `<table>`; selo desce de linha; 3 abas dentro do teto de 5 |
| disabled | E2 | ✅ explicit | Com importação ativa o botão não aparece e o estado "Lendo…" explica o porquê |
| a11y | E2 | ✅ explicit | Arrastar é só melhoria (a partir de `md`); o botão faz o mesmo por teclado; `drop` fora da zona neutralizado; `aria-live="polite"` só nas trocas de estado |
| backstop | E4 textos e imagens dos 4 passos | 🧪 backstop | `{ statement: "Os 4 passos e imagens batem com o Portal real do dono antes de publicar", verification: backstop }` — dependem do mês real (D-03); conferência visual manual |
| backstop | E1–E6 em 320, 390, 768 e 1280 px | 🧪 backstop | `{ statement: "Estados idle, uploading, reading, done, recusa e lista cheia sem rolagem lateral nas quatro larguras", verification: backstop }` — verificação no navegador (skill `frontend`) |
| backstop | E2 arrastar no desktop | 🧪 backstop | `{ statement: "Arrastar um XLSX para a zona inicia o mesmo envio que o botão", verification: backstop }` |
| backstop | E4 imagens fictícias | 🧪 backstop | `{ statement: "Imagens do guia sem dados reais (só Hamburgueria do Bairro)", verification: backstop }` |
| backstop | E5 leitura pela equipe | 🧪 backstop | `{ statement: "A equipe abre o print no painel da Cloudflare e grava o plano pelo roteiro", verification: backstop }` (D-13) |

**Decisões que eram `unresolved` (resolvidas):**
- **Print do "Meu plano":** PNG, JPG ou WebP até **8 MB**, alinhado à pesquisa (`02-RESEARCH.md`, Segurança, "Print de plano"). O back-end é a fonte do número; o cliente só espelha.
- **Artigo 4 do manual:** arquivo `docs/manual/04-exportar-relatorio.md`; chave do `HelpLink` = `04-exportar-relatorio`.

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | none (`Tool: none`) | not applicable |
| third-party | none | not applicable (nenhum bloco de terceiros; nenhum `npx shadcn view` necessário) |

Nenhuma dependência de UI nova nesta fase (nem biblioteca de upload, nem de arrastar e soltar, nem de ícones): `FilePickButton`, zona de arrastar (eventos nativos `dragenter/over/leave/drop`) e `ProgressBar` (`<progress>` nativo) são próprios. O único pacote novo da fase (`fflate@0.8.3`, D-14) é do back-end e não toca a interface.

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS (FLAG resolvido: limite do print 8 MB e artigo 4 decididos)
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS (FLAG resolvido: check do `Alert` `success` declarado como exceção herdada)
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS (FLAG resolvido: `@audry/web@0.0.0` e tabela declarada não exaustiva)

**Approval:** approved 2026-12-14 (gsd-ui-checker: APPROVED com 3 FLAGs não bloqueantes, resolvidos pelo orquestrador)
