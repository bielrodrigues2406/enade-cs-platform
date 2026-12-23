# Direção do Caderno: tese de produto

21/12/2026 · Claude, a pedido de Gabriel. São recomendações: nada aqui publica conteúdo, contrata serviço ou contata alguém.

**Tese:** o Caderno vence quando a questão oficial fica mais fácil de ler, conferir e refazer do que no PDF, e quando um professor pode mandar essa questão para a turma. Acervo maior não substitui nenhuma das duas coisas.

**Por que alguém abriria numa terça-feira comum:** porque tem aula de Grafos na quinta e quer cinco questões que já caíram, legíveis no celular, com a resolução. A prova é o motivo de fevereiro a agosto (POSCOMP); a disciplina é o motivo do ano inteiro.

## As quatro perguntas do parecer de foco (#149)

### 1. Fechar Computação primeiro perde alguma janela de 2027?

Nenhuma irreversível, se a versão integrada for ao ar até fevereiro.

| Janela | O que se sabe | Efeito |
|---|---|---|
| ENADE de Computação | O ciclo só volta em 2029 ([ENADE-2027-EXPANSION](../../ENADE-2027-EXPANSION.md)) | Em 2027 o ENADE não traz calendário para Computação. |
| POSCOMP 2027 | Calendário não publicado. Em 2026: inscrição de 28/04 a 22/07 e prova em 30/08 ¹ | **É a data que manda.** No ar até fevereiro, o Caderno pega o semestre de estudo inteiro. |
| ENADE 2027, 17 áreas | Matrizes de 2026 saíram em 16/04, sete meses antes da prova. As de 2027 ainda não saíram | Preparar antes de abril é apostar no formato. Começar em abril ainda deixa sete meses. |
| ENA (PROFMAT) | Prova de 2027 aplicada em 10/10/2026 ¹ | A próxima deve ser em outubro de 2027. Cabe um piloto no segundo trimestre. |

