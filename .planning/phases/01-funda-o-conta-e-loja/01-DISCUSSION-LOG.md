# Phase 1: Fundação + Conta e loja - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-11
**Phase:** 1-Fundação + Conta e loja
**Areas discussed:** Passos do cadastro, Plano do iFood, Ambientes e infra, Entrada e pós-cadastro (com a landing de vendas)

---

## Passos do cadastro

| Option | Description | Selected |
|--------|-------------|----------|
| Loja → Plano → Promoções | Conectar dados vira cartão do Início na fase 2 | ✓ |
| Conectar → Plano → Promoções | Igual ao protótipo, "Conectar" em breve | |

| Option | Description | Selected |
|--------|-------------|----------|
| Tipo, valor e período | Dá à regra 3 o necessário | ✓ |
| Só os tipos que usa | Mais rápido, menos preciso | |

| Option | Description | Selected |
|--------|-------------|----------|
| Sim, "Faço depois" | Plano a confirmar, completa em Minha loja | ✓ |
| Não, obrigatórios | | |

| Option | Description | Selected |
|--------|-------------|----------|
| iFood fixo + outros opcionais | | |
| Todos opcionais | | ✓ |

**Notes:** com todos opcionais, o Claude define o mínimo de 1 canal marcado (validação).

---

## Plano do iFood

| Option | Description | Selected |
|--------|-------------|----------|
| Preenche o valor de referência | Editável, "Confira no seu contrato" | ✓ |
| Campo vazio | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Só a comissão | Taxa real vem dos lançamentos | ✓ |
| Comissão e taxa | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Faz depois + artigo 2 | Print chega na fase 2 | ✓ |
| Esconder até a fase 2 | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Histórico com "vale a partir de" | Regra 2 usa o plano vigente na data | ✓ |
| Só o plano atual | | |

---

## Ambientes e infra

| Option | Description | Selected |
|--------|-------------|----------|
| GitHub + Actions | | ✓ |
| GitLab CI | | |
| Sem remoto por enquanto | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Deploy em dev | Necessário para provar o login no celular | ✓ |
| Só local | | |

| Option | Description | Selected |
|--------|-------------|----------|
| *.workers.dev por ora | Domínio próprio antes da produção | ✓ |
| Já tenho domínio | | |
| Vou registrar agora | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Tenho ou instalo Docker | Supabase local igual à CI | ✓ |
| Não quero Docker | | |

---

## Entrada e pós-cadastro

| Option | Description | Selected |
|--------|-------------|----------|
| Mascote + promessa + 2 botões | | |
| Só os 2 botões | | |

**User's choice (texto livre):** o site terá uma landing page de vendas bem completa, apresentando o produto com prints reais e interativos das telas, para o usuário criar familiaridade e para vender de fato o app, com o botão de cadastrar ou entrar no canto superior direito.

| Option | Description | Selected |
|--------|-------------|----------|
| Nova fase antes do lançamento | Fase 1 com página mínima | |
| Landing completa já na fase 1 | Imagens do protótipo, troca depois | ✓ |

| Option | Description | Selected |
|--------|-------------|----------|
| Site estático separado | apps/site, junto da ajuda | ✓ |
| Dentro do PWA | | |
| Decidir na fase da landing | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Mostrar preços com teste grátis em destaque | Valores em arquivo de conteúdo | ✓ |
| Só "teste grátis" | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Demo clicável com dados fictícios | | |
| Imagens com destaques | | |

**User's choice (texto livre):** animações de como as telas funcionam (ex.: o saldo positivo); não é uma demo, e sim HTML com animações de como o sistema deve funcionar.

| Option | Description | Selected |
|--------|-------------|----------|
| Claude rascunha, dono aprova | | ✓ |
| Dono manda os textos | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Início com o próximo passo | Estado vazio + "Enviar relatório (em breve)" | ✓ |
| Tela de conclusão | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Celular primeiro + web responsiva | | ✓ |
| Só celular agora | | |

| Option | Description | Selected |
|--------|-------------|----------|
| SMTP do Supabase em dev | SMTP próprio antes do lançamento | ✓ |
| SMTP próprio já na fase 1 | | |

---

## Claude's Discretion

- Framework do `apps/site` (sugestão: Astro) e compartilhamento dos tokens do tema café.
- Nomes exatos das rotas de configuração da loja.
- Ferramenta de lint e format.
- Divisão da fase em plans e waves.
- Mínimo de 1 canal marcado no passo 1.

## Deferred Ideas

- Troca das animações pelas telas reais (SITE-05, fase 9).
- Domínio próprio e SMTP de produção antes do lançamento.
- Confirmar em fonte oficial a comissão de referência de cada plano do iFood.

**Escopo alterado nesta discussão:** a landing completa entrou na fase 1 (SITE-01..04), e a SITE-05 entrou na fase 9; o REQUIREMENTS.md e o ROADMAP.md foram atualizados no commit `c170fa3`.
