-- 041 · Formato do POSCOMP 2009 (ADR-017). Não edita a 037, a 039 nem a 040.
-- Conferido na capa e nos rótulos do caderno oficial de 2009 (data/poscomp-sources.json,
-- historicalExtractionBlueprints): 70 objetivas, 5 alternativas, 4 horas e os três
-- blocos começando nas questões 1, 21 e 51, com o bloco 2 impresso como
-- "Fundamentos da Computação". As capas de 2004 a 2008 dividem os blocos de outro
-- jeito, então a faixa fica só em 2009 e encosta na 2010–2014 sem sobrepor.
-- Publicar uma edição continua dependendo de autorização (held/).

INSERT INTO exam_blueprint(id,exam_family_id,course_slug,modality,year_from,year_to,minutes,question_count,option_count) VALUES
  ('poscomp-computacao-2009','POSCOMP','computacao',NULL,2009,2009,240,70,5);

INSERT INTO exam_blueprint_block(blueprint_id,position,label,first_number,last_number) VALUES
  ('poscomp-computacao-2009',1,'Matemática',1,20),
  ('poscomp-computacao-2009',2,'Fundamentos da Computação',21,50),
  ('poscomp-computacao-2009',3,'Tecnologia da Computação',51,70);
