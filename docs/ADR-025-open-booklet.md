# ADR 025 — Abrir o caderno

Status: **protótipo** (24/12/2026), na branch `claude/abrir-o-caderno`, sobre a Mesa de prova ([ADR-024](ADR-024-exam-page-map.md)). Não está na `main` nem em produção. Só o ENADE 2021 Bacharelado tem páginas.

## Contexto

- O Caderno mostra as questões uma a uma. A prova, como objeto, só existe no PDF baixado: capa, ordem, rascunho e discursivas somem na plataforma.
- Gabriel queria acessar a prova como um caderno na mão e trouxe o [Folio](https://proclus381.github.io/folio/) como referência. O Folio é uma estante vazia para os PDFs da própria pessoa: não tem provas, gabarito nem correção. Nenhum código ou arte dele foi usado, porque o repositório não tem licença visível.
- Já temos o que falta a um leitor de PDF: a posição de cada questão e de cada letra, a correção e as respostas da pessoa.

## Decisão

### 1. A prova inteira, como foi impressa

`npm run render:pages -- <documento> --pdf <arquivo>` confere o SHA-256 do PDF oficial e grava `data/exam-pages/<documento>/`: uma imagem por página e um `manifest.json` com a posição das questões e das letras, em frações da página. As áreas vêm do manifesto dos recortes; as letras, do mapa da página. Nada é transcrito.

### 2. Folhear, resolver e voltar

| Gesto | O que acontece |
| --- | --- |
| Tocar na capa, na página da prova | A capa voa até a mesa e o caderno abre |
| Arrastar, tocar na margem, setas, Home e End | A folha vira |
| Tocar numa questão ou no número dela | A página se aproxima e vira a Mesa de prova |
| Voltar | O caderno reabre na mesma página, com a letra marcada e o certo ou errado sobre o papel |

- A folha tem oito tiras em CSS 3D, movidas por uma variável (`--turn`). Sem WebGL e sem biblioteca nova.
- Uma página por vez até 800 px ou em tela vertical; duas lado a lado acima disso.
- Com movimento reduzido, a página troca sem animação.
- A questão não publicada aparece impressa, sem link.

### 3. Mesmas regras de acesso

- As páginas só saem da API enquanto a prova é pública.
- `GET /api/me/exams/marks` entrega a letra certa **só das questões já respondidas** pela pessoa.
- Sem páginas geradas, a prova continua como está hoje: a capa não vira botão.

## Módulos

| Arquivo | Responsabilidade |
| --- | --- |
| `scripts/render-exam-pages.mjs`, `scripts/lib/exam-pages.mjs` | Desenham as páginas e calculam a posição de questões e letras |
| `apps/api/src/exam-booklets.ts` | Entrega o caderno e as páginas; os testes conferem cada imagem com o hash do manifesto |
| `apps/web/src/booklet.ts` | Regras puras: páginas à vista, a folha que vira, a tinta em cada página |
| `apps/web/src/booklet-pages.ts`, `page-turn.ts`, `page-grip.ts` | Estado das páginas, tempo da animação e arrasto |
| `apps/web/src/booklet-reader.component.*` | A tela: abre, fecha, índice e teclado |
| `apps/web/src/booklet-page.component.*`, `booklet-leaf.component.*` | Uma página impressa e a folha no ar |
| `apps/web/src/booklet-desk.ts` | A mesa: guarda o caderno aberto durante a questão, e a volta não espera a rede |

## Custo

- **Peso:** 3,2 MB por prova no repositório. A pessoa baixa só as páginas que abre e as vizinhas (cerca de 65 KB cada).
- **Fluidez:** cerca de 8 ms de processador por quadro com a máquina de teste 4x mais lenta. Falta medir num celular real.
- **Outras provas:** as que têm mapa conferido só precisam do comando. Com dezenas de cursos, as imagens devem sair do Git e ir para o servidor, junto dos PDFs.

## Limites

- No celular, a página inteira serve para se localizar; a leitura acontece na Mesa de prova, onde o texto é recomposto. Não há zoom no caderno.
- O leitor de tela recebe a lista de questões e o número da página. O texto impresso continua na página de cada questão.
- As discursivas aparecem no papel, sem resposta na plataforma.
- Respostas do simulado em andamento não aparecem no caderno: só as finalizadas.
