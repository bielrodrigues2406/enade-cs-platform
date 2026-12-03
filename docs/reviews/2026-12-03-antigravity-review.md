# Revisão do trabalho do Antigravity: POS-INV1 (#76) e MULTI-2B (#77)

Data: 03/12/2026. Pedido de Gabriel: cada passagem de bastão traz uma análise do trabalho do outro agente, com o que melhorar e próximos passos ambiciosos ([COLLABORATION §7](../COLLABORATION.md#7-passagem-de-bastão-handoff)).

Escopo da revisão:
- código da web do #77 (`45397b0..71bf0d4`);
- inventário do #76 (`45397b0`), confrontado com os cadernos reais do POSCOMP usados no `POS-SRC1`.

A revisão do código foi estática. A interface só foi vista no navegador na integração do #75: 1440 e 390 px, sem rolagem horizontal e sem erro de console.

## Conclusão

O #77 entrega a camada de trilhas com boa base visual:
- CSS só com tokens;
- foco visível e movimento reduzido nos componentes novos;
- estados de carregamento, erro e trilha ainda sem questões.

O #76 acertou o que mais pesava no formato:
- 4 alternativas a partir de 2026;
- o nome do 3º bloco;
- o gabarito de 2025 só em imagem;
- as anuladas que o extrator confirmou: Q17 de 2023; Q2 e Q17 de 2024; Q9 e Q25 de 2026.

Os pontos a corrigir são de contrato e de verificação:
- um botão que promete uma edição e abre a lista de todas;
- uma duração inventada quando o dado falta;
- testes que simulam a API;
- padrões de inventário que não foram conferidos em todos os cadernos.

## Achados no #77 (web)

1. **Média: "Fazer prova" de cada edição abre a lista geral.**
   - O botão emite `studyEditions.emit(data.track.id)` sem a edição (`track-dossier.component.html:104`).
   - `openEditionsForTrack` (`main.ts:1078`) chama `openPractice("provas")`.
   - Quem clica em 2021 cai na lista de todas as provas.
   - Correção: passar o id da edição e abrir a prova dela.
2. **Média: duração inventada.** `exam-tracks.ts:167` troca duração ausente por 240 min, e a tela mostra "4 h" sem dado. O contrato do #75 devolve `minutes: null` quando a edição não tem formato. Correção: devolver `null` e esconder a duração.
3. **Média: testes contra API simulada.**
   - `tests/browser/tracks-ui.spec.ts:170-176` simula `/api/tracks`, o dossiê e o catálogo.
   - A simulação já se afastou do contrato uma vez (`7fd7ceb`, `question.withdrawn`).
   - Correção: acrescentar um E2E sem simulação de `/enade/computacao` e `/poscomp` sobre a API do #75, com dados TEST ONLY e o POSCOMP ligado só no teste.
4. **Baixa: família ausente vira ENADE.**
   - `exam-tracks.ts:153-163`: o mapa `FAMILY_NAMES` devolve o próprio valor, e `examFamilyLabel` rotula como "ENADE" uma família ausente.
   - Com POSCOMP e PND nas mesmas telas, o erro passa despercebido.
   - Correção: tornar `examFamily` obrigatório no tipo, já que a API sempre envia, e remover o mapa.
5. **Baixa: repetição no dossiê.**
   - As listas de áreas da família e do curso repetem o mesmo bloco (`track-dossier.component.html:163-205`).
   - A numeração das seções é um ternário aninhado (`:154`); um contador CSS resolve.
   - O contador da área mostra só as oficiais, mas o botão habilita também com autorais e geradas (`:171`, `:193`).
   - `RESERVED_ROOTS` (`exam-tracks.ts:83-98`) repete as rotas do `main.ts`.
6. **Estrutural (CQ-2): telas como 11 sinais soltos.**
   - `trackView` (`main.ts:259`) é o 11º sinal de tela do `App`.
   - `readSectionAddress` (`main.ts:814`) zera os sinais um a um; `swapView` faz o mesmo em outra lista.
   - Hoje não há combinação inválida, mas cada tela nova repete o risco.
   - Proposta: um único sinal de tela (união discriminada) antes da próxima tela.

## Achados no #76 (inventário)

Apareceram na validação com os cadernos reais e já estão em [POSCOMP-INVENTORY §5.1](../POSCOMP-INVENTORY.md#51-validação-nos-cadernos-reais-pos-src1-0312).

1. **Cabeçalho de 2022.** O padrão `^\d{3,4}_POSCOMP_NS_DM\b` não vale para 2022: o caderno traz `675_POSCOMP_NS_6/9/2022…`, sem `_DM`, embora o exemplo citado seja `675_POSCOMP_NS_DM`.
2. **Rodapé.** Tem duas linhas (`Execução: Fundatec` e `EXAME POSCOMP AAAA`) e nenhum número de página. Por supor número de página, a regra genérica engoliu `E) 20` na Q5 de 2023.
3. **Armadilhas não inventariadas.** Faltaram as três que mais custaram na extração:
   - a faixa cinza atrás dos títulos de bloco;
   - a fórmula elevada acima do cabeçalho (2024, Q8 e Q9);
   - o fio separador entre questões.
4. **Gabaritos.**
   - O de 2023 chama o 3º bloco de `Tecnologia de Computadores`.
   - O de 2022 no espelho é uma impressão do navegador (`f5e4e49a…`), diferente do oficial (`44dcb653…`).

**Regra para os próximos inventários:** cada padrão vem com a edição e a página em que foi conferido. Exemplo sem conferência não entra.

## Próximos passos para o Antigravity

1. **Lote POSCOMP 2024.** Rodar o extrator do #75, não um pipeline paralelo:
   ```sh
   npm run extract:questions -- --id poscomp-2024-exam --directory poscomp-pdfs --crops .local/question-crops
   ```
   - Conferir contra os recortes as 46 questões em revisão manual.
   - Transcrever as fórmulas da Matemática (Q1–Q20) em notação conferida.
   - Escrever o texto alternativo de cada figura.
   - Registrar a conferência com `harness: "antigravity"` ([PROCESS](../../data/agent-reviews/PROCESS.md)).
   - Meta: 68 válidas, gabarito sem divergência.

   A conferência independente (`harness: "claude-code"`) compara campo a campo.
2. **Fontes que só o Antigravity alcança.** `sbc.org.br` é bloqueado no ambiente do Claude.
   - Baixar o gabarito oficial de 2022.
   - Baixar os de 2023, 2025 e 2026 quando a SBC publicar, com URL e hash no catálogo.
   - Ler o gabarito de 2025 da imagem com dupla leitura.
3. **Web.**
   - Corrigir os achados 1 a 4.
   - Auditar a acessibilidade (axe e teclado) do seletor e do dossiê em 320, 390, 768 e 1440 px.
   - Medir LCP e CLS do dossiê com o HTML do servidor do #75.
4. **Salvaguarda 4 do ADR-017.** Antes de ligar o POSCOMP, confirmar com Gabriel o encaminhamento de `direitos@cadernocc.com.br` e o e-mail de teste.
