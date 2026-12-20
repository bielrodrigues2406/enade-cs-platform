# Conferência da leitura estruturada (LEIT-1b, ADR-021)

Cada arquivo registra a conferência da leitura de **uma prova** (`data/question-readings/<prova>.json`) por um agente que não a extraiu, rodando em outro harness (ADR-010). A publicação recusa três casos: conferência feita pelo próprio extrator, conferência no mesmo harness e conferência feita sobre outra versão do arquivo de leitura.

## Onde gravar

- **`held/<prova>.json`:** conferência pronta, à espera da liberação de Gabriel. É aqui que o conferente grava.
- **`<prova>.json` no nível de cima:** conferência liberada. O bootstrap do deploy publica só este nível, como em `data/agent-reviews`.

Gabriel libera a publicação movendo o arquivo de `held/` para o nível de cima. Publicar conteúdo oficial é decisão dele (D34).

## O que conferir

Abra o PDF oficial e, em cada questão listada, compare a leitura bloco a bloco com a página. As convenções de transcrição estão no [README da leitura](../question-readings/README.md#convenções-de-transcrição).

1. **Tudo, na ordem impressa:** texto de apoio, figuras, legendas, fontes, comando e alternativas, sem nada faltando ou sobrando.
2. **Texto igual ao impresso**, inclusive os erros da prova. Artefatos da extração ficam de fora.
3. **Afirmativas:** rótulos e numeração; na asserção-razão, o "PORQUE" entre as duas.
4. **Código:** indentação, colunas e números de linha.
5. **Tabelas:** cabeçalho e células.
6. **Figuras:** abra cada WebP em `data/question-reading-figures/<prova>/`. O recorte tem a figura inteira e nada além dela. O `alt` descreve fielmente o que ela mostra, sem antecipar a resposta.
7. **Alternativas:** as letras são as da questão publicada.

## Formato

```json
{
  "document": "enade-2021-bacharelado-exam",
  "examSha256": "<SHA-256 da prova no catálogo>",
  "readingSha256": "<SHA-256 dos bytes de data/question-readings/<prova>.json>",
  "reviewer": "<agente conferente>",
  "harness": "<harness do conferente>",
  "reviewedAt": "2026-12-21T12:00:00Z",
  "items": [
    { "key": "Q1", "verdict": "APPROVED", "notes": "" },
    { "key": "Q2", "verdict": "BLOCKED", "reason": "<o que diverge da página>" }
  ]
}
```

- **`readingSha256`:** a saída de `sha256sum data/question-readings/<prova>.json`. Qualquer mudança no arquivo invalida a conferência inteira. A publicação responde `409` e o teste `tests/question-reading-data.test.ts` falha para conferência liberada.
- **`reviewer` e `harness`:** letras minúsculas, dígitos e hífen. Os dois precisam ser diferentes do `extractor` e do `harness` da leitura.
- **Itens processados:** só as questões listadas. `APPROVED` publica a leitura, ou a mantém quando o conteúdo é o mesmo. `BLOCKED` exige `reason` e retira a leitura já publicada da questão. As duas decisões pedem a questão já publicada; antes disso a publicação recusa o item.
- **`reviewedAt`:** instante com data, hora e `Z` ou deslocamento (`2026-12-21T12:00:00Z`, `2026-12-21T09:00:00-03:00`). Data sem hora ou sem fuso é recusada, porque mudaria de instante com o fuso de quem publica.
- **Ordem:** vale a conferência mais nova de cada questão, também depois de um bloqueio. A publicação recusa a questão quando a conferência é anterior à última aplicada a ela, ou quando outra do mesmo horário decidiu outra coisa. Reaplicar a mesma conferência não muda nada.
- **Depois de um bloqueio:** o extrator corrige a leitura e roda `npm run crop:readings` de novo. A nova conferência usa o SHA-256 do arquivo corrigido e um `reviewedAt` posterior.

## Publicar

```sh
npm run publish:readings -- --review data/question-reading-reviews/<prova>.json
```

A publicação precisa que as questões da prova já estejam publicadas (`publish:assisted`). O resumo lista as leituras publicadas, as mantidas, as retiradas, as bloqueadas e as recusadas, cada uma com o motivo.
