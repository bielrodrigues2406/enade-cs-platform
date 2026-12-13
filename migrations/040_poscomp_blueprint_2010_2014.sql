-- 040 · Formato do POSCOMP 2010–2014 (ADR-017). Não edita a 037 nem a 039.
-- Conferido nos cadernos oficiais de 2010 a 2014 (data/poscomp-sources.json,
-- historicalExtractionBlueprints): 70 objetivas, 5 alternativas, 4 horas e os
-- três blocos começando nas questões 1, 21 e 51. Esses cadernos foram
-- diagramados pela própria SBC e imprimem o bloco 2 como "FUNDAMENTOS DE
-- COMPUTAÇÃO" (com "de"), diferente de 2015 em diante; o rótulo segue o impresso.
-- A faixa termina em 2014 e encosta na 2015–2019 sem sobrepor. Publicar uma
-- edição continua dependendo de autorização (held/).

INSERT INTO exam_blueprint(id,exam_family_id,course_slug,modality,year_from,year_to,minutes,question_count,option_count) VALUES
  ('poscomp-computacao-2010-2014','POSCOMP','computacao',NULL,2010,2014,240,70,5);

INSERT INTO exam_blueprint_block(blueprint_id,position,label,first_number,last_number) VALUES
  ('poscomp-computacao-2010-2014',1,'Matemática',1,20),
  ('poscomp-computacao-2010-2014',2,'Fundamentos de Computação',21,50),
  ('poscomp-computacao-2010-2014',3,'Tecnologia da Computação',51,70);
