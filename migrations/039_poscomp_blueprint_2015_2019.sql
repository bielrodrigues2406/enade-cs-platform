-- 039 · Formato do POSCOMP 2015–2019 (ADR-017). Não edita a 037.
-- O inventário POS-INV1 (data/poscomp-sources.json, historicalExtractionBlueprints)
-- conferiu os cadernos oficiais: 70 objetivas, 5 alternativas (A–E), 4 horas e
-- os mesmos três blocos da faixa 2022–2025. O terceiro bloco é impresso como
-- "Tecnologia da Computação" em 2015 e 2017–2019 e como "Tecnologias de
-- Computação" em 2016 (em 2022–2026, "de Computação"); o rótulo segue a maioria.
-- 2015 foi aplicado pela UFG e 2016–2019 pela Fundatec, com o mesmo formato.
-- 2020 e 2021 não tiveram prova; a faixa para em 2019 e não encosta na de 2022.
-- Com o formato no banco, as conferências dessas edições podem ser publicadas;
-- a publicação continua dependendo de autorização (held/).

INSERT INTO exam_blueprint(id,exam_family_id,course_slug,modality,year_from,year_to,minutes,question_count,option_count) VALUES
  ('poscomp-computacao-2015-2019','POSCOMP','computacao',NULL,2015,2019,240,70,5);

INSERT INTO exam_blueprint_block(blueprint_id,position,label,first_number,last_number) VALUES
  ('poscomp-computacao-2015-2019',1,'Matemática',1,20),
  ('poscomp-computacao-2015-2019',2,'Fundamentos da Computação',21,50),
  ('poscomp-computacao-2015-2019',3,'Tecnologia da Computação',51,70);
