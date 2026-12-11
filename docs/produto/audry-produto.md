# Audry: funcionalidades e app (PWA)

> Audry é a auditora de bolso do dono de delivery. Ela confere o repasse, acha o dinheiro que sumiu, ajuda a recuperar e mostra quanto sobra de verdade em cada prato e em cada canal.

Público: donos de marmitaria, hamburgueria, açaí e lanchonete, que usam quase só o celular e não têm tempo nem paciência para planilha. Regra de ouro: **cada tela responde a uma pergunta e tem um único botão principal.**

## 1. Funcionalidades

### Módulo 1: Achar o dinheiro (auditoria) · MVP
| Funcionalidade | O que o dono vê | De onde vêm os dados |
|---|---|---|
| Conectar a loja | 3 opções: vincular o iFood (código), enviar o relatório ou encaminhar o e-mail do relatório para a Audry | API do iFood ou relatório exportado |
| "Audry achou R$ X" | Um número grande na tela inicial: quanto o iFood ficou devendo no mês | Repasse que deveria vir × repasse que veio |
| Achados | Lista em linguagem simples ("Cobraram 27% em vez de 23% em 14 pedidos"), cada achado com valor e situação | Regras sobre os lançamentos de cada pedido |
| Repasse da semana | Toda semana: "Seu repasse chegou. Veio certo" ou "Faltaram R$ 487" | Repasses semanais |

Regras de achado no MVP (cada uma depende de o dado existir; ver a seção 3):
1. Repasse pago diferente do repasse apurado.
2. Comissão acima do plano contratado (o dono informa o plano no cadastro).
3. Desconto pago pela loja fora das campanhas que o dono cadastrou no Audry (a API não diz quem ativou).
4. Lançamento duplicado (estorno ou ajuste descontado duas vezes).
5. Cancelamento depois da entrega.
6. Pedido concluído que não apareceu em nenhum repasse.

### Módulo 2: Recuperar · MVP
- **Passo a passo guiado** em 3 toques: copiar a mensagem pronta, abrir o chat do iFood e colar o protocolo.
- **Planilha de provas** gerada automaticamente, com os pedidos, as datas e os valores.
- **Acompanhamento:** a Audry confere os repasses seguintes e avisa: "Os R$ 612 voltaram!"
- **Placar de recuperação:** "Você já recuperou R$ 2.340 com a Audry." É o argumento para continuar pagando.

### Módulo 3: Lucro de verdade · MVP enxuto
- **Cadastro rápido de produto:** nome, preço e custo. Quem não sabe o custo usa o modo guiado: ingredientes com quantidade e preço de compra, mais a embalagem.
- **Semáforo por produto e canal:** verde (bom), amarelo (apertado), vermelho (prejuízo).
- **Simulador de preço:** o dono arrasta o preço e vê o lucro mudar em cada canal na hora.
- **Fechamento do dia** para WhatsApp e balcão: quanto vendeu e por qual forma de pagamento, em 30 segundos.

### Módulo 4: Avisos · logo depois do MVP
- Notificação no celular quando cair o repasse ou surgir um achado.
- Resumo semanal no WhatsApp.

### Fica para depois
99Food e Keeta (só por upload), várias lojas por conta, prova de entrega para motoboy próprio e contador com acesso.

### Planos
A proposta atual é teste grátis de 15 dias sem cartão, depois os planos Grátis (limitado), Essencial (R$ 59) e Pro (R$ 99). Os detalhes estão em [docs/funcionalidades/07-assinatura-e-planos.md](../funcionalidades/07-assinatura-e-planos.md).

## 2. Audry no celular: PWA

PWA é um site que se instala como aplicativo: ganha ícone na tela inicial, abre em tela cheia, funciona sem internet para consultas e manda notificações. Não precisa de Play Store nem de App Store.

**Como o dono instala**
- **Android (Chrome):** aparece o botão "Instalar a Audry" dentro do próprio app.
- **iPhone (Safari):** uma tela mostra os passos: tocar em Compartilhar e depois em "Adicionar à Tela de Início". No iPhone, as notificações só funcionam depois de instalar (iOS 16.4 ou superior).

