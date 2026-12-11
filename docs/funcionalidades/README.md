# Funcionalidades do Audry, por bloco

Cada bloco é uma parte do sistema que pode ser planejada, construída e testada sozinha. Todos os arquivos de bloco seguem as mesmas seções:

1. **Objetivo**: que problema do dono o bloco resolve.
2. **Regras de negócio**: o que precisa ser verdade.
3. **Dados e fontes**: de onde vem cada informação.
4. **Telas**: os quadros correspondentes no [protótipo](https://claude.ai/artifact/XmkGhtXGHfgWmqT1R1yjt3).
5. **Execução por camada**: o que cabe a cada skill (front-end, back-end, banco de dados e segurança).
6. **Critérios de aceite**: como saber que o bloco está pronto.
7. **Fora do escopo**.

## Mapa dos blocos

| # | Bloco | Fase | Depende de |
|---|---|---|---|
| 01 | [Conta, loja e configuração](01-conta-e-loja.md) | MVP | nenhum |
| 02 | [Entrada de dados: relatório, e-mail e API do iFood](02-entrada-de-dados.md) | MVP | 01 |
| 03 | [Auditoria e achados](03-auditoria-e-achados.md) | MVP | 02 |
| 04 | [Recuperação guiada](04-recuperacao.md) | MVP | 03 |
| 05 | [Lucro de verdade e simulador de preço](05-lucro-e-precos.md) | MVP enxuto | 02 |
| 06 | [Avisos: push, WhatsApp e e-mail](06-avisos.md) | Logo após o MVP | 03 |
| 07 | [Assinatura, teste grátis e planos](07-assinatura-e-planos.md) | MVP (antes de cobrar) | 01 |
| 08 | [PWA: app no celular](08-pwa.md) | MVP | 01 |
| 09 | [Piloto automático](09-piloto-automatico.md) | Após API homologada | 02, 03 e 06 |
| 10 | [Assistente com IA](10-assistente-ia.md) | Futuro | todos |
| 11 | [Manual do usuário e central de ajuda](11-manual-do-usuario.md) | MVP (antes de cobrar), contínuo | cada bloco |

Documento transversal: [Modelo de dados](modelo-de-dados.md).

## Ordem sugerida de construção

```
01 Conta ─┬─> 02 Entrada (upload primeiro) ─┬─> 03 Auditoria ─> 04 Recuperação
          │                                 └─> 05 Lucro
          ├─> 08 PWA (casca e instalação, em paralelo)
          └─> 07 Assinatura (antes do primeiro cliente pagante)
06 Avisos ─> 09 Piloto automático (quando a API do iFood estiver homologada) ─> 10 IA
```

**Definição de pronto de qualquer bloco:** testes passando, revisão de segurança feita e artigo do manual (bloco 11) criado ou atualizado.

O MVP começa pelo **upload do relatório**, que traz as mesmas colunas da API. A homologação do módulo Financeiro do iFood corre em paralelo e, quando sair, ativa a conexão automática (bloco 02) e o piloto automático (bloco 09).

## Skills de execução

As skills ficam em `.claude/skills/<nome>/SKILL.md`. Cada uma tem uma seção 0 com a adaptação ao Audry; em conflito, vale a regra mais restritiva (a skill `seguranca` prevalece).

| Skill | Usada para |
|---|---|
| `frontend` | Telas React, PWA, acessibilidade e tokens de marca |
| `backend` | Workers, rotas Hono, jobs, integrações e regras em `packages/auditoria` |
| `database` | Migrações SQL, RLS, índices e seeds no Supabase |
| `seguranca` | Revisão de segredos, LGPD, RLS, OAuth do iFood e validação de entrada |
