# Mídia da direção (21/12/2026)

Branch só de mídia. Não integrar em `main`.

| Arquivo | O que mostra |
| --- | --- |
| `video/antes-390.mp4`, `video/antes-1440.mp4` | `main@95daa07` |
| `video/depois-390.mp4`, `video/depois-1440.mp4` | Mesmo roteiro, com os PRs #146, #147 e #151 a #159 e as branches do Codex sem PR reunidos numa versão local de avaliação |
| `leitura/antes-depois-*.webp` | ENADE 2021 Bacharelado, Q1 e Q12, antes e depois em cada largura |
| `leitura/tres-conceitos-390.webp` | A mesma Q12: texto estruturado, régua sobre o original e recorte recomposto |

- Commits da versão local: leitura `4add5e4`, curso `ee54fff`, nomes `c4d08a1`, publicação `1059971`.
- Dados: PostgreSQL local carregado pelo bootstrap do projeto com as provas oficiais do Inep e da SBC. Visitante sem conta; nenhum dado de aluno.
- A falha de rede do vídeo é simulada: o envio da resposta é interrompido uma vez e reenviado.
- O texto estruturado do primeiro conceito vem do piloto LEIT-1a, ainda **sem conferência**. O aviso "conferida por agentes" na captura é o texto do componente, não um registro real.
- Gravado no Chromium com emulação de toque, não em aparelho real.
