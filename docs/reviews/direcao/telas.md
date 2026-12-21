# Telas e fechamento de Computação

21/12/2026 · Claude. Versão local que reúne os PRs abertos e as branches do Codex, com acervo real. Foram 28 rotas em 320, 390, 768 e 1440 px: sem rolagem lateral, sem controle sem nome e sem erro no console. Isso não cobre aparelho real, Safari nem leitor de tela.

**Decisão:** manter, corrigir, experimentar, adiar ou não verificada (com o que falta).

## Entrar e escolher

| Superfície | Decisão | Evidência ou pendência |
| --- | --- | --- |
| Primeira visita `/` | Corrigir (depois) | O leque funciona. "Ver provas" só rola a página, e as provas aparecem três vezes |
| Retorno de visitante e início com conta | Corrigir (#147, #157, #158) | Vai para a próxima questão e pergunta o curso. Falta: treino pausado e erro vencido juntos |
| Cabeçalho, rodapé, menu e gaveta | Experimentar | Funciona. Dez itens é muito: proposta B da [tese](tese.md) |
| Estante, seletor, folhear e página do curso | Corrigir (#155, #158, #159) | Sete percursos com nome completo. Falta testar com dezenas |
| Página de edição e mapa | Corrigir | Q1 a Q8 aparecem "indisponíveis" nos cursos de TI e na Licenciatura, embora publicadas no Bacharelado (ADR-017, `exam_occurrence`) |

## Resolver e entender

| Superfície | Decisão | Evidência ou pendência |
| --- | --- | --- |
| "Isso já caiu?" e disciplinas | Manter | Acha "redes 2021" e o curso. Respeita o curso, com saída para "todos" (#158) |
| `/questoes`, filtros e treino da busca | Manter | Busca, vazio e paginação conferidos. Endereço inexistente abre o Banco com 200: corrigir para 404 |
| Salvas e lista por edição | Não verificada | Falta troca de conta e questão retirada |
| Questão pública, do Banco, de revisão e do simulado | **Corrigir já** | Na `main`, a letra certa chega ao navegador antes da resposta. Resolvido em `codex/previa-da-questao`, sem PR |
| Enunciado, original, transcrição e ampliação | Corrigir (#156) | Falta aparelho real, Safari e pinça |
| Alternativas, risco e confirmação | Manter | Falha de rede preserva a escolha e o reenvio funciona (vídeo). Quatro ou cinco letras conforme a prova |
| Correção e comentário | Manter | Veredito, marcada e gabarito na primeira tela |
| Resultado e primeira tentativa | Manter | E2E da versão reunida |
| `/caderno`, agenda e erros | Experimentar | Agenda por dia em `codex/erros-retomar`; motivo do erro (proposta C). Vazio mostra o Dudu para visitante: deveria ser opção |

## Aprender, praticar e conferir

| Superfície | Decisão | Evidência ou pendência |
| --- | --- | --- |
| `/biblioteca`, área, lição e ficha | Manter | Abre nas quatro larguras. Falta ler o conteúdo de cada lição |
| `/flashcards` | Corrigir | "Como funciona" tem menos de 24 px. Atalhos no #146 |
| `/treino` | Manter | Treino aberto em outro curso continua à frente e diz de onde é (E2E no #158) |
| `/provas` e preparação | Corrigir (#159) | As cinco provas de 2021 da área dividiam só dois nomes, o da habilitação |
| Prova em curso, tempo, pausa e entrega | Manter | E2E: pausa, retomada, tempo e resultado por bloco. Falta uma prova de quatro horas de verdade |
| `/discursivas` | Corrigir (depois) | Vazio para Redes. Mostra só a habilitação, sem o curso |
| `/gabarito-2026` | Manter | Abre nas quatro larguras. Trocar para definitivo quando o Inep publicar |
| Progresso, conquistas, metas e avisos | Adiar | Sem meta, sem anel (D33). Funciona, mas não decide lançamento |

## Conta, suporte e operação

| Superfície | Decisão | Evidência ou pendência |
| --- | --- | --- |
| Entrada, cadastro, senha e sessão | Manter | Troca de conta no mesmo navegador testada (#158). Recuperação depende da D2 |
| `/perfil`, leitura e preferências | Manter | Falta reabrir cada preferência em outro aparelho |
| Ajuda, privacidade, erro e 404 | Corrigir (depois) | Questão inexistente responde 404; outro endereço não. LGL-1 aberta |
| `/administracao` | Não verificada | E2E existentes passam. Falta percorrer com papel de administrador no celular |
| `/curadoria`, fontes e importação | Não verificada | E2E existentes passam. Falta percorrer com papel de curadoria |
| Professor, turmas, aulas e presença | Adiar | Há componentes, mas nenhuma rota os abre (D21) |

## Fechamento de Computação

**P** bloqueia publicar · **A** atrapalha o aluno · **M** melhoria · **E** decisão externa

| Frente | Tipo | Situação e próxima evidência |
| --- | --- | --- |
| Gabarito antecipado | A | **Também no ar:** o site entrega a letra da 2021 Q34 sem resposta. Abrir o PR de `codex/previa-da-questao` e repetir a leitura da API em três questões |
| FECH-1, ENT-CLS1 | M | #147 aprovado, com CI verde. T3 fecha com o #156, se D31 aceitar o recorte recomposto |
| D32 | E | Sugestão: congelar em 15/01/2027. Depois disso, só defeito |
| LEIT-1b, LEIT-1c | M | 32 leituras sem conferência. Não bloqueiam com o #156 |
| CNT-OPT1 | A | Retirar a transcrição de ENADE 2011 Q10 e POSCOMP 2023 Q33; auditar as demais |
| CNT-IMG1 | M | 12 recortes, de 416 kB a 1,2 MB. Medir a maior em 3G antes de recomprimir |
| PERF-1 | M | Integrado. Não remedido em rede lenta nesta rodada |
| A11Y-AVISO, #146 | A | #146 aprovado, com CI verde. Falta ouvir em VoiceOver e NVDA |
| POSCOMP publicado | P (só a edição) | No ar: 2022 a 2026 (343 questões). 2018 carrega na `main` e ainda não está no ar. No preparo local, 2019 e 2022 falharam no download da SBC: conferir as duas no próximo deploy |
| POSCOMP retido | P (só a edição) | 2009, 2011 e 2015 sem conferência (CONF-POS); 2013 e 2017 fora do ar; 2016 sem retorno desde 12/12 |
| CONF-ENADE21, PUB-CURSOS | P (só os 5 cursos) | #152 a #155 e #159 com CI verde, esperando integração |
| GAB-26-UI2 | M | Preliminar do Inep. Conferir o definitivo quando sair |
| SEO-HOME1 | M | Corrigir o 200 em endereço inexistente |
| DEPLOY | E | Li as páginas públicas de `cadernocc.com.br` em 21/12: site e banco respondem, com 246 objetivas do ENADE em 9 edições e 5 edições do POSCOMP. A versão é anterior à `main` atual. Falta testar a restauração do backup |
| CQ-2 | M | Antes da passagem à fábrica. `main.ts` ainda concentra rotas e estado |
| BIN-1, D30 | E | Mídia segue em branches próprias |
| D2, LGL-1 | E | Contato de privacidade e retenção bloqueiam o cadastro, não o estudo |
| REV-HUM, D33, ENG-2 | E | Nenhuma revisão humana de flashcards e fichas foi feita |

## Tarefas antigas

| ID | Situação no código |
| --- | --- |
| SIM-2 | Quase toda entregue: folha numerada, marcar para rever, tempo e resultado por bloco |
| PRG-1 | Entregue: progresso por área, com aviso de amostra pequena |
| ACC-1 | Entregue: trocar a senha encerra as outras sessões |
| REV-1 | Parcial: erros voltam depois de um dia. A agenda está em `codex/erros-retomar` |
| IMG-I1 | Parcial: importação com tela e API |
| DIAG-1 | Não iniciada. Adiar até haver uso medido |
| PLN-1 | Superada pela retomada e pela agenda. Arquivar |
| IMG-U1, DS-3 | Não verificadas: precisam do papel de curadoria |
