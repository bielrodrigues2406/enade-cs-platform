# Caderno · laboratório de estudo

## Acervo e resolução em Angular · dezembro de 2026

[Abra a galeria com os cinco filmes](videos/README.md) ou [rode o acervo localmente](acervo-angular/README.md). Comece pela [estante do ENEM](videos/02-enem.mp4). O estudo entra depois da abertura existente. A mesma hierarquia visual acompanha a escolha de curso, a troca de edição e a leitura da questão.

[![Paisagens do acervo, capas azuis e índice de questões](videos/quadros/02-enem.webp)](videos/README.md)

Os projetos [Acervo](acervo-angular/) e [Retratos](retratos-angular/) são a referência atual para avaliar a nova interface interna. O laboratório anterior permanece abaixo como histórico de funcionalidades e pesquisa. A aplicação publicada continua inalterada.

## Laboratório anterior e pesquisa

Proposta para revisão de Gabriel, Claude, Gemini e Antigravity. A experiência de leitura roda sozinha, sem backend, conta ou instalação de pacotes. O laboratório não muda a aplicação, a publicação de conteúdo ou o caminho de deploy.

**Comece pela [pesquisa das 12 referências](CONCORRENCIA.md).** O passo que mais vale validar é a passagem da dúvida pesquisada para outra questão que exige aplicar a ideia. A capa ancora a edição. O comentário resolve a dificuldade específica. O aluno decide entre seguir a ordem da prova, revisar o conceito ou tentar a questão relacionada.

| Documento | Para que serve |
|---|---|
| [Concorrência](CONCORRENCIA.md) | Ferretto, nove telas, outros onze produtos, links, limites da evidência e oportunidades. |
| [Plano de produto](PLANO.md) | Fluxos, direção visual, estratégia de artigos, roteiro de teste, critérios de decisão e limites do movimento. |
| [Acervo](ACERVO.md) | O que já existe, triagem executável, separação entre resolução cega e conferência, critérios e medição de custo. |
| [Design](DESIGN.md) e [produto](PRODUCT.md) | Decisões originais do protótipo, fontes, versões, comentários experimentais e limites técnicos. |
| [Passagem para a equipe](EQUIPE.md) | Leitura crítica dos trabalhos já integrados e propostas independentes de revisão. |

## Experimentar

Na raiz do repositório, executar `python3 -m http.server 8080 --bind 127.0.0.1 --directory design/caderno-estudo`. Abrir [o acervo](http://127.0.0.1:8080/site/) ou [os testes](http://127.0.0.1:8080/tests/browser.html). Usar perfil separado para uma experiência sem histórico. A chave local `caderno-demo` pertence à origem do navegador. PDFs externos precisam de acesso à internet.

1. Pesquise “sertao” e abra [Quando um espaço vira lugar?](http://127.0.0.1:8080/site/#como-cai/lugar-e-territorio). Observe a mudança de uma explicação geral para uma imagem de prova. Na Q46, marque A, confira a correção e experimente os três passos. Siga para o Cerrado pela sugestão ou para a Q47 pela ordem da prova.
2. Abra [busca binária](http://127.0.0.1:8080/site/#como-cai/busca-binaria), faça o treino curto e avance para a [Q20](http://127.0.0.1:8080/site/#enade-2021/20). Após confirmar, troque o valor de 15 para 1. Compare a quantidade de posições visitadas com o índice devolvido.
3. Na [Q34](http://127.0.0.1:8080/site/#enade-2021/34), risque uma alternativa, anote uma hipótese, marque B e confirme. Compare os custos, faça as duas rodadas e refaça com C. Consulte a tentativa anterior, abra a folha e o resumo. Teste também voltar pelo navegador.
4. Visite [porcentagem](http://127.0.0.1:8080/site/#como-cai/porcentagem) para observar um tema com exemplo e questão autoral sem fingir que há ocorrência oficial nesta seleção.

## Histórico de decisões

- **V1.** A primeira mudança foi tirar Computação da posição de destino universal. A pergunta sobre qual prova estudar, a busca “Isso já caiu?”, a retomada e as capas sobreviveram. A paleta preta e laranja e o efeito de papel foram descartados.
- **V2.** Busca ampla, cursos dentro do ENADE, apostilas de várias áreas, Manrope e um ensaio ilustrado. A ilustração ambientava a página, mas a percepção foi infantil e a identidade da prova ficou menos evidente. Preservar a organização e recuperar o documento real.
- **V3.** Abertura azul com leque de capas reais, legenda, pesquisa e famílias. É a referência visual preferida por Gabriel. A captura que mostra muitos blocos iguais também indica onde reduzir repetições. Evitar transportar a grade de descoberta para a leitura.
- **V4.** A experiência anterior de resolução passou a usar uma coluna contínua, cartão-resposta lateral ou folha móvel, original separado, risco, rascunho, notas, comentário por alternativa, revisão dos erros e Dijkstra em duas rodadas. Versão em avaliação.
- **V5, este diretório.** Integra o código cumulativo, simplifica o índice e inclui a seção Como cai, busca dos artigos, três leituras com ilustrações e vínculos, experimento de vetor e quatro sequências de leitura. A análise competitiva é a razão para testar o percurso inteiro. Os movimentos são opcionais e locais. Os ensaios abandonados estão descritos aqui, sem multiplicar cópias antigas do site.

## Escopo técnico

- O diretório [site](site) contém HTML, CSS, JS, imagens e fontes. `app.js` cobre acervo e busca, `estudo.js` gerencia resolução e navegação, `conteudo.js` reúne a amostra, `leituras.js` liga textos a exercícios e `oficina.js` contém demonstrações pós-resposta. A folha experimental é `experimentos.css`. O código das versões anteriores é referência de interação, sem proposta de copiar HTML em strings para Angular.
- [browser.html](tests/browser.html) carrega o site no mesmo domínio, suspende a gravação de tentativas no quadro de testes e exercita quatro larguras. Conferir “Concluído”. O roteiro verifica a presença do conteúdo e a navegação, sem provar fidelidade editorial ou conformidade integral de acessibilidade.
- O teste do acervo e seus resultados estão em [ACERVO](ACERVO.md). Os testes do laboratório são independentes da suíte de produção.
- Não habilitar esta pasta em hospedagem pública. O laboratório inclui comentários experimentais de IA para o ENEM. A estreia em produção continua subordinada a D26, sem explicações até a liberação por área. Não há telemetria, professores, produção de videoaulas, motor adaptativo novo ou integração ao perfil real nesta entrega.
