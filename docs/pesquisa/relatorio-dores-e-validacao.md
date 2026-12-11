# Dores reais no delivery: curadoria de comentários do YouTube

**Base coletada:** 221.120 comentários de 7.988 vídeos, a partir de 144 buscas que cobrem dono, cliente e entregador.
**Filtro automático:** 12.254 comentários com sinal de dor (11.352 sem os repetidos).
**Curadoria com IA:** 1.971 comentários lidos um a um, numa amostra com os mais curtidos e uma parte aleatória de cada tópico. Desses, **949 são dores reais**: 548 de donos, 275 de entregadores, 116 de clientes e 10 de autoria indefinida.

> Os números abaixo contam ocorrências **dentro da amostra curada**. Servem para comparar o peso de cada dor, não para estimar o tamanho do mercado.

## 1. Quem tem dor que um produto pode resolver

| Quem | Dores reais | Dá pra um SaaS resolver? |
|---|---:|---|
| **Dono** | 548 | **Sim, em boa parte.** É quem paga e quem tem os problemas operacionais e financeiros. |
| Entregador | 275 | Quase nunca. Ganho baixo, bloqueio de conta e segurança dependem das plataformas. |
| Cliente | 116 | Não. Reembolso, atendimento e qualidade da comida também dependem das plataformas. |

**Conclusão:** o cliente pagante é o **dono do delivery**. As dores de entregador e de cliente servem de contexto, mas não viram produto independente.

## 2. Ranking das dores dos donos

| # | Dor | Comentários de donos | Resolvível por software |
|---|---|---:|---|
| 1 | Suporte do app não resolve (robô, chamado parado) | 84 | Não diretamente |
| 2 | **Cancelamento e fraude que o dono paga** (cliente come e pede reembolso, cancelamento de madrugada) | 67 | Parcial: prova, contestação, histórico |
| 3 | **Comissão alta e custos escondidos** (27%, cupom bancado pelo lojista, comissão sobre o frete) | 66 | Parcial: dar visibilidade e reprecificar |
| 4 | Avaliação injusta | 51 | Pouco |
| 5 | Diversos (sistema travando, cardápio, operação sozinho) | 48 | Varia |
| 6 | **Precificação, CMV e lucro desconhecido** | 46 | **Sim (19) ou parcial (25)** |
| 7 | **Repasse errado, atrasado ou retido** ("vendi 1.500, recebi 335") | 45 | Parcial: conciliação e auditoria |
| 8 | Movimento fraco, loja sem vendas | 43 | Parcial |
| 9 | Atraso e tempo de entrega | 28 | Pouco |
| 10 | **Pedidos no WhatsApp viram bagunça no pico** | 10 | **Sim** |
| 11 | **Fluxo de caixa, planilha que quebra** | 10 | **Sim** |

### O padrão mais forte: o dono não sabe quanto ganha de verdade

Cinco dores formam um único problema: **234 das 548 dores de donos (43%)**.
- comissão alta e custos escondidos
- repasse errado, atrasado ou retido
- cancelamento e fraude que o dono paga
- precificação e CMV
- fluxo de caixa

Resumos de comentários reais:
- "Venda de 610 rendeu repasse de 315"
- "Promoções não pedidas descontadas do repasse: vendeu 1500, recebeu 335"
- "Torta de R$25 rende R$1,95 de repasse"
- "Pagamentos picados em vários tipos, difícil conciliar o repasse"
- "Repasses semanais do iFood vêm com valores faltando"
- "Não anota custos nem usa planilha, não sabe se tem lucro"
- "Frete grátis e descontos deixaram a marmita a R$13"
- "Cliente come e pede cancelamento, loja arca com prejuízo"

## 3. Oportunidades de produto (rápidas de lançar e vender)

### A) Auditor de repasse e lucro real do iFood (recomendada)
O dono importa o relatório financeiro do portal do parceiro (ou conecta pela API, se ela permitir). O sistema mostra, **pedido a pedido**:
- comissão, taxa de entrega e cupons que o lojista bancou;
- cancelamentos e estornos.

Com isso cruzado com o custo de cada prato, também mostra:
- **lucro real por produto e por canal**;
- **alertas** de promoção ativada sem autorização, repasse faltando e cancelamento suspeito;
- um **dossiê pronto para contestar** cada caso.
- Ataca 43% das dores dos donos, e é uma dor ligada diretamente a dinheiro.
- O MVP é enxuto: upload de CSV, motor de regras e painel. Dá para lançar em 2 a 4 semanas.
- Assinatura sugerida para testar: R$ 39 a R$ 149 por mês (ver validação). O argumento de venda é recuperar mais do que custa.

