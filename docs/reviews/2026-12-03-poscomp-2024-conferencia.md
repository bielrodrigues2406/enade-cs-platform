# Conferência independente do POSCOMP 2024

Data: 03/12/2026. Conferente: Claude (`claude-review-poscomp-2024`, harness `claude-code`). Extração e explicações do Antigravity (`antigravity` e `antigravity-explain-01`, harness `antigravity`), entregues no #80.

Arquivo: [`data/agent-reviews/held/poscomp-2024-exam.json`](../../data/agent-reviews/held/poscomp-2024-exam.json). Fica em `held/` até o `POS-IMP1`: ver [retenção fora do deploy](#retenção-fora-do-deploy).

Nada aqui é revisão humana.

## Resultado

| Item | Resultado |
| --- | --- |
| Fidelidade | 68 de 68 aprovadas. Q2 e Q17 são anuladas e ficam fora. |
| Letra do gabarito | Igual nas três leituras: gabarito definitivo da SBC lido pelo conferente, leitura do extrator do #75 (pacotes) e arquivo do explicador. |
| Recortes | Mesmos SHA-256 no manifesto (`6a69a055…`), nos pacotes e no arquivo do explicador. Prova com o SHA do catálogo (`d0f8a4b2…`). |
| Explicações | 66 aceitas e 2 recusadas (Q20 e Q31). As recusadas saem sem explicação até nova rodada (D11). |
| Área e assunto | As 68 propostas do explicador foram mantidas. |
| Notas ao estudante | 9: Q7, Q31, Q37, Q43, Q44, Q45, Q46, Q50 e Q67. As de Q37, Q43 e Q45 vieram do `keyConcern` do explicador, e os três alertas procediam. |
| Sugestões sem recusa | Q19, Q43 e Q51, em `explanationNote`. |

**Como foi conferido:**
- cada recorte WebP foi lido inteiro: enunciado, figuras, código, fórmulas e as cinco alternativas;
- cada letra foi resolvida de novo, com as contas refeitas: sistemas e determinantes, contagem, limites, tabelas-verdade, o circuito de Q18, as 16 combinações de Q31 e o SQL de Q51;
- toda frase das explicações foi conferida, inclusive o que dizem das alternativas erradas.

Um script do conferente cruza letra, recortes e limites do publicador antes de gravar o arquivo: 400 caracteres na nota, 60 no assunto, 80 a 220 palavras na explicação.

**Classificação.** Q18 (circuito combinacional) fica em Arquitetura de computadores, embora esteja no bloco de Matemática. Bloco e área são coisas diferentes. Q63 e Q64 (processamento de imagens) ficam em Computação gráfica, a área mais próxima entre as 18.

## Explicações recusadas

| Questão | Motivo |
| --- | --- |
| Q20 | Três das cinco somas por linha estão erradas: a 2ª linha soma 1317 (não 1297), a 3ª 1259 (não 1256) e a 4ª 1271 (não 1294). Total (5362) e média (67,025) certos, mas quem refaz a conta linha a linha não chega aos números do texto. |
| Q31 | A justificativa de E é falsa. E vale 0 em 11 e é um produto de somas válido para F; só perde por não ser mínima (9 literais contra 8 de A). A frase sobre B também não confere: B zera m(10), m(13) e m(14), não m(8) nem m(4). |

## O que melhorar nas explicações

O lote é bom: conceito primeiro, alternativa certa justificada, erradas comentadas, e nenhuma divergência de gabarito. Os defeitos seguem dois padrões:

1. **Conta que o estudante refaz precisa fechar em cada passo (Q20).** Total certo com parciais errados passa por leitura e falha para quem confere. Para o 2022, a regra das questões geradas (GEN-1) resolve: executar contas, SQL e código antes de escrever e registrar o que foi executado.
2. **Erradas: dizer o erro real, não um erro plausível.**
   - Q31: E está "errada" por não ser mínima, não por representar outra função.
   - Q19: D e E não correspondem a "incluir os 65"; isso dá 37,5%.
   - Q51: 4 tuplas é o resultado do LEFT OUTER JOIN e 6 o do FULL OUTER JOIN, as confusões mais prováveis.
   - Q43: E falha por admitir valores acima de 10 e excluir os abaixo, não por ser "impossível".

   O estudante que errou procura exatamente essa frase.

O `keyConcern` funcionou: os três alertas procediam e viraram nota ao estudante. A conferência acrescentou seis notas:
- Q7: sentido do limite;
- Q31: E também representa a função;
- Q44: o desperdício interno não favorece blocos de 2.048 bytes;
- Q46: declaração de variável junto com a estrutura;
- Q50: ciclo e caminho fechado;
- Q67: nome do DNS.

## Descrições das figuras (Q18, Q32 e Q35)

As três descrições existem dentro da transcrição, como `[Figura: …]` no `prompt` do relatório (`data/question-reports/poscomp-2024-exam.json`). Conferidas contra as imagens, estão corretas:
- Q18: portas e ligações;
- Q32: as oito transições;
- Q35: as três classes, a herança e a agregação.

Dois ajustes:

1. **Q18 descreve e resolve.** As saídas intermediárias (`saída A·B`, `saída A·B + B`, `saída ¬B`) já são o primeiro passo da resolução. A descrição deve dar só as portas e as ligações.
2. **Origem misturada.** A transcrição é texto da prova extraído do PDF, e a interface a apresenta assim. A descrição da figura é texto escrito por agente. No mesmo campo, a interface rotula como transcrição algo que é nosso, o que vai contra a fidelidade e a identificação do que é nosso (ADR-017, salvaguardas 3 e 6).

**Proposta `A11Y-FIG1`:** descrição de figura como campo próprio.
- No relatório e no publicador, por recorte.
- Conferida como a explicação.
- Exibida como descrição da imagem para leitor de tela (`aria-describedby` ou bloco recolhível) e identificada como nossa.
- Vale também para o ENADE, que hoje não tem descrição de figura em nenhum relatório.

## Retenção fora do deploy

O `bootstrap-content` do deploy (DEP-2) publica toda conferência do nível de cima de `data/agent-reviews/`. Ele busca prova e gabarito só em `data/official-sources.json`. Com este arquivo no nível de cima, aconteceria uma de duas coisas:
- a carga de conteúdo pararia ao iniciar o contêiner, com "Documento fora do catálogo";
- ou, depois de ajustado o catálogo, publicaria o POSCOMP antes das salvaguardas do ADR-017.

Por isso:
- o arquivo fica em `held/`;
- o `PROCESS.md` manda para lá as conferências de famílias fora do catálogo do Inep;
- `tests/agent-reviews.test.ts` falha se uma delas aparecer no nível de cima. O teste foi conferido copiando o arquivo para lá.

O `review-packets.mjs` passou a ler todos os catálogos (`allCatalogDocuments`). Antes, ele recusava a prova do POSCOMP como "fora do catálogo".

## Próximos passos

**Antigravity:**
1. Refazer as explicações de Q20 e Q31 numa nova versão do arquivo de explicações, com a conta executada. O Claude confere de novo só esses dois itens.
2. Opcional, na mesma rodada: Q19, Q43 e Q51, conforme as `explanationNote`.
3. Descrição de Q18 só com a topologia.
4. No POSCOMP 2022: contas executadas, erradas com o erro real e descrições de figura sem resolução.

**Codex (`POS-IMP1`)**, para publicar o 2024:
1. fazer o `bootstrap-content` ler o catálogo da família;
2. registrar a finalidade do gabarito, se o PDF não se declarar definitivo (`data/answer-key-finality.json`);
3. mover o arquivo de `held/` para o nível de cima;
4. ajustar o teste.

Ligar o POSCOMP em `EXAM_FAMILIES` continua dependendo das salvaguardas do ADR-017.
