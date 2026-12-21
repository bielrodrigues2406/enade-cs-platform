# O gabarito vem depois da resposta

[Celular · 390 × 844](questao-390.mp4) · [Computador · 1440 × 960](questao-1440.mp4) · [Pendências por tela](TELAS.md)

[Prévia](previa-390.webp) → [B marcada](marcar-390.webp) → [Confirmação e gabarito C](corrigir-390.webp) → [Próxima questão](proxima-390.webp)

[320 px](ler-320.webp) · [390 px](marcar-390.webp) · [768 px](ler-768.webp) · [1440 px](ler-1440.webp)

A consulta antecipada entrou no [#90](https://github.com/bielrodrigues2406/enade-cs-platform/pull/90) em 04/12/2026. Na gravação anterior, o roteiro abria o gabarito. Em 21/12 Gabriel retirou essa opção do estudo. Para conferir uma prova já feita, continuam disponíveis a folha da edição e o gabarito anual.

O [novo leitor](https://github.com/bielrodrigues2406/enade-cs-platform/tree/9ef33d4d831611bee55827745afe1e82851936e8) omite a letra certa e o PDF do gabarito no HTML e na API da questão individual. Clientes que usavam `officialAnswer` ou `edition.answerKey` precisam consultar a edição ou a folha. Na Q34 o crédito ocupa uma linha. O aviso da transcrição aparece ao ler o texto extraído.

## Conferência

- Angular otimizado e API local com a prova publicada de 2021. Atrasei a sessão para mostrar a prévia. A resposta foi gravada em banco temporário.
- O Orca anunciou “Você errou” e depois “Você marcou B. O gabarito é C.”. Antes, juntava as cinco letras e os rótulos. O foco seguiu para o título da Q35.
- Q20 e Q34 com o app bloqueado nas quatro larguras. O aviso ficou junto à transcrição, sem gabarito ou rolagem lateral.
- Pacote inicial de 476,23 kB. O anterior era 476,54 kB nessa branch. A referência da main era 475,15 kB.
- Passaram 459 testes de unidade e integração, 151 E2E de desenvolvimento e 93 E2E de produção. Depois do ajuste de voz, repeti 21 de desenvolvimento ligados a questão, origem e correção e a suíte completa de produção. Na execução intermediária, refazer o build com o servidor ativo invalidou dois arquivos JS em cache. As 93 verificações passaram com o build final estável.
- A base isolada ainda emitiu erros de console na simulação de Discursivas, já corrigida no [#146](https://github.com/bielrodrigues2406/enade-cs-platform/pull/146). A mesma correção consta na branch de Salvas e Discursivas.
