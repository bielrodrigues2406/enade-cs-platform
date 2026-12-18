# INT-1 · Integração para revisão

A entrada, o leitor, o índice, a folha e Salvas vêm dos PRs #120 e #122 a #126. O #122 inclui o patch de produto e testes do #118. A escolha “Só oficiais” usa a migration `042_official_only_practice.sql`.

## Conferência no navegador

1. Abra uma edição pelo teclado. No mapa, compare a base dupla de uma questão com resolução, a borda simples de uma com gabarito e o tracejado sem link de uma lacuna.
2. ENADE 2011 Q10 e POSCOMP 2023 Q33. Responda só pelas letras, inclusive no visor. Confira o foco no resultado, “Marquei” e “Gabarito” só nas letras e “Por que é a X?” na explicação. Ao acertar, só a letra correta recebe rótulo.
3. Volte pelo resultado para ler a correção. No caderno de erros, só a revisão pronta abre uma tentativa em branco. Em uma gerada em texto, toque em uma letra para abrir e fechar a comparação.
4. Repita em 320, 390, 768 e 1440 px. A cobertura automatizada inclui alternativas sem texto e chave ausente.

No Chromium local, o axe não encontrou falha de contraste nessa jornada. A conferência em cinza usou uma edição com estados simulados. O pacote inicial passou de 447,74 para 451,19 kB.

[Acervo de revisões na origem](https://github.com/bielrodrigues2406/enade-cs-platform/tree/275df248b8e41b6a06a1760db88e8122e707f68b/docs/reviews) · [Especificação](https://github.com/bielrodrigues2406/enade-cs-platform/blob/fddad145f5fd567964a365b2a5e975db0623a1eb/docs/DESIGN-CLOSE-PLAN.md)

[Auditoria das jornadas](AUDITORIA.md) · Gabriel atualizou R2. O foco anuncia o título visível acima das letras. Conferir também que a entrada tem um só catálogo, na estante.

Pendente a revisão de Claude no navegador, incluindo anúncio único com leitor de tela. Após o merge, RED-1 precede MOV-1.
