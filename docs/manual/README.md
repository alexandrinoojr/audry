# Manual do usuário · Audry

Um artigo por arquivo, seguindo a lista do [bloco 11](../funcionalidades/11-manual-do-usuario.md). Prints sempre com dados fictícios.

Cada artigo `NN-nome.md` é publicado no site em `/ajuda/NN-nome` (o "?" de cada tela do app abre essa página). O `README.md` não é publicado.

## Artigos publicados

| # | Artigo |
|---|---|
| 1 | [Primeiros passos: entrar com Google ou por e-mail e criar a loja](./01-primeiros-passos.md) |
| 2 | [Como informar seu plano do iFood (e onde achar no Portal)](./02-plano-do-ifood.md) |
| 3 | [Como marcar as promoções que você ativou](./03-promocoes.md) |

## Como escrever um artigo

- Linguagem do dono, frases curtas, "você" e uma tarefa por artigo.
- A primeira linha é `# ` mais o título exato da tabela do bloco 11.
- Passos numerados com os textos exatos dos botões e das telas.
- Prints em `img/`, com texto alternativo e só dados fictícios (Hamburgueria do Bairro, e-mails `@example.com`).
- Sem link para site de fora do app e da Audry. Entre artigos, cite o nome do outro artigo.
- A última linha é "Atualizado em DD/MM/AAAA".
- `pnpm test tests/docs/manual-articles.test.ts` confere essas regras.
