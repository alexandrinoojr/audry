# Bloco 04 · Recuperação guiada

## Objetivo
Fazer o dono pedir o dinheiro de volta em menos de 2 minutos e mostrar quando o dinheiro voltou.

## Regras de negócio
1. A API do iFood **não** permite contestar, então a contestação acontece no Portal do Parceiro. A Audry prepara tudo e o dono envia.
2. O fluxo tem 3 passos:
   - **Passo 1:** copiar a mensagem pronta, gerada a partir do achado.
   - **Passo 2:** abrir o Portal (Ajuda → Financeiro) e anexar a planilha de provas.
   - **Passo 3:** colar o número do protocolo.
3. **Planilha de provas:** gerada em XLSX com os pedidos, as datas, os valores e o motivo. Os valores são protegidos contra CSV injection.
4. Com o protocolo informado, a situação do achado muda para **contestado**. Nos repasses seguintes, a Audry procura um crédito compatível (valor e pedido):
   - se encontrar, o achado vira **recuperado** e a Audry avisa: "Os R$ 612 voltaram!";
   - se não houver crédito em 30 dias, a Audry pergunta: "O iFood respondeu? Negaram / Ainda aguardando".
5. O **placar** soma tudo o que voltou: "Você já recuperou R$ 2.340 com a Audry".

## Telas
- **Celular:** `Recuperar` (3 passos e a tela de concluído).
- **Web:** `Web 2` (passos abaixo do detalhe do achado).

## Execução por camada
- **Front-end:**
  - passos com estado salvo, para o dono poder sair e voltar;
  - botão "Copiar" com confirmação;
  - link para o Portal;
  - campo do protocolo.
- **Back-end:**
  - geração da mensagem e da planilha, com o arquivo no Storage por URL assinada de curta duração;
  - job que concilia os créditos recebidos com os achados contestados.
- **Banco de dados:** `disputes` (achado, protocolo, datas e situação) e `recoveries` (crédito vinculado e valor).
- **Segurança:** as URLs da planilha expiram rápido, e a planilha não contém dados pessoais do cliente final.

## Critérios de aceite
- [ ] Do achado até "Pronto, enviei" em até 4 toques.
- [ ] Um crédito compatível muda o achado para recuperado sozinho e dispara o aviso (bloco 06).
- [ ] O placar soma só os valores confirmados como recuperados.

## Fora do escopo
Contestar automaticamente no Portal (proibido) e a contestação assistida por colaborador, descrita no bloco 09.
