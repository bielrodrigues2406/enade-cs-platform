# O que mudou e o que ainda falta

Os números seguem o [inventário da revisão independente](../essencial/comparativo/Inventario-para-revisao.txt). **Atual** mostra intervenção ou registro direto nesta rodada. **Anterior** aponta para uma evidência da base. **Aberto** ainda precisa de avaliação específica. Os links para testes identificam comportamentos que merecem proteção, sem atribuir aprovação visual a um teste funcional.

**P0** envolve acesso à tarefa, confiança na correção ou perda de trabalho. **P1** é refinamento antes de escalar a jornada relacionada. **P2** pode acompanhar um piloto. A implantação deve ser decidida por entrega, sem tratar os 42 estados como uma única aprovação.

| Nº | Tela ou estado | Evidência e limite | Próxima verificação |
| --- | --- | --- | --- |
| 01 | Visitante | Atual · [provas e busca](telas/entrada-390.webp) | P1 · Em 3 s, descobrir se a pessoa identifica o acervo e que pode começar sem conta. |
| 02 | Capas em pausa | Atual · filmes e [referência WebKit](../fechamento/webkit.webp) | P1 · Repetir em iPhone físico com conexão lenta e primeira visita sem cache. |
| 03 | Estante | Atual · [ENADE](telas/anos-390.webp) e [POSCOMP](telas/poscomp-390.webp) | P1 · Provar que o primeiro foco chega à escolha correta com 30 cursos. |
| 04 | Área do curso | Anterior · [rota pública](../../../tests/production/public-pages.spec.ts) | P1 · Distinguir curso de modalidade quando a mesma família ocupar várias áreas. |
| 05 | Mapa da prova | Atual · [edição](telas/edicao-390.webp) | P0 · Confirmar leitura das lacunas sem depender de cor nem deslocar a numeração. |
| 06 | Retorno neste aparelho | [Questão em andamento](../indice-da-entrada/telas/retorno-390.webp) e [após uma resposta errada](telas/volta-390.webp) | P0 · Testar aparelho compartilhado e armazenamento negado, incluindo a troca entre identidades. |
| 07 | Conta em outro aparelho | Aberto · [marcador local](../../../apps/web/src/resume.service.ts) | P1 · Definir conflito entre marcadores. Separar um rascunho de uma resposta confirmada. |
| 08 | Fichário e foco | Atual · [menu](telas/menu-390.webp), [leitura](telas/leitura-390.webp) | P0 · Percorrer em VoiceOver e TalkBack. Esc e foco pelo teclado desktop cobrem parte do fluxo. |
| 09 | Troca de prova | [Entrada logada](telas/inicio-390.webp) e [consulta a duas provas](../salvas/README.md) | P1 · Repetir a troca efetiva durante uma sessão com marcador em cada trilha. A consulta preserva a prova ativa. |
| 10 | Cabeçalho e rodapé | Atual · [390](telas/conferencia-390.webp), [1440](telas/conferencia-1440.webp) | P1 · Checar foco ao inverter a rolagem com teclado virtual e ao mudar a orientação. |
| 11 | Banco | [Duas modalidades](telas/busca-390.webp) e [paginação por versão](../indice-da-entrada/telas/proxima-390.webp) | P1 · Comparar o tempo para achar um item na busca pública e no banco interno. |
| 12 | Filtros, salvas e erros | [Antes e depois](../salvas/comparacao.webp), [desfazer](../salvas/telas/remover-390.webp) e [teclado](../../../tests/production/landing.spec.ts) | P1 · Testar a descoberta do marcador com estudantes e a [lista extensa](../salvas/lista-longa.webp) em aparelho modesto. Salvas ainda lê a coleção completa no navegador. |
| 13 | Prévia e retorno | Anterior · [catálogo](../../../tests/browser/catalog.spec.ts) | P1 · Recuperar posição, filtro e foco também após abrir uma figura e voltar pelo navegador. |
| 14 | Original e figura | [Consulta no visor](../leitura-original/telas/texto-390.webp) e [cinco casos](../leitura-original/README.md) | P0 · Fonte pequena. Comparar texto conferido e figura isolada com o documento. Nunca promover OCR não validado. |
| 15 | Seleção e confirmação | [Resposta junto à figura](../leitura-original/telas/alternativas-390.webp) e [folha](telas/marcas-390.webp) | P0 · Testar leitura da letra em voz alta e desmarcação. Identificador da opção pode diferir da letra. |
| 16 | Correção | [B e C no visor](../leitura-original/telas/resposta-390.webp) e [C e E](telas/correcao-390.webp) | P0 · Identificar escolha e gabarito sem a frase duplicada, inclusive sem cor. |
| 17 | Explicação | Anterior · [caso com conceito](../fechamento/telas/conceito-390.webp) | P1 · Medir distância até a justificativa. Separar comparação literal de uma explicação revisada. |
| 18 | Comparação e evolução | Anterior · [comparação a pedido](../../../tests/production/public-pages.spec.ts) | P1 · Distinguir memorização de aplicar o fundamento em outra prova. |
| 19 | Resultado e próxima | Atual para o papel · [conferência](telas/conferencia-390.webp) | P0 · Deixar claro o denominador quando há anuladas ou ausentes. Revalidar encerramento de sessão digital. |
| 20 | Biblioteca e fichas | Anterior · [índice](../fechamento/telas/biblioteca-390.webp) e [lição](../fechamento/telas/licao-390.webp) | P1 · Avaliar cada ilustração pela compreensão do conceito e reduzir a distância à próxima oficial. |
| 21 | Flashcards | Aberto · [exercícios de memória](../../../tests/browser/engagement.spec.ts) | P2 · Checar quantos gestos separam revelar, avaliar e avançar. |
| 22 | Caderno de erros | Anterior · [lista](../fechamento/telas/erro-390.webp) | P1 · Não inserir erro da folha sem uma tentativa confirmada. Verificar fila vazia e revisão vencida. |
| 23 | Progresso e Dudu | Aberto · [movimento](../../../tests/browser/mascot-motion.spec.ts) | P2 · Confirmar opção desativada na primeira pintura e custo das poses na rede lenta. |
| 24 | Configurar treino | Anterior · [treino](../fechamento/telas/treino-390.webp) | P1 · Verificar se o aluno percebe origem e quantidade elegível antes de começar. |
| 25 | Prova completa | Aberto · [cronômetro](../../../tests/browser/exam.spec.ts) | P0 · Verificar aviso de saída, retomada e perda de conexão na última questão. |
| 26 | Gabarito e folha | Atual · [marcas](telas/marcas-390.webp), [lacunas](telas/lacunas-390.webp), [salvar](telas/salvar-390.webp) | P0 · Medir erros de transposição, sobretudo ao atravessar uma lacuna. A folha digital de simulado é outro fluxo. |
| 27 | Discursivas | Anterior · [leitor](../fechamento/telas/discursiva-390.webp) | P0 · Conferir em aparelho real com teclado aberto, rascunho e falha de rede. |
| 28 | Entrar e cadastrar | Anterior · [conta](../fechamento/telas/conta-390.webp) | P0 · Projetar escolha explícita sobre respostas de visitante antes de entrar em conta existente. |
| 29 | Recuperação e perfil | Aberto · [contas](../../../tests/browser/accounts.spec.ts) | P1 · Percorrer recuperação de acesso, inclusive links vencidos e erros, sem expor cadastro. |
| 30 | Preferências | Atual · [Aa](telas/leitura-390.webp) | P1 · Verificar contraste de cada família, zoom de navegador e configuração do sistema juntos. |
| 31 | Ajuda e novidades | Aberto · [novidades](../../../tests/browser/news.spec.ts) | P2 · Ajudar a encontrar as salvas sem sobrepor avisos à leitura. |
| 32 | Carregamento e rede | Atual para a folha · [tentativa após 503 e falha ao salvar](../../../tests/production/landing.spec.ts) | P0 · Medir a tela intermediária nas mudanças de rota com 4G lento. |
| 33 | Manutenção e 404 | Aberto · [mensagens](../../../tests/browser/service-messages.spec.ts) | P1 · Retornar ao curso em URL antiga sem sugerir que o estudante perdeu o histórico. |
| 34 | Administração | Aberto · [papéis](../../../tests/browser/admin.spec.ts) | P1 · Prototipar cadastro de família, prévia sem arte, contraste e permissão de publicação separada. |
| 35 | Curadoria e importação | Atual apenas nos textos de lote unitário · [conferência](../../../tests/browser/curation.spec.ts), [lote](../../../tests/browser/exam-import.spec.ts) | P0 · Conferir contagem, reenvio e estado depois de publicar em conexão instável. |
| 36 | ENEM e OAB | Atual apenas na descoberta · [regra](../../../apps/web/src/discovery.ts) | P0 · Validar equivalências, direitos e gabaritos antes de oferecer acesso. Não houve importação. |
| 37 | Conta nova | Atual · [assunto e troca de prova](telas/inicio-390.webp) | P1 · Medir se a primeira sugestão parece uma escolha imposta a quem busca outra família. |
| 38 | Conta com marcador | Atual · [retomar](telas/retomar-390.webp) | P1 · Testar concorrência com treino em curso e revisão pendente, sem repetir a ação. |
| 39 | Início após correção | Atual · [visitante](telas/volta-390.webp) | P0 · Verificar a prioridade de rever a resposta ou passar à próxima quando houver uma seguinte. |
| 40 | Biblioteca em POSCOMP | Anterior · [áreas](../fechamento/telas/area-390.webp) | P1 · Conferir trilha ativa, fontes e ausência de pesos de outra prova a cada troca. |
| 41 | Retomar lição | Anterior · [retomada](../../../tests/browser/resume.spec.ts) | P1 · Testar retorno ao ponto lido em lição longa. Abrir o título sozinho pode ser insuficiente. |
| 42 | Após refazer | [Refazer sem seleção no visor](../../../tests/browser/image-question.spec.ts) | P0 · Medir se a comparação com a tentativa anterior é compreendida depois da confirmação. |