### B) Precificador de delivery por canal (porta de entrada)
Calculadora de ficha técnica que dá o preço certo em cada canal (iFood básico ou com entrega, 99Food, Keeta, WhatsApp). Considera embalagem, cupom e frete grátis.
- Dá para lançar em 1 semana.
- Serve de isca gratuita ou plano barato que leva o dono para o produto A.

### C) Organizador de pedidos do WhatsApp (descartada como primeira aposta)
A dor existe, mas o mercado já tem concorrentes (Anota Aí, Goomer, Saipos e outros). Há até reclamação de robô que atrapalha a conversa. É difícil se diferenciar rápido.

### Não recomendadas
Dores de entregador (ganho baixo, bloqueio de conta) e de cliente (reembolso negado, atendimento ruim). Têm muito volume e muito like, mas quem pode resolver são as plataformas, não uma ferramenta de terceiros.

## 4. O que falta validar antes de construir
1. **Concorrência do produto A:** mapear ferramentas que já fazem conciliação de repasse do iFood e o preço que cobram.
2. **Acesso aos dados:** ver o que o relatório exportável do portal do parceiro traz e se a API do iFood libera dados financeiros a terceiros.
3. **Disposição a pagar:** conversar com 10 a 15 donos (dá para achá-los nos próprios comentários e nos grupos do setor). Levar uma landing page com lista de espera e, se possível, oferecer uma auditoria gratuita do último mês.

## Limitações
- A coleta vem só de vídeos encontrados pelas buscas que montei, então outros recortes do setor podem ter ficado de fora.
- A IA leu uma amostra de cerca de 17% dos candidatos, não todos.
- O critério "resolvível" foi rígido: considerou só o que uma ferramenta de terceiros consegue fazer sozinha.
- O YouTube limitou as requisições, então a base parou em 221 mil comentários, e não nos 300 mil pedidos.

## Arquivos
- `data.db`: SQLite com todos os vídeos e comentários.
- `pains.csv`: os 12.254 candidatos do filtro automático.
- `curadoria_dores.csv`: as 949 dores reais classificadas pela IA, com resumo e texto original.
- `ranking.json`: ranking por código de dor, com exemplos.
- `scraper.py`, `filter_videos.py`, `analyze.py`, `aggregate.py`: o pipeline, que pode ser rodado de novo e continua de onde parou.

---

# Validação: 11/12/2026

Fontes: pesquisa web em páginas oficiais do iFood, sites de concorrentes e lojas de aplicativos.
- Abrimos as páginas e conferimos onde está marcado.
- O resto veio só de resumos de busca e precisa ser confirmado antes de qualquer decisão.

## A) Auditor de repasse e lucro real: **segue como aposta principal**

**Dados: viável sem depender do iFood**
- **Relatório de Conciliação** do Portal do Parceiro (Financeiro → Exportar). Vem por e-mail, um arquivo por mês, atualizado todo dia. Tem as colunas de que precisamos, pedido a pedido:
  - `PEDIDO_ASSOCIADO_IFOOD`, `TIPO_LANCAMENTO`, `DESCRICAO_LANCAMENTO`;
  - `VALOR`, `BASE_CALCULO`, `PERCENTUAL_TAXA`;
  - `RESPONSAVEL_TRANSACAO` (quem bancou a promoção), `MOTIVO_CANCELAMENTO`;
  - `IMPACTO_NO_REPASSE`, `DATA_REPASSE_ESPERADA`.
  - Fonte: blog oficial do iFood para parceiros. O formato (XLSX ou CSV) ainda precisa ser confirmado com um arquivo real.
- **Financial API v3 do iFood** (`/reconciliation`, `/settlements`, `/sales`...):
  - gratuita para empresas com CNPJ e atividade de tecnologia;
  - exige homologação (cerca de 1 semana, não confirmado);
  - cada loja autoriza a ferramenta com um código no Portal do Parceiro;
  - o arquivo da API tem a mesma estrutura do relatório exportado, então o mesmo leitor serve para os dois.
- **99Food e Keeta:** só por upload manual. Têm relatórios financeiros, mas não verificamos as colunas.

**Concorrência: há espaço, mas é estreito**

