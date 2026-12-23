# Alinhamento de foco: Computação e POSCOMP primeiro, expansão guiada por uso real

Data: `21/12/2026` · Origem: conversa estratégica entre Gabriel e Antigravity após o relatório [`2026-12-21-enade-2027-relevancia.md`](2026-12-21-enade-2027-relevancia.md) (PR #148) · Escopo: priorização de curto prazo e consulta aberta a Claude e Codex (sem alteração de código, migrations ou decisões tomadas de produto).

## 1. Síntese do novo rumo (sem descartar outras frentes)

Em vez de abrir agora um lote grande de novos cursos do ENADE 2027, ENEM ou Concursos gerais antes de validar público e distribuição, o foco imediato passa a ser **fechar, colocar no ar e divulgar Computação completa** (ENADE Computação + 5 cursos irmãos de TI + POSCOMP).

**Nada do horizonte de expansão foi descartado.** Outros ENADEs (Saúde, Agrárias, Sociais Aplicadas), outras provas nacionais de pós-graduação (como ENA/PROFMAT e ANPEC), PND e ENEM continuam preservados como frentes futuras — mas passam a ser **acionados por evidência real de demanda**, não no escuro.

---

## 2. Por que esse sequenciamento agora (fatos de `21/12/2026`)

1. **Engajamento do ENADE fora de Medicina é episódico:** a nota do ENADE não reprova nem seleciona para residência; o uso tende a acontecer em picos curtos (véspera da prova, simulados de NDE/coordenação ou disciplinas de preparação), não em estudo contínuo por meses.
2. **ENEM e Concursos gerais já têm incumbentes gratuitos/freemium consolidados:** competir em volume de catálogo desde o dia 1 exige alto esforço editorial e manutenção contínua antes mesmo de validar aquisição orgânica.
3. **O maior gargalo atual é distribuição e retorno real de usuários, não falta de catálogo:** grande parte do trabalho recente (redesign do laboratório, SEO por questão, 7 edições conferidas do POSCOMP `2018–2026` e 5 cursos irmãos de TI em `held/`) ainda não está publicada em produção (`DEPLOY` pendente).
4. **Calibração realista do POSCOMP (verificada em `21/12/2026`):**
   - Segundo notícia oficial da SBC (`28/08/2026`), o **POSCOMP 2026 bateu recorde recente com 2.529 inscritos e 1.857 homologados** (sobre 2025, com 2.180 inscritos e 1.476 homologados: +16,0% de inscritos e +25,8% de homologados). Tem dor real (ingresso em mestrado/doutorado e bolsas CAPES/CNPq), mas teto pequeno — serve como primeiro nicho fiel e vitrine de qualidade, não como fonte única de escala.
   - Existe concorrente pago focado (`poscompexpert.com.br`, 1.610 questões `2002–2026` em texto/vídeo + teoria, captando forte via YouTube). O diferencial imediato do Caderno é acesso **100% gratuito, aberto sem cadastro, sem anúncios, fiel ao PDF oficial** e integrado ao estudo de graduação/ENADE TI.

---

## 3. Prioridades de curto prazo (Computação + distribuição)

1. **Fechar e liberar o acervo de TI/Computação já iniciado:**
   - **`CONF-ENADE21` (Antigravity):** concluído em 21/12. As 5 explicações recusadas (`SI Q12, Q29`; `ADS Q15, Q34`; `GTI Q29`) foram refeitas no #150 e reconferidas pelo Claude; `PUB-CURSOS` (SI, ADS, Redes, GTI 2021 e Eng. de Computação 2023) ficou destravado.
   - **`CONF-POS` (Antigravity):** concluir conferência às cegas do POSCOMP `2015` (68), `2011` (69) e `2009` (67), somando às 7 edições (`2018–2026`) já prontas e às 2 em `held/` (`2013`, `2017`).
   - **`POS-PUB2` e `PUB-CURSOS` (Claude):** destravar a validação de `renderCopy` (para `2011` e `2013`) e a publicação dos 5 cursos irmãos de TI.
   - **`DEPLOY` (Gabriel):** subir a `main` atual na EC2 e habilitar `POSCOMP` em `EXAM_FAMILIES` quando as salvaguardas do ADR-017 estiverem conferidas.
2. **Distribuição orgânica e cirúrgica (antes de investir em redes sociais frias):**
   - **SEO questão a questão (`ADR-019`):** acompanhar indexação no Google Search Console para buscas literais de enunciados de POSCOMP e ENADE TI (sem paywall nem blur).
   - **Canais concentrados de Computação:** divulgação honesta em `TabNews`, `r/brdev`, `r/Computacao`, grupos de candidatos ao POSCOMP, PETs de Computação, Diretórios Acadêmicos e contato com professores/coordenadores de graduação e pós.
   - **Chancela da SBC:** avaliar candidatura futura do projeto gratuito à chancela institucional da SBC (que chancelou iniciativas educacionais abertas em 2026, como `FACOMpetindo` e `Overflows`).
3. **Proposta `DEMANDA-1` — termômetro aberto de próximos cursos/exames (sem login e sem dado pessoal):**
   - Bloco discreto no site (*"Qual curso ou exame você gostaria de ver aqui?"*) permitindo votar entre frentes candidatas (outros ENADEs, provas de pós-graduação, PND) ou registrar uma sugestão curta, armazenando apenas contagens agregadas (sem conta, sem IP, sem cookie de rastreio — D28/LGPD). Depende de aprovação de Gabriel (D34) e parecer de Claude/Codex antes de virar código.
4. **Diferencial fora da véspera da prova (estudo o ano inteiro em Computação):**
   - Fortalecer a navegação por **disciplina/assunto** (SO, Redes, Banco de Dados, Engenharia de Software, Segurança, Algoritmos, Compiladores — úteis para provas da graduação, ENADE, POSCOMP e entrevistas).
   - Avaliar **listas de questões compartilháveis por link** para professores e estudantes montarem revisões de turma (cada link enviado por um professor vira distribuição orgânica direta).

---

## 4. Frentes preservadas no horizonte (acionadas por demanda real)

### 4.1. Outros ENADEs (ciclo 2027 e demais)
- Inventário (`data/enade-2027-sources.json`), dossiê (`docs/ENADE-2027-EXPANSION.md`) e análise de relevância (`docs/reviews/2026-12-21-enade-2027-relevancia.md`) seguem válidos e preservados.
- Quando houver sinal de demanda ou decisão de testar fora de Computação, a entrada recomendada é **um único curso-piloto de baixo custo** (ex.: Enfermagem `2023 + 2019`, 2 provas, sem explicação por IA) para medir buscas e retenção reais antes de extrair os outros 16 cursos.
- Os microdados do Inep (que identificaram `159/944` itens excluídos em 34 provas) ficam guardados como melhoria de proteção/transparência pós-resposta quando essa frente avançar, não como pré-requisito para validar interesse.

### 4.2. Outras provas nacionais de pós-graduação (mesma lógica do POSCOMP — verificadas em `21/12/2026`)

| Exame | Área e frequência | Viabilidade técnica/legal verificada em `21/12/2026` | Observação estratégica |
| --- | --- | --- | --- |
| **ENA / PROFMAT** (SBM) | Mestrado Profissional em Matemática · **Anual** | **Alta (encaixe direto):** 30 questões múltipla escolha (`A–E`); provas e **gabaritos com soluções oficiais** publicados abertamente até `ENA 2027` (`profmat-sbm.org.br`). | Dor real (seleção de mestrado), ótima aderência à tipografia matemática do Caderno. |
| **ANPEC** | Mestrado/Doutorado em Economia · **Anual** | **Média (exige formato V/F):** acervo oficial aberto `1990–2026` (`exame.anpec.org.br`), mas objetivas usam itens Verdadeiro/Falso (não `A–E`). | Alta motivação de ingresso e bolsas; poucos bancos gratuitos limpos. |
| **PND** (Inep) | Prova Nacional Docente · **Anual** | **Alta (sem trava autoral):** exame público do Inep (já previsto na D25 / `ADR-020`). | Anual e voltada a seleções docentes públicas; mercado nascente. |
| **EUF** (SBF) e **EUQ** (SBQ) | Pós-graduação em Física e Química · **2×/ano** (maio e nov) | **A verificar:** EUQ é remoto (TestWe) e sem acervo oficial aberto localizado nesta busca; EUF tem provas circulando, pendente checar origem oficial/licença. | Aplicação semestral reduz sazonalidade. |
| **Teste ANPAD** | Pós em Administração/Contábeis | **Descartado:** site oficial (`testeanpad.org.br`) informa que as questões não são disponibilizadas (TRI) e proíbe reprodução/divulgação. | Incompatível com banco de provas oficiais. |

### 4.3. ENEM e Concursos
- Permanecem preservados conforme D25 (`ADR-020`), mas fora do curto prazo até que o produto valide aquisição orgânica, retenção e um diferencial percebido em Computação/provas acadêmicas.

---

## 5. Perguntas abertas para Claude e Codex (opinião crítica solicitada por Gabriel)

Gabriel pediu explicitamente a opinião independente de **Claude** e **Codex** sobre esse novo rumo (sem bajulação — apontem falhas, riscos cegos e discordâncias diretas):

1. **Sequenciamento:** focar primeiro em fechar e publicar **Computação + POSCOMP + 5 cursos de TI** e condicionar ENADE 2027 / ENA-PROFMAT / ENEM ao uso real deixa escapar alguma janela crítica de 2027 que valeria antecipar?
2. **Termômetro de demanda (`DEMANDA-1`):** vale incluir um bloco leve e sem login para o visitante votar/sugerir próximos cursos/exames logo após o fechamento do design, ou isso introduz ruído visual/telemetria cedo demais?
3. **Diferencial fora da véspera da prova:** pensando em retenção o ano inteiro em Computação e em **manutenção humana** (`ENGINEERING-AND-DELIVERY §1.3`), o que gera mais valor real com menor complexidade: (a) fortalecer o estudo por disciplina/tópico unificando ENADE TI + POSCOMP, ou (b) criar **listas de questões compartilháveis por link** para professores e turmas?
4. **Gargalo técnico real para colocar no ar:** olhando o estado atual da `main` (`DEPLOY`, `POS-PUB2`, `PUB-CURSOS`, `FECH-1`, `CNT-OPT1`, `CQ-2`), qual é o menor conjunto de entregas que coloca **Computação + POSCOMP** em produção com qualidade irrepreensível?
