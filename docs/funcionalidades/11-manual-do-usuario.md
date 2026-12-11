# Bloco 11 · Manual do usuário e central de ajuda

## Objetivo
O dono resolve sozinho as dúvidas comuns, como exportar o relatório, instalar o app ou contestar um achado, sem precisar do suporte. É o que torna o produto vendável sem time grande de atendimento.

## Regras de negócio
1. O manual é escrito para o dono de delivery:
   - linguagem simples e frases curtas;
   - uma tarefa por artigo;
   - um print ou GIF em cada passo.
2. **Artigos obrigatórios no lançamento do MVP:**

| # | Artigo | Ligado ao bloco |
|---|---|---|
| 1 | Primeiros passos: entrar com Google ou por e-mail e criar a loja | 01 |
| 2 | Como informar seu plano do iFood (e onde achar no Portal) | 01 |
| 3 | Como marcar as promoções que você ativou | 01 |
| 4 | Como exportar o relatório de conciliação no Portal do iFood | 02 |
| 5 | Como encaminhar o e-mail do relatório para a Audry | 02 |
| 6 | Como conectar o iFood com o código (quando a API estiver liberada) | 02 |
| 7 | O que cada achado significa e por que a Audry tem certeza | 03 |
| 8 | Como contestar no Portal em 3 passos | 04 |
| 9 | O que fazer se o iFood negar a contestação | 04 |
| 10 | Como cadastrar o custo dos pratos (rápido e guiado) | 05 |
| 11 | Como ler o semáforo e usar o simulador de preço | 05 |
| 12 | Como ligar e desligar os avisos (celular e WhatsApp) | 06 |
| 13 | Teste grátis, planos, pagamento e garantia | 07 |
| 14 | Como instalar a Audry no celular (Android e iPhone) | 08 |
| 15 | Seus dados: o que a Audry guarda, segurança e como excluir a conta (LGPD) | 01 e transversal |

3. **Ajuda dentro do app:**
   - cada tela tem um ícone "?" que abre o artigo daquela tela;
   - cada estado vazio ou de erro leva um link para o artigo que resolve o problema.
4. **Busca** por palavra ("repasse", "cupom", "instalar").
5. **Manual vivo:** toda funcionalidade nova ou alterada só é dada como pronta com o artigo criado ou atualizado. Isso entra na definição de pronto de cada bloco.
6. **Formatos:**
   - página pública `ajuda.dominio`, que também serve de SEO e de prova para quem ainda não assinou;
   - a mesma página dentro do PWA, disponível offline;
   - PDF "Guia rápido" de 2 páginas para enviar no WhatsApp de boas-vindas.

## Dados e fontes
Os artigos ficam em Markdown no repositório, em `docs/manual/`, com um arquivo por artigo e as imagens em `docs/manual/img/`. A versão publicada é gerada a partir deles.

## Execução por camada
- **Front-end:**
  - site estático da ajuda, gerado dos Markdown (ex.: Astro Starlight ou VitePress) no Cloudflare Pages;
  - componente `HelpLink` em cada tela, apontando para o artigo.
- **Back-end:** nada obrigatório. Uma métrica opcional conta "este artigo ajudou? sim/não".
- **Banco de dados:** nada obrigatório. A opcional é `help_feedback` (artigo, útil e data, sem dados pessoais).
- **Segurança:**
  - prints do manual sempre com dados fictícios (Hamburgueria do Bairro, valores de exemplo);
  - nunca com dados de cliente real.

## Critérios de aceite
- [ ] Os 15 artigos estão publicados antes do primeiro cliente pagante.
- [ ] Toda tela do app tem "?" apontando para o artigo certo.
- [ ] Uma pessoa que nunca viu a Audry consegue, só com o manual, exportar o relatório e ver o primeiro achado em menos de 10 minutos (teste com 3 donos reais).
- [ ] Os prints não têm nenhum dado real.

## Fora do escopo
Vídeos longos, chat ao vivo e base de conhecimento com IA (ela entra no bloco 10, que usa o próprio manual como fonte).
