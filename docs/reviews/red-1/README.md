# RED-1 · O que fica em cada tela

[Inventário e pendências](MATRIZ.md) · [Diagnóstico anterior](../int-1/AUDITORIA.md)

**Ramo de trabalho** `codex/red-1-contexto` a partir de `6bbbc67` do #127. Sem PR empilhado. Depois da integração de INT-1, transportar somente os commits desta rodada para uma branch nova da main atualizada. Conferir o estado do #119 antes de resolver diferenças no arquivo. MOV-1 continua separado.

## Roteiro para revisão no navegador

1. Abrir / como visitante. Escolher ENADE Computação. Depois das capas, acessar o arquivo. Sem código, escolher pela primeira questão. Um código inválido não deve mostrar respostas. Em `?caderno=3103`, alternar folha e conferência, imprimir e testar o teclado.
2. Em /enade/computacao/2011, alternar mapa e assuntos. Abrir uma questão e voltar. Conferir questões indisponíveis e a folha para quem resolveu no papel.
3. Trocar para POSCOMP. Conferir /biblioteca, uma lição e /discursivas. O exemplo do ENADE deve identificar sua origem. O botão de saída leva ao banco de objetivas.
4. Conferir /conquistas antes da primeira resposta. Terminar um treino e depois reabri-lo pelo histórico. Distinguir respostas em branco de erros.
5. Não deve haver opção sobre Dudu nos rodapés. Em Meu perfil → Companhia de estudo, desativar com Espaço, recarregar e reativar. Voltar ao banco e conferir que um aviso depois da lista não cobre a questão.

## Validação local

Chromium e PostgreSQL de teste. Build inicial de 451,55 kB. Capturas em 320, 390, 768 e 1440 px. Verificações adicionais em paisagem e com fonte a 200%. Detalhes e limites na matriz. Sem mídia no git.

Em 18/12, `npm test` passou nos 416 casos e `npm run test:e2e:production` nos 50 casos. Em `npm run test:e2e`, 138 passaram na execução completa. Corrigidos seletores, relógio, carregamento sob demanda e dados de teste, os nove restantes passaram com `--last-failed`. Não houve uma segunda execução integral. O servidor de desenvolvimento registrou avisos de carregamento de imagem e recriação de itens pelo Angular.
