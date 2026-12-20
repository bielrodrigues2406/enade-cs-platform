# Leitura estruturada das questões oficiais (LEIT-1, ADR-021)

Cada arquivo transcreve as objetivas de **uma prova** em blocos de texto puro, para ler a questão no celular sem ampliar o recorte da página. O contrato e as decisões estão na [ADR-021](../../docs/ADR-021-structured-question-reading.md), e o validador fica em `apps/api/src/question-reading.ts`. Nada daqui chega ao estudante sem a conferência de outro agente ([question-reading-reviews](../question-reading-reviews/README.md)).

## Formato

`data/question-readings/<prova>.json`, com o ID do catálogo:

```json
{
  "document": "enade-2021-bacharelado-exam",
  "examSha256": "<SHA-256 da prova no catálogo>",
  "extractor": "claude",
  "harness": "claude-code",
  "items": [
    {
      "key": "Q34",
      "blocks": [
        { "kind": "paragraph", "text": "O algoritmo de Dijkstra (...)" },
        { "kind": "figure", "image": 0, "alt": "Grafo dirigido com pesos (...)" },
        { "kind": "paragraph", "text": "Com base nas informações (...)" }
      ],
      "options": [
        { "letter": "A", "blocks": [{ "kind": "paragraph", "text": "A: 5 B: 6 C: 10 D: 0 E: 4 F: 1 G: -1" }] }
      ],
      "figures": [{ "page": 43, "box": { "x0": 131.5, "y0": 181.5, "x1": 434, "y1": 351 } }]
    }
  ]
}
```

- `extractor` e `harness` identificam quem transcreveu. A conferência precisa vir de outro agente, em outro harness.
- Os blocos são `paragraph`, `list`, `code`, `table`, `assertions` e `figure` (ADR-021 §2). As alternativas também são blocos, com as letras da questão publicada, na ordem.
- `figure.image` é o índice em `figures`. Cada figura listada aparece em algum bloco.
- Em `figures`, quem transcreve informa só a página e a caixa em pontos do PDF. O script abaixo completa nome, pixels, tamanho e SHA-256.

## Figuras e validação

```sh
npm run crop:readings -- --document enade-2021-bacharelado-exam [--sources .local/sources]
```

- Acha o PDF pelo `examSha256` em `.local/sources/<sha256>.pdf`, a pasta que `npm run import:sources` preenche, e confere o hash.
- Recorta `Q<n>-f<k>.webp`, a 300 DPI e em WebP sem perda, numa pasta ao lado de `data/question-reading-figures/<prova>/`.
- Arredonda cada caixa a duas casas antes do recorte, a precisão gravada no registro. Rodar de novo com o mesmo PDF gera os mesmos bytes.
- Valida o arquivo com o validador da publicação e só então troca a pasta de figuras e o arquivo, que ganha o registro de cada figura. A pasta anterior fica guardada até o arquivo ser trocado: um erro em qualquer etapa deixa os dois como estavam.
- Precisa de `pdftoppm` (poppler-utils) e de `convert` e `identify` (ImageMagick).

O teste `tests/question-reading-data.test.ts` repete a validação no CI e confere os bytes de cada figura. Depois de editar o arquivo à mão, rode o script de novo.

## Convenções de transcrição

- **A impressão manda.** Erros de digitação da prova ficam como impressos. Corrija só artefatos da extração que a página desmente, como maiúsculas perdidas no negrito da Calibri, ligaduras e espaços sobrepostos.
- **Ordem de leitura da página:** texto de apoio, figura, legenda, fonte, comando e alternativas, como impressos.
- **Parágrafo é bloco próprio.** A quebra de linha da coluna não é parágrafo. Fontes bibliográficas e legendas ("Figura 1 - ...") também são parágrafos próprios. Quebra de linha dentro do texto só onde a prova quebra (código, poema, endereço).
- **Afirmativas:** um bloco `assertions` com o rótulo impresso (`I`, `II`...), sem ponto. Na asserção-razão, `assertions` com I, `paragraph` com "PORQUE" e `assertions` com II.
- **Listas:** `list` para marcadores (•) e numeração impressa (1., 2.), sem o marcador no texto.
- **Código:** espaços, nunca tabulação, com a indentação e as colunas impressas. Números de linha entram quando o enunciado se refere a eles.
- **Figura:** recorte justo, sem a legenda nem o texto que já está nos blocos. O `alt` descreve o que a figura mostra (rótulos, valores, ligações) para quem não a vê, sem interpretar nem antecipar a resposta.
- **Tabela:** `table` quando a prova imprime uma tabela de texto. Um quadro apresentado como "Figura" pode ficar como figura, com o conteúdo no `alt`.

## Piloto: ENADE 2021 Bacharelado

`enade-2021-bacharelado-exam.json` cobre 32 das 33 objetivas válidas, com 15 figuras. A Q29 e a Q33 foram anuladas e não são publicadas. É uma extração do Claude, ainda sem conferência (LEIT-1b).

- **A Q22 fica sem leitura.** As alternativas marcam as chaves primárias com sublinhado, e esse sublinhado é o conteúdo da questão. Texto puro não o representa. A questão continua com o recorte da página (`reading.status = "NONE"`). Para representá-la, o contrato precisaria de uma marca de trecho, a avaliar se o caso se repetir.
- **Q20:** a prova imprime `funcaol` (linha 3) e `m+l` (linha 18) com a letra l, e a leitura reproduz isso (conferido a 1200 DPI). Os níveis de indentação seguem as tabulações impressas, com quatro espaços por nível.
- Erros da prova mantidos: Q14 "passasem", Q16 "conetivos", Q21 "enlance".
- Maiúsculas restauradas conforme a página: Q5 "Caderno de Saúde Pública", Q7 "A saúde na mídia", Q11 "Deep Learning", Q14 "Introdução a Arquitetura de Computadores", Q31 "Introdução à Teoria da Computação" e Q32 "onde A é um vetor".
- A primeira figura da Q21 é um quadro de camadas e dispositivos apresentado como "Figura 1". Fica como figura, com o conteúdo completo no `alt`.

O arquivo é a fonte: corrija-o direto e rode `crop:readings`. Gerar a leitura junto com a extração dos recortes é trabalho futuro (ADR-021 §7).
