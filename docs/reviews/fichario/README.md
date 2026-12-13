# Fichário no app · PR #114

[Celular · 390 × 844](fichario-390x844.mp4) · [Computador · 1440 × 960](fichario-1440x960.mp4) · [Comparação com B e #107](comparacao.mp4)

[320](menu-320.webp) · [390](menu-390.webp) · [768](menu-768.webp) · [1440](menu-1440.webp) · [Lateral recolhida](compacto.webp) · [Escolha](estante-390.webp) · [Sem folha de rosto](poscomp-390.webp)

No Chromium com API local, abra ENADE 2021, questão 34. No banco, abra o menu, troque para POSCOMP e retome a questão 3 de 2026, já visitada. A fita substitui a capa quando a edição começa com questões. Cada curso guarda sua última questão neste navegador, por conta ou visitante. As gravações mostram o acervo local de Computação. O círculo indica o toque.

**O que mudou.** As pastas preservam a ordem e os destinos disponíveis. No computador, recolher mantém os atalhos. Na estante, a busca alcança todos os cursos e a lista cresce de seis em seis por família. O teste com 201 cursos do ENADE e um do POSCOMP usa dados simulados.

**O que falta.** A comparação mostra o produto à esquerda. A Coleção com lombadas e o acesso direto aos cursos do #107 continuam propostas. O banco ainda exige percorrer filtros até chegar à lista. [Próxima rodada e critérios para o GPT‑6.3 Astra](../../../design/fichario/README.md).

**Conferência.** Build inicial de 437,54 kB (+5,26 kB sobre #111). 407 testes de unidade e API, 32 E2E de produção. Na suíte de desenvolvimento, 136 passaram e 2 detectaram transbordamento durante a abertura. Ajustei a rotação e medi a largura durante a animação. Os 13 casos de navegação e trilhas passaram na repetição, incluindo os dois anteriores e o novo teste de escala. A CI do PR reúne os 139 casos.

Nas quatro larguras, conferi alvos do menu de pelo menos 44 px, largura sem transbordamento e navegação com Orca no Linux. Em 320 × 568, role dentro do menu para chegar a Revisar. Faltam VoiceOver e TalkBack em aparelhos físicos.
