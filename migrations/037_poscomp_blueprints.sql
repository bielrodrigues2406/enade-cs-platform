-- 037 · Formato do POSCOMP conferido nas fontes (MULTI-2, ADR-017). Não edita a 035.
-- A 035 semeou uma faixa única de 2022 a 2026 com 5 alternativas e o terceiro
-- bloco chamado "Tecnologia da Computação". O inventário POS-INV1
-- (docs/POSCOMP-INVENTORY.md §3, data/poscomp-sources.json) conferiu editais e
-- cadernos: 5 alternativas (A–E) até 2025, 4 (A–D) a partir de 2026, e o nome
-- oficial do bloco é "Tecnologia de Computação". A quantidade de alternativas
-- vale na publicação assistida, que recusa questão fora do formato da edição.
-- Nenhuma fonte guarda o id do formato: a edição o encontra pelo ano.

-- Os blocos da faixa antiga saem junto (ON DELETE CASCADE). A remoção vem
-- antes das novas faixas, que se sobreporiam à antiga.
DELETE FROM exam_blueprint WHERE id='poscomp-computacao-2022-2026';

INSERT INTO exam_blueprint(id,exam_family_id,course_slug,modality,year_from,year_to,minutes,question_count,option_count) VALUES
  ('poscomp-computacao-2022-2025','POSCOMP','computacao',NULL,2022,2025,240,70,5),
  ('poscomp-computacao-2026','POSCOMP','computacao',NULL,2026,2100,240,70,4);

INSERT INTO exam_blueprint_block(blueprint_id,position,label,first_number,last_number) VALUES
  ('poscomp-computacao-2022-2025',1,'Matemática',1,20),
  ('poscomp-computacao-2022-2025',2,'Fundamentos da Computação',21,50),
  ('poscomp-computacao-2022-2025',3,'Tecnologia de Computação',51,70),
  ('poscomp-computacao-2026',1,'Matemática',1,20),
  ('poscomp-computacao-2026',2,'Fundamentos da Computação',21,50),
  ('poscomp-computacao-2026',3,'Tecnologia de Computação',51,70);
