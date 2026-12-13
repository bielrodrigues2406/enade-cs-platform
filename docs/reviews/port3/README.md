# Estudo no app · 12/12/2026

[Vídeo 390 × 844](fluxo-390x844.mp4) · [1440 × 960](fluxo-1440x960.mp4) · [Descoberta](descoberta-390x844.mp4) · [Referência do #107](https://github.com/bielrodrigues2406/enade-cs-platform/tree/767f7f6/design/caderno-estudo/videos)

| Tela | 320 | 390 | 768 | 1440 |
|---|---|---|---|---|
| Questão | [Abrir](questao-320.webp) | [Abrir](questao-390.webp) | [Abrir](questao-768.webp) | [Abrir](questao-1440.webp) |
| Correção | [Abrir](correcao-320.webp) | [Abrir](correcao-390.webp) | [Abrir](correcao-768.webp) | [Abrir](correcao-1440.webp) |

[Mapa](mapa-390.webp) · [Ampliação](ampliar-390.webp) · [Resultado](resultado-390.webp) · [Busca](busca-390.webp) · [Salvas](salvas-390.webp)

## O que muda

Na Q34 do ENADE 2021, B e C diferem em E e G. O app alinha os valores impressos e sublinha só as diferenças. Tocar A refaz a comparação sem gravar resposta. No fim, B → C muda o último total e preserva o primeiro. A capa é oficial. A gravação usa Chromium a 30 fps com indicador de toque, build otimizado e API local.

Dos cinco vídeos, valem a entrada por família, a passagem da capa ao número e a correção que responde ao toque. O carimbo atrasa a próxima ação. O #107 ainda explica melhor as figuras. O original da Q34 continua pequeno a 390 px e exige ampliar para ler o PDF.

## Decisão a 390 px

Medianas de seis repetições alternadas, da Q34 pronta ao retorno do PUT. Playwright tocou B sem tempo humano de leitura. Folha contínua, 152 ms e uma rolagem automática. Lupa obrigatória, 299 ms e quatro toques. Barra fixa, 164 ms e dois toques sem rolar. Escolha pela economia de gestos. Lupa opcional, comparação após confirmar. Essas medições não avaliam aprendizagem.

[Archivo](archivo-390.webp) mantém a quebra de título da [Manrope](manrope-390.webp) na Q35 e já está no produto. Recomendo mantê-la. A [entrada](entrada-390.webp) sem ilustração mostra a busca mais cedo. A variante enviada a Gabriel fica fora do app.

## Verificação

Orca e Chromium no Linux a 320, 390, 768 e 1440 px. Tab, setas, Enter, Esc, veredito, refazer e próxima. Na retomada, o Orca pode anunciar tanto o título quanto a mudança de letra. Pinça simulada com dois toques. Faltam VoiceOver e TalkBack em aparelhos físicos.

A busca local por “grafo” retornou 29 itens em 11 das 14 provas. As 589 questões locais tinham resolução. A diferença do filtro e o mapa de 90 posições foram testados com dados de teste. Nenhum recorte de ENEM foi incorporado.

## Piloto proposto

12 questões com transcrição conferida. Claude valida por versão o trecho literal, passos, alternativas e eventual região no recorte original. Estimativa a R$ 60/h incluindo segunda leitura, 15–30 minutos (R$ 15–30) por guia e mais 20–40 minutos (R$ 20–40) para comentários por alternativa. Nenhum guia publicado. Sem material revisado, permanece o comentário disponível. Medir com participantes voluntários quantos identificam a diferença em dois segundos e acertam ao refazer no dia seguinte, sem recolher buscas ou anotações.

Ilustração ENADE em avaliação, OpenAI ImageGen, 12/12. O prompt descreveu um campus universitário brasileiro panorâmico, ipês amarelos, palmeiras, serras, edifícios à direita, sem texto nem marcas. SHA-256 do original `ba2e27ebf35423247fca24047ac33f2020f4bbe203f8dcec332d65684c7a0a47`. Uso sujeito aos termos da conta OpenAI. Sem licença aberta atribuída ou inclusão no repositório.