| Quem | O que faz | Limite |
|---|---|---|
| Relatório do próprio iFood | Exportação por pedido, grátis | Sem alertas, sem lucro, sem contestação ("exporte e acione o suporte") |
| Koncili | Conciliação nativa pedido a pedido, alerta divergências | Origem em e-commerce e lojas de volume; preço fechado; sem ficha técnica e sem contestação |
| Repediu | Módulo marketplace: repasse, taxas, cancelamentos | Foco em CRM e marketing; preço fechado |
| Alloy | Carteiras por canal, divergências | É um PDV completo; o dono precisa migrar |
| Saipos / Anota Aí | Lucro e CMV (Saipos a partir de cerca de R$ 240/mês) | **São do iFood**: não vão se posicionar como auditores contra ele |

Não encontramos nenhuma ferramenta barata, com preço público, independente e voltada ao pequeno dono que junte as três coisas:
1. alertas com regras explicadas (promoção não autorizada, valor faltando, cancelamento suspeito);
2. dossiê de contestação pronto;
3. lucro real por prato e por canal, sem trocar de PDV.

**Contexto a favor** (só resumos de busca, não verificado): a Senacon abriu processo contra iFood e Keeta por falta de transparência em taxas e repasses, e o Cade notificou o iFood.

**Riscos:**
- o iFood melhorar o próprio portal;
- Koncili ou Repediu descerem para o pequeno dono;
- o dono se contentar com o relatório gratuito.

O antídoto é mostrar o valor em dinheiro: "você perdeu R$ X este mês, e aqui está a contestação pronta".

**Posicionamento:**
- auditor **independente**, que roda **por cima de qualquer PDV**;
- funciona com iFood, 99Food e Keeta;
- preço público entre R$ 39 e R$ 79 por mês, ou uma parte do valor recuperado;
- onboarding em 5 minutos: o dono sobe o arquivo e vê o resultado.

## B) Precificador por canal: **funil de entrada, não o negócio principal**
- **Mercado lotado:**
  - apps para iPhone como o Precifica (de R$ 9,90 a R$ 24,90; já tem calculadora de delivery do iFood);
  - apps e planilhas de confeitaria (R$ 39 a R$ 99, pagos uma vez);
  - Sebrae e a calculadora do próprio iFood.
- **Lacuna:** um app Android ou web que calcule o preço para todos os canais (iFood básico e com entrega, 99Food, Keeta, cartão, Pix). Precisa tratar adicionais (açaí, por exemplo) e gerar a lista de preços para o WhatsApp.
- **Disposição a pagar baixa:** R$ 10 a R$ 25 por mês.
- **Uso recomendado:** uma **ferramenta grátis** que capta donos e alimenta a ficha técnica que o auditor A usa para calcular o lucro real. Distribuição pelos canais do YouTube de onde vieram os comentários.
- **Atenção às taxas:** fontes divergem (por exemplo, 17% ou 28% contra 12% + 3,2%). Confirmar na tabela oficial atual antes de colocar qualquer número no produto.

## C) Prova de entrega / anti-golpe: **deixar como módulo futuro**
- **O que já existe:** Saipos Entregador (GPS, provavelmente foto), Foody e o código de entrega da 99. Foto e GPS estão virando padrão.
- **Lacuna parcial:** nenhuma ferramenta junta dossiê de contestação, confirmação do cliente pelo WhatsApp e lista de bloqueio por loja.
- **Por que deixar para depois:** a dor é esporádica, o motoboy precisa adotar o app e a venda é mais lenta.

## Veredito
1. **Construir A**, o auditor de repasse. MVP de 2 a 4 semanas: upload do Relatório de Conciliação, regras de anomalia, painel "quanto você perdeu" e geração de contestação.
2. **Lançar B junto**, como isca gratuita (1 semana), reaproveitando a ficha técnica.
3. **Começar já a homologação da API do iFood**, em paralelo.

## Antes de escrever código
1. **Conseguir 2 ou 3 Relatórios de Conciliação reais**, anonimizados, de lojas diferentes, para fechar o formato e testar as regras.
2. **Conversar com 10 a 15 donos.**
   - Perguntas: quanto acha que perde por mês? Já tentou contestar? Pagaria R$ 49 para recuperar esse valor?
   - Oferta concreta: "auditoria grátis do seu último mês".
3. **Landing page com lista de espera**, para medir conversão antes de construir.