**Peças técnicas**
| Peça | Para quê |
|---|---|
| `manifest.webmanifest` | Nome "Audry", ícones de 192 e 512 px (e versão maskable), cor do tema, `display: standalone` e atalhos ("Ver achados", "Simular preço") |
| Service worker | Abre na hora e mostra os últimos números mesmo sem internet |
| Web Push (VAPID) | Avisos de repasse e de achado |
| Web Share Target (Android) | O dono baixa o relatório do iFood e toca em Compartilhar → Audry, sem procurar arquivo |
| E-mail de entrada (ex.: relatorio@[domínio]) | O dono encaminha o e-mail do iFood e a Audry lê o anexo. É o caminho mais simples no celular até a API estar homologada |

**Stack e hospedagem:** ver [docs/decisoes/ADR-001-banco-e-hospedagem.md](../decisoes/ADR-001-banco-e-hospedagem.md).

**Se um dia for preciso estar na Play Store:** dá para empacotar o próprio PWA como TWA, sem reescrever nada. Para a App Store, o caminho seria o Capacitor.

## 3. Garantia de dados
Antes de vender cada achado, precisamos ter certeza de que o dado existe na API ou no relatório exportado. O mapeamento campo a campo está na seção "Verificação da API" (abaixo). Achado sem dado confirmado não entra no MVP.

## 4. Verificação da API do iFood (11/12/2026)

**Fontes:**
- coleções Postman oficiais do iFood espelhadas no GitHub;
- código de integradores homologados (Flowfoods, Prainha e outros);
- documentação de limitações do Reportei.

O portal developer.ifood.com.br fica atrás de uma verificação anti-robô e não foi acessado. **Tudo precisa ser confirmado no sandbox depois que o módulo Financeiro for liberado.**

| Funcionalidade do Audry | Situação | Como |
|---|---|---|
| Detalhar o repasse pedido a pedido | ✅ Disponível | `GET /financial/v2.1/merchants/{id}/sales` traz o bloco `billing`, com `gmv`, `commission`, `commissionRate`, `acquirerFee`, `deliveryFee`, `benefitIfood`, `benefitMerchant`, `totalDebit`, `totalCredit` e `expectedTransferDate`. Na v3 há `/sales`, com `benefits[].sponsorships[]`, e `/financial-events`, com `hasTransferImpact` |
| Previsto × pago | ✅ Disponível | `GET /financial/v3.0/merchants/{id}/settlements` traz `closingItems[]` com `amount`, `status` e `paymentDate`. `/anticipations` traz a taxa de antecipação |
| Relatório mensal completo | ✅ Disponível | `/reconciliation?competence=AAAA-MM` devolve um CSV.gz com as mesmas colunas do arquivo exportado no Portal |
| Ajustes, estornos e cancelamentos | ✅ Disponível | `/salesAdjustments`, `/cancellations` (código, motivo, `liability` e valor) e `/chargeCancellations` |
| Avaliações por pedido | ✅ Disponível | `GET /review/v2.0/merchants/{id}/reviews` |
| "Cobraram acima do plano" | ⚠️ Parcial | A API mostra a taxa cobrada em cada pedido, mas **não o plano contratado**. O dono informa o plano no cadastro, com um print do Portal |
| "Promoção que você não ativou" | ⚠️ Parcial | A API diz **quanto** de cada desconto a loja pagou, mas não **quem ativou**. Achado reescrito para "desconto pago pela loja fora das campanhas cadastradas no Audry" |
| Itens de cada pedido (lucro por produto) | ⚠️ Só daqui para frente | Os itens vêm de `GET /order/v1.0/orders/{id}`, só para pedidos recebidos depois da conexão. Para o histórico, usar o Relatório de Pedidos exportado |
| Contestação automática | ❌ Não existe | A contestação é feita no Portal. Por isso o Audry **prepara** a reclamação e o dono envia |
| Confirmar que o código de entrega foi validado | ❌ Não existe | Fica fora do MVP |

**Homologação do módulo Financeiro:**
- exige um chamado próprio no iFood, com reunião, questionário e vídeo;
- sem essa liberação, a API responde 403;
- cada loja precisa autorizar o app.

**Pontos que só o sandbox vai responder:** quantos meses de histórico a API devolve e quais são os limites de requisição do módulo Financeiro.

**Impacto no plano:** o núcleo que se vende (achar diferença no repasse, mostrar para onde foi o dinheiro e calcular o lucro por canal) é suportado pela API. O MVP começa pelo upload ou encaminhamento do relatório, que traz as mesmas colunas, enquanto a homologação do Financeiro anda em paralelo.

