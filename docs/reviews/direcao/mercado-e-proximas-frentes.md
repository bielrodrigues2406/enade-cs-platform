# Concorrentes, próximas provas e e-mail

22/12/2026. Recomendações para Gabriel decidir. Nada aqui foi contratado ou publicado.

## Concorrentes

| Serviço | Público | O que faz bem | Limite para o nosso aluno |
| --- | --- | --- | --- |
| OK, passei! | Concursos, vestibulares, escola | Gratuito; estudo em grupo; plano semanal; simulado curto sem conta | Sem indício de ENADE ou POSCOMP |
| TEC Concursos, Qconcursos | Concursos | Acervo enorme, filtros, comentários | Limite diário no gratuito; sem foco em graduação |
| POSCOMP Coach | POSCOMP | Mais de mil questões | Uma prova só |
| Repositórios no GitHub (`Provas-POSCOMP`, `awesome-poscomp`) | POSCOMP | PDFs reunidos; o primeiro tem 931 estrelas | Não resolvem nem corrigem |

O OK, passei! proíbe raspagem e acesso por IA (`/sem-raspagem.md`). A página inicial foi lida uma vez, antes de a regra ser vista; a cópia foi apagada e o site não será acessado de novo. O resto da linha vem de buscas públicas. Não foram achados fóruns comparando essas ferramentas para ENADE ou POSCOMP.

**Nosso diferencial:** a prova oficial inteira, legível no celular, com fonte e gabarito verificáveis, sem conta e sem limite. Nenhum dos serviços acima reúne isso para Computação. Não vale disputar quantidade de questões de concurso.

**O que trazer:** estudo em grupo sem cadastro, que a [lista por link](../../ADR-023-question-list-link.md) começa a atender. **O que deixar de fora:** limite diário e contagem regressiva de promoção.

## ENEM por API

A `api.enem.dev` é aberta e cobre 2009 a 2023. Ela **não serve como fonte única**:

- faltam 2024 e 2025; 2023 vem com 183 questões;
- na amostra lida, uma questão de Química está marcada como Humanas e "CaCl₂" virou "CaCI,";
- o repositório é GPL-2.0, o que exige cuidado se copiarmos código.

Uso recomendado: conferência cruzada e rascunho. O recorte e o gabarito continuam vindo do Inep (D25, D26).

## Pós-graduação

| Prova | Por que cabe | Ponto fraco |
| --- | --- | --- |
| **POSCOMP** | Já está quase pronto e fala com o mesmo aluno | Conferência de 2009, 2011 e 2015 pendente |
| **ENA/PROFMAT** | Prova nacional anual; 1.848 vagas para 2027; objetiva | Público de professores de Matemática, novo para nós |
| **ANPEC** | Prova nacional anual, com manual público | Formato de itens próprio; exige outro tipo de correção |

O número de inscritos não foi encontrado em fonte oficial para nenhuma das três.

**Recomendação:** terminar Computação e POSCOMP. Depois, um piloto do ENA/PROFMAT com uma edição. O ENEM começa em janeiro, como Gabriel definiu, com uma edição e uma área. Graduação e pós não competem aqui: o POSCOMP é a continuação do ENADE para o mesmo aluno.

## E-mail (D2)

Hoje quem esquece a senha depende de um administrador. O único uso necessário é **recuperar a conta**; confirmar e-mail no cadastro pode esperar.

| Opção | Gratuito | Observação |
| --- | --- | --- |
| **Resend** (recomendado) | 3.000 por mês, 100 por dia | Basta para recuperação de senha |
| Brevo | Cerca de 300 por dia, a confirmar | Inclui a marca deles na mensagem |
| Amazon SES | Sem faixa própria para contas novas desde 21/07/2026 | US$ 0,10 por mil como tarifa base; mais passos para liberar |

Falta Gabriel criar a conta e autorizar o domínio no DNS. O código (pedido, link de uso único com prazo, limite de tentativas) vem depois da escolha.

Fontes: [Resend, preços](https://resend.com/pricing) · [Resend, limites](https://resend.com/docs/knowledge-base/resend-sending-limits) · [Amazon SES, preços](https://aws.amazon.com/ses/pricing/) · [SES, planos](https://aws.amazon.com/about-aws/whats-new/2026/07/amazon-ses-pricing-plans/) · [ENA 2027, edital](https://files.cercomp.ufg.br/weby/up/287/o/EDITAL-DO-EXAME-NACIONAL-DE-ACESSO-AO-PROFMAT-2027.pdf) · [vagas do PROFMAT](https://noticias.focusconcursos.com.br/noticias/profmat-edital-e-publicado-com-1848-vagas-para-mestrado-em-matematica) · [ANPEC 2027, manual](https://www.anpec.org.br/novosite/uploads/Exame_2027-Manual_do_Candidato-v20260901c.pdf) · [POSCOMP 2026, edital](https://www.sbc.org.br/wp-content/uploads/2026/04/edital_abertura_POSCOMP_2026.pdf)