Cabe agora, sem atrasar nada: catalogar os PDFs de Enfermagem já medidos (#115), sem extrair nem publicar.

### 2. DEMANDA-1 merece espaço?

Na página inicial, não. Quem vota já achou o que procurava, e a enquete ocupa o lugar da busca.

| Caminho | Ouve quem não achou o curso? | Custo e risco |
|---|---|---|
| Enquete na página inicial | Não | Baixo custo e resultado enviesado |
| Pergunta só na busca vazia, com lista fechada de exames e sem texto livre | Em parte: quem chegou e não achou | Um contador por exame. Sem texto livre não há dado pessoal. Votos repetidos contam |
| Sinais públicos (inscritos por exame, volume de busca) | Sim | Só leitura. Mede interesse no exame, não no Caderno |
| Conversa com coordenadores | Sim | Exige você. Cinco conversas dizem mais do que cem votos |

Recomendo sinais públicos e conversas agora, e a pergunta na busca vazia depois do lançamento, **se você decidir que pode haver coleta**. Nada foi implementado.

### 3. Estudar por disciplina ou lista por link?

- **Disciplina:** funciona sem depender de ninguém, já existe na busca e serve o ano inteiro. Fraqueza: o aluno precisa ter a iniciativa.
- **Lista:** o professor traz a turma inteira e dá o motivo. Fraqueza: sem professor, não existe.

São a mesma coisa com origens diferentes: uma seleção de IDs de questões. **O mínimo é o endereço da busca**, que já abre sem login (`/questoes?q=grafo&tracks=all`). A lista escolhida a dedo só se justifica depois que um professor pedir para mudar o que a busca trouxe. Turmas, presença e painel do professor ficam fora.

### 4. Qual o menor conjunto para ir ao ar?

| Impede qualquer lançamento | Bloqueia só uma edição | Pode vir na semana seguinte |
|---|---|---|
| Servidor, domínio e HTTPS (já no ar em `cadernocc.com.br`) | POSCOMP 2019 e 2022: download da SBC falhou no preparo local; 2022 já está no ar | Tela de leitura conferida (LEIT-1c, D31) |
| Restauração de um backup testada de verdade | POSCOMP 2009, 2011 e 2015: falta conferência independente | Doze recortes pesados (CNT-IMG1) |
| Aviso de privacidade com contato (LGL-1) | Cinco cursos de TI: só junto do #158 e do #159 | Endereço inexistente responder 404 |
| Recuperação de senha **ou** a limitação avisada no cadastro (D2) | Gabarito 2026: trocar por definitivo quando o Inep publicar | Fecho do design (D32) |
| Revisão e integração dos PRs abertos | Transcrições corrompidas (CNT-OPT1): retirar a da questão afetada | CQ-2, antes da passagem à fábrica |

**Primeira semana sem ninguém disponível.** O que não pode depender de gente: backup diário com cópia externa, reinício automático, disco com folga, certificado renovando sozinho e um aviso externo de site fora do ar. O que deve ser possível em um passo: voltar à versão anterior. Conta e cadastro são a parte com maior risco; o estudo funciona sem login, então, se algo falhar ali, dá para desligar o cadastro sem parar o estudo. Esse desligamento **ainda não existe** e vale mais do que qualquer tela nova.

## Três propostas

### A. Marcar na agenda (não gera conteúdo)

Na página da prova e no fim de um treino, um botão cria um evento no calendário do próprio aluno, com o endereço da próxima questão. É um arquivo `.ics` montado no navegador. Sem notificação, sem e-mail e sem dado novo no servidor.

- **Por que:** volta pela agenda que a pessoa já usa e não depende de D2.
- **Custo:** um botão e um arquivo de texto. Falha se o aluno ignorar a agenda.

### B. Três lugares em vez de dez (simplifica o produto)

O menu hoje tem Início, Banco, Provas, Treino, Discursivas, Flashcards, Biblioteca, Caderno, Conquistas e Gabarito. O aluno só precisa de três verbos:

| Lugar | Absorve |
|---|---|
| **Resolver** | Banco, Provas, Treino e Discursivas. Treino vira o que se faz com qualquer lista |
| **Rever** | Caderno de erros, salvas e flashcards |
| **Entender** | Biblioteca |

Conquistas vai para o perfil e o Gabarito 2026 fica só como página pública. Os endereços atuais continuam valendo.

- **Por que:** hoje a pessoa decide a ferramenta antes de decidir o assunto.
- **Risco:** é a mudança mais cara daqui. Só começa com o design fechado e a sua decisão.

### C. O motivo do erro em um toque

Depois de errar: "não sabia", "confundi" ou "li errado". Opcional, privado, guardado junto da reflexão que já existe. O caderno de erros passa a separar o que pede lição do que pede só refazer.

- **Por que:** a revisão deixa de tratar todo erro como igual.
- **Risco:** é mais um toque numa tela que lutamos para limpar. Se menos de um em cada cinco usar, sai.

## Concorrentes

Verificado em 21/12/2026. "Trecho" quer dizer que li o resultado da busca, sem abrir a página, porque a rede deste ambiente não permite.

| Alternativa | O que se sabe | Fonte |
|---|---|---|
| PDF do Inep ou da SBC e grupo da turma | Grátis, completo, cabe em qualquer conversa. Sem resolução; no celular exige ampliar | Documentos oficiais |
| TEC Concursos | Plano grátis com 15 questões por dia; pago a partir de R$ 39,90 por 30 dias | Trecho |
| Qconcursos | Plano grátis com 10 questões por dia | Trecho |
| Estuda | Voltado a ENEM e vestibular. Não confirmei ENADE | Trecho |
| OK Passei | Sem resultado na busca. Só tenho as capturas já guardadas no repositório | Não verificado |
| Pesquisa acadêmica | POSCOMP Coach (2018), Prepara Enade (2025), Questify (2026), plataforma do IFSC (2022) | Trecho |

Não afirmo exclusividade. A pesquisa mostra que ferramentas assim já foram feitas várias vezes. **O que falta não é a ideia, é uma que continue no ar e chegue ao aluno.**

O POSCOMP é aplicado online desde pelo menos 2025 ¹. Treinar na tela, com quatro horas de relógio, é treinar no formato real; no PDF, não.

## A aposta

**Uma disciplina, uma turma, uma semana, com o endereço que já existe.**

| | |
|---|---|
| Quando | Primeira semana de aula depois da atualização do site. Em janeiro não há turma |
| Quem | Um ou dois professores que você conheça, turma de Estruturas de Dados ou Grafos, de 20 a 40 alunos |
| O que | O professor manda o endereço de uma busca e pede cinco questões até a aula seguinte |
| Custo de revisão | Zero conteúdo novo. Uma hora para conferir as questões da busca escolhida |
| Sucesso | Pelo menos 4 em cada 10 fizeram, por mãos levantadas, **e** o professor pede a segunda lista sem ser lembrado |
| Desistir | O professor não pede a segunda, ou preferiu copiar as questões para o material dele |
| Risco de leitura | Uma semana mede cortesia com você. Por isso o pedido da segunda lista vale mais que a contagem |
| Privacidade | Nenhum rastreio por aluno. A contagem é feita em sala |

**Melhor argumento contra:** o professor já tem lista no Moodle, quer questões próprias na ordem dele e questão oficial é só parte da aula. Se for assim, a aposta certa é o candidato ao POSCOMP, que estuda sozinho.

**Alternativa recusada:** abrir as 17 áreas do ENADE 2027 agora. O alcance é muito maior, mas nesses cursos a nota não reprova nem classifica, e multiplicaríamos por 17 um uso que ainda não medimos nem com um.

**O que me faria mudar de ideia:** três coordenadores de outra área pedindo por conta própria, ou a turma piloto usar uma vez e sumir.

## Expansão

Estimativas minhas, salvo onde há fonte. "Itens por hora" ainda precisa de medição em cada família.

| Opção | Demanda | Frequência | Custo por item | Direitos | Fora da véspera | Especialista | Reversível? | Quando |
|---|---|---|---|---|---|---|---|---|
| POSCOMP, edições retidas | 2.529 inscritos em 2026 | Anual | Já extraído; falta conferir | SBC, já tratado | Alto | Não | Sim | **Agora** |
| ENA / PROFMAT | Mestrado; muito professor da rede | Anual | Baixo: solução oficial e A–E | A confirmar com a SBM | Alto | Pouco | Sim | **Piloto no 2º trimestre** |
| ENADE saúde (Enfermagem) | Muito alta em 2027 | A cada 3 anos | Médio; normas mudam | Inep | Baixo | **Sim** | Sim | Catalogar já; publicar após as matrizes |
| ENADE, outras áreas | Alta em 2027 | A cada 3 anos | Baixo com o extrator atual | Inep | Baixo | Varia | Sim | Uma área após o piloto |
| ANPEC | Média | Anual | Médio: itens V/F mudam a correção | A confirmar | Alto | Sim | Parcial | Depois; já existe quem reúna os itens por ano |
| EUF / EUQ | Pequena | EUF semestral; EUQ a confirmar | Alto: fórmula e figura | A confirmar | Alto | Sim | Sim | Só investigar direitos |
| PND | Alta | Anual | Baixo na licenciatura | Inep | Médio | Pouco | Sim | Computação primeiro (D26) |
| ENEM objetivo | Enorme | Anual | Baixo; volume grande | Inep, pelo PDF oficial | Alto | Por área | Difícil: muda o público | Em janeiro, como já combinado, só API e acervo; comentários bloqueados (D25) |
| Olimpíada (OBI) | Pequena e próxima | Anual | Parte objetiva simples; a de programação exige juiz | A confirmar com a SBC | Alto | Não | Sim | O exame a mais que eu investigaria: mesma entidade do POSCOMP |
| OAB, CNU, FUVEST | Enorme | Varia | Médio | Banca privada: parecer jurídico | Alto | Sim | Difícil | Não agora |

Redação, idiomas com áudio, certificação e execução de código pedem outro produto. Provas psicológicas e bancos vazados ficam fora.

## Arquitetura para crescer sem redesenhar

| Conceito | O que é | Hoje |
|---|---|---|
| Família | Quem aplica e como se corrige: ENADE, POSCOMP | `exam_family` |
| Trilha | Família e curso amplo: ENADE Computação | `exam_track` |
| Curso | O que o aluno cursa: Redes, Licenciatura | Derivado da edição. `exam_course` é o curso amplo (Computação) |
| Edição | Ano, curso e habilitação | `source_document` |
| Versão do documento | O PDF exato, por SHA-256 | `source_document.sha256` |
| Disciplina e assunto | O que atravessa famílias | `question_area` e `subject` |
| Capacidade de correção | Objetiva A–D/A–E, discursiva, V/F | Só objetiva e discursiva |
| Instituição | Só quando ela distingue a prova | Não existe |

- **Ciência da Computação:** família ENADE, trilha Computação, curso Bacharelado, edição 2021. Já funciona.
- **POSCOMP:** família própria, trilha única, sem curso. A tela pula a pergunta "Qual é o seu curso?".
- **História em dois vestibulares:** duas famílias, uma disciplina. A busca por disciplina junta as questões; o progresso fica na questão, não na família. Só aqui "instituição" passa a ser necessária.

**Encaixe sem arte nova:** a capa é a folha de rosto do PDF; sem ela, nome e ano em texto. **Links:** o endereço da edição não muda quando entra um curso irmão (ADR-018). **Progresso:** fica no ID da questão.

**Prematuro:** criar tabela de instituição, de curso ou um motor de correção genérico antes de existir a segunda família que precise deles. A regra que falta já é concreta: a **mesma questão em vários cadernos**. A Formação Geral de 2021 está publicada no Bacharelado e aparece "indisponível" na Licenciatura e nos cursos de TI. A ADR-017 previu `exam_occurrence`; esse é o próximo passo de modelo.

## 7, 30 e 90 dias

| Prazo | Resultado verificável | Parar se |
|---|---|---|
| Hoje | PRs #151 a #159 com CI verde e prontos para revisão | — |
| 7 dias | PRs integrados; POSCOMP 2019 baixado ou assumido como retido; backup restaurado numa máquina limpa | A restauração falhar: nada vai ao ar |
| 30 dias | Site atualizado com a versão integrada, aviso de queda e cadastro desligável; design congelado (D32) | Faltar contato institucional de privacidade: sobe sem cadastro |
| 90 dias | A semana com a turma feita e o resultado escrito; piloto de um exame novo decidido com base nele | O professor não pedir a segunda lista: muda o foco para o candidato ao POSCOMP |

¹ Trecho de resultado de busca (Fundatec, SBC, PROFMAT), página não aberta, 21/12/2026. Confirmar no edital antes de divulgar.