## 5. Roadmap: assistente com IA (anotado em 11/12/2026, fica para depois do MVP)

A ideia é que o dono pergunte qualquer coisa à Audry em linguagem natural, no app ou no WhatsApp. Exemplos:
- "Quanto sobrou ontem?"
- "Por que o repasse veio menor?"
- "Vale a pena fazer cupom no fim de semana?"

O assistente responde com os dados da loja e pode chamar as mesmas ações do app, como abrir um achado, simular um preço ou preparar a reclamação.

Para isso funcionar depois, o MVP já deve guardar os dados num formato fácil de consultar. Cada pedido, repasse, achado e custo precisa ficar registrado com data e canal.

## 6. Cenário "piloto automático": o dono não faz nada, só conectou a API

**Premissa:** depois de digitar o código uma vez no Portal do Parceiro, o dono nunca mais abre o app. Mesmo assim, ele precisa sentir valor todo mês, senão cancela.

### O que a Audry faz sozinha
| Quando | O que acontece | Por onde chega |
|---|---|---|
| Todo dia | Puxa vendas, ajustes, cancelamentos e repasses previstos e roda as regras de achado | Nada é enviado; tudo fica pronto |
| No dia do repasse | Confere o previsto contra o pago. Se veio certo: "Repasse de R$ 8.940 caiu certinho ✔". Se faltou: aviso com o valor | WhatsApp e notificação no celular |
| Quando surge um achado | Monta sozinha o dossiê com a mensagem pronta, a planilha de pedidos e o prazo para contestar | WhatsApp com um botão "Contestar" |
| Toda segunda | Resumo de 3 linhas: quanto vendeu, quanto sobrou e o que precisa de atenção | WhatsApp |
| Todo mês | Relatório "Seu mês em 1 página", com o dinheiro achado, o recuperado e o lucro por canal | E-mail em PDF e WhatsApp |
| Prazo perto de vencer | "Faltam 5 dias para contestar R$ 612" | WhatsApp |

### O que falta quando o dono não informa nada, e como a Audry estima
| Dado que falta | Estimativa automática | Como aparece na tela |
|---|---|---|
| Plano contratado | Usa a taxa de comissão que mais se repete nos pedidos como plano base. Os pedidos fora desse padrão viram suspeita | "Plano estimado: 23%. Está certo?" |
| Promoções que o dono ativou | Nos primeiros 30 dias, aprende os descontos recorrentes e trata como campanha da loja. Só desconto novo ou fora do padrão vira achado | O achado vem marcado como "provável" até o dono confirmar |
| Custo de cada prato | Usa um custo médio por tipo de cardápio, de 30% a 35% do preço, com a etiqueta "estimado" | "Lucro estimado. Informe o custo real para ter certeza" |
| Itens do histórico | Só vale para os pedidos que chegarem depois da conexão | O lucro por prato começa a aparecer depois de cerca de 2 semanas |

### O limite: a contestação ainda exige um toque do dono
A API não permite contestar, e isso só pode ser feito no Portal. Há três níveis possíveis:
1. **MVP:** o dono toca em "Contestar" no WhatsApp, a mensagem já vem copiada e o link abre o Portal. São cerca de 2 minutos.
2. **Contestação assistida:** o dono adiciona a equipe da Audry como usuário colaborador da loja no Portal, e a equipe contesta por ele.
   - **A verificar:** se o Portal permite criar usuário com acesso restrito e se os termos do iFood permitem isso.
   - **Nunca** pedir a senha do dono.
3. **Futuro:** o assistente com IA conduz a contestação por conversa, se o iFood abrir algum canal para isso.

### Proteção contra cancelamento de quem paga e não usa
- O resumo semanal sempre diz quanto a Audry protegeu: "Conferi 312 pedidos e 2 repasses. Tudo certo." Mesmo sem achado, o dono vê que o trabalho foi feito.
- Se ficar 21 dias sem abrir o app e houver achado aberto, a Audry avisa: "Você tem R$ 1.150 parados esperando um toque."
- Os achados que vencem sem contestação entram no relatório do mês como "dinheiro que ficou na mesa". Isso mede o valor e motiva o próximo mês.
