-- 035 · Base multiexame (ADR-017, PR 2a). Não edita migrations aplicadas.
-- Famílias de provas, formato de cada edição (blueprint) e blocos de questões.
-- Fonte das regras de família na API: apps/api/src/exam-families.ts, conferida
-- contra estas linhas em tests/exam-families.test.ts.

-- 1. Famílias de provas oficiais -------------------------------------------

CREATE FUNCTION valid_url_prefixes(prefixes text[]) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT cardinality(prefixes) BETWEEN 1 AND 20
    AND bool_and(p ~ '^https://[a-z0-9-]+(\.[a-z0-9-]+)+/([A-Za-z0-9_.-]+/)*$')
  FROM unnest(prefixes) AS p
$$;

CREATE TABLE exam_family (
  id text PRIMARY KEY CHECK (id ~ '^[A-Z][A-Z0-9_]{1,31}$'),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z][a-z0-9-]{1,31}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 40),
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 160),
  author_credit text NOT NULL CHECK (char_length(author_credit) BETWEEN 2 AND 160),
  official_url_prefixes text[] NOT NULL CHECK (valid_url_prefixes(official_url_prefixes))
);

INSERT INTO exam_family(id,slug,name,full_name,author_credit,official_url_prefixes) VALUES
  ('ENADE','enade','ENADE','Exame Nacional de Desempenho dos Estudantes','Inep', ARRAY[
    'https://download.inep.gov.br/enade/',
    'https://download.inep.gov.br/educacao_superior/enade/',
    'https://download.inep.gov.br/download/enade/',
    'https://download.inep.gov.br/download/Enade2008_RNP/',
    'https://www.gov.br/inep/']),
  ('PND','pnd','PND','Prova Nacional Docente','Inep', ARRAY[
    'https://download.inep.gov.br/pnd/',
    'https://www.gov.br/inep/']),
  ('POSCOMP','poscomp','POSCOMP','Exame Nacional para Ingresso na Pós-Graduação em Computação','SBC', ARRAY[
    'https://www.sbc.org.br/',
    'https://sbc.org.br/']);

-- 2. Fonte oficial com família e curso -------------------------------------

ALTER TABLE source_document
  ADD COLUMN exam_family_id text NOT NULL DEFAULT 'ENADE' REFERENCES exam_family(id),
  ADD COLUMN course_slug text NOT NULL DEFAULT 'computacao'
    CONSTRAINT source_document_course_slug_check CHECK (course_slug ~ '^[a-z][a-z0-9-]{1,39}$');

-- As provas da PND já importadas estavam como ENADE pelo valor padrão. Fontes
-- conferidas são imutáveis; a correção da família é a única escrita aqui.
ALTER TABLE source_document DISABLE TRIGGER source_document_immutable;
UPDATE source_document SET exam_family_id='PND'
  WHERE official_url LIKE 'https://download.inep.gov.br/pnd/%';
ALTER TABLE source_document ENABLE TRIGGER source_document_immutable;

-- URL, modalidade e ano deixam de ser regras do Inep: o prefixo vem da família.
ALTER TABLE source_document
  DROP CONSTRAINT source_document_official_url_check,
  DROP CONSTRAINT source_document_modality_check,
  DROP CONSTRAINT source_document_year_check;
ALTER TABLE source_document
  ADD CONSTRAINT source_document_official_url_check
    CHECK (official_url ~ '^https://[a-z0-9-]+(\.[a-z0-9-]+)+/[^?#[:space:]]+\.pdf$'),
  ADD CONSTRAINT source_document_modality_check
    CHECK (modality IN ('BACHARELADO','LICENCIATURA','CST','COMUM','POS_GRADUACAO','DOCENTE')),
  -- O POSCOMP começou em 2002; o ENADE, em 2004.
  ADD CONSTRAINT source_document_year_check CHECK (year BETWEEN 2002 AND 2100);

CREATE FUNCTION validate_source_family() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS(
    SELECT 1 FROM exam_family f, unnest(f.official_url_prefixes) AS prefix
    WHERE f.id=NEW.exam_family_id AND starts_with(NEW.official_url, prefix)
  ) THEN
    RAISE EXCEPTION 'Official URL does not belong to the exam family' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER source_document_family BEFORE INSERT OR UPDATE ON source_document
  FOR EACH ROW EXECUTE FUNCTION validate_source_family();

-- Família e curso também ficam fixos depois da importação.
CREATE OR REPLACE FUNCTION protect_source_document() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status='VERIFIED' OR NEW.id<>OLD.id OR NEW.sha256<>OLD.sha256
    OR NEW.official_url<>OLD.official_url OR NEW.byte_size<>OLD.byte_size
    OR NEW.page_count<>OLD.page_count OR NEW.imported_by IS DISTINCT FROM OLD.imported_by
    OR NEW.acquisition_method<>OLD.acquisition_method
    OR NEW.retrieval_url IS DISTINCT FROM OLD.retrieval_url
    OR NEW.exam_family_id<>OLD.exam_family_id OR NEW.course_slug<>OLD.course_slug THEN
    RAISE EXCEPTION 'Source artifacts and verified metadata are immutable' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;

-- 3. Proveniência: crédito da família e prova e gabarito da mesma família ---

CREATE OR REPLACE FUNCTION validate_official_provenance() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE exam source_document%ROWTYPE; answer_key source_document%ROWTYPE;
  parent editorial_question%ROWTYPE; family exam_family%ROWTYPE;
BEGIN
  IF NEW.origin <> 'OFFICIAL' THEN
    IF NEW.exam_source_id IS NOT NULL OR NEW.key_source_id IS NOT NULL OR NEW.source_page IS NOT NULL
      OR NEW.source_question_number IS NOT NULL OR NEW.key_page IS NOT NULL THEN
      RAISE EXCEPTION 'Only official versions have official provenance' USING ERRCODE='23514';
    END IF;
    RETURN NEW;
  END IF;
  SELECT * INTO exam FROM source_document WHERE id=NEW.exam_source_id;
  SELECT * INTO answer_key FROM source_document WHERE id=NEW.key_source_id;
  SELECT * INTO parent FROM editorial_question WHERE id=NEW.question_id;
  SELECT * INTO family FROM exam_family WHERE id=exam.exam_family_id;
  IF exam.id IS NULL OR answer_key.id IS NULL OR exam.kind<>'EXAM' OR answer_key.kind<>'ANSWER_KEY'
    OR exam.status<>'VERIFIED' OR answer_key.status<>'VERIFIED' OR NOT answer_key.is_final
    OR exam.year<>answer_key.year OR exam.area<>answer_key.area OR exam.modality<>answer_key.modality
    OR exam.exam_family_id<>answer_key.exam_family_id OR exam.course_slug<>answer_key.course_slug
    OR NEW.source_page IS NULL OR NEW.source_page NOT BETWEEN 1 AND exam.page_count
    OR NEW.key_page IS NULL OR NEW.key_page NOT BETWEEN 1 AND answer_key.page_count
    OR NEW.source_question_number IS NULL OR NEW.source_question_number NOT BETWEEN 1 AND 1000
    OR NEW.exam_source_id IS DISTINCT FROM parent.official_exam_id
    OR NEW.source_question_number IS DISTINCT FROM parent.official_question_number
    OR NEW.author_credit IS DISTINCT FROM family.author_credit
    OR COALESCE(length(btrim(NEW.explanation_credit)),0) NOT BETWEEN 1 AND 160
    OR NEW.demonstration THEN
    RAISE EXCEPTION 'Official versions require matching verified source documents and attribution' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;

-- 4. Formato da prova por família, curso, modalidade e faixa de anos -------

CREATE TABLE exam_blueprint (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]{2,59}$'),
  exam_family_id text NOT NULL REFERENCES exam_family(id),
  course_slug text NOT NULL CHECK (course_slug ~ '^[a-z][a-z0-9-]{1,39}$'),
  -- NULL vale para todas as modalidades; uma linha com modalidade tem precedência.
  modality text CHECK (modality IN ('BACHARELADO','LICENCIATURA','CST','COMUM','POS_GRADUACAO','DOCENTE')),
  year_from integer NOT NULL CHECK (year_from BETWEEN 2002 AND 2100),
  year_to integer NOT NULL CHECK (year_to BETWEEN 2002 AND 2100),
  minutes integer NOT NULL CHECK (minutes BETWEEN 30 AND 600),
  -- NULL quando o número de objetivas variou nas edições da faixa.
  question_count integer CHECK (question_count BETWEEN 1 AND 200),
  option_count integer NOT NULL CHECK (option_count BETWEEN 2 AND 5),
  CHECK (year_to >= year_from)
);

CREATE TABLE exam_blueprint_block (
  blueprint_id text NOT NULL REFERENCES exam_blueprint(id) ON DELETE CASCADE,
  position integer NOT NULL CHECK (position BETWEEN 1 AND 20),
  label text NOT NULL CHECK (char_length(label) BETWEEN 2 AND 80),
  first_number integer NOT NULL CHECK (first_number BETWEEN 1 AND 200),
  last_number integer NOT NULL CHECK (last_number BETWEEN 1 AND 200),
  PRIMARY KEY (blueprint_id, position),
  UNIQUE (blueprint_id, label),
  CHECK (last_number >= first_number)
);

-- Faixas de anos não se sobrepõem para a mesma família, curso e modalidade.
CREATE FUNCTION validate_exam_blueprint() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS(
    SELECT 1 FROM exam_blueprint b
    WHERE b.id<>NEW.id AND b.exam_family_id=NEW.exam_family_id AND b.course_slug=NEW.course_slug
      AND b.modality IS NOT DISTINCT FROM NEW.modality
      AND b.year_from<=NEW.year_to AND NEW.year_from<=b.year_to
  ) THEN
    RAISE EXCEPTION 'Exam blueprint years overlap' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER exam_blueprint_overlap BEFORE INSERT OR UPDATE ON exam_blueprint
  FOR EACH ROW EXECUTE FUNCTION validate_exam_blueprint();

-- Blocos sem sobreposição, dentro do número de questões e em ordem.
CREATE FUNCTION validate_exam_blueprint_block() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE blueprint exam_blueprint%ROWTYPE;
BEGIN
  SELECT * INTO blueprint FROM exam_blueprint WHERE id=NEW.blueprint_id;
  IF NEW.last_number > COALESCE(blueprint.question_count, 200) OR EXISTS(
    SELECT 1 FROM exam_blueprint_block b
    WHERE b.blueprint_id=NEW.blueprint_id AND b.position<>NEW.position
      AND (b.first_number<=NEW.last_number AND NEW.first_number<=b.last_number
        OR (b.position<NEW.position) <> (b.first_number<NEW.first_number))
  ) THEN
    RAISE EXCEPTION 'Exam blueprint blocks overlap or leave the exam' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER exam_blueprint_block_range BEFORE INSERT OR UPDATE ON exam_blueprint_block
  FOR EACH ROW EXECUTE FUNCTION validate_exam_blueprint_block();

-- Formato de uma edição: a linha da modalidade, se houver; senão a geral.
CREATE FUNCTION exam_blueprint_for(family text, course text, edition_modality text, edition_year integer)
RETURNS SETOF exam_blueprint LANGUAGE sql STABLE AS $$
  SELECT * FROM exam_blueprint b
  WHERE b.exam_family_id=family AND b.course_slug=course
    AND edition_year BETWEEN b.year_from AND b.year_to
    AND (b.modality IS NULL OR b.modality=edition_modality)
  ORDER BY b.modality IS NULL
  LIMIT 1
$$;

INSERT INTO exam_blueprint(id,exam_family_id,course_slug,modality,year_from,year_to,minutes,question_count,option_count) VALUES
  -- Até 2025 o número de objetivas de Computação variou (cadernos compartilhados em 2005–2011).
  ('enade-computacao-2004-2025','ENADE','computacao',NULL,2004,2025,240,NULL,5),
  ('enade-computacao-2026','ENADE','computacao',NULL,2026,2100,240,45,4),
  ('pnd-computacao-2025','PND','computacao',NULL,2025,2100,240,NULL,4),
  -- Formato a confirmar nos PDFs do inventário POS-INV1; correção entra por nova migration.
  ('poscomp-computacao-2022-2026','POSCOMP','computacao',NULL,2022,2026,240,70,5);

INSERT INTO exam_blueprint_block(blueprint_id,position,label,first_number,last_number) VALUES
  ('enade-computacao-2026',1,'Formação Geral',1,15),
  ('enade-computacao-2026',2,'Componente específico',16,45),
  ('poscomp-computacao-2022-2026',1,'Matemática',1,20),
  ('poscomp-computacao-2022-2026',2,'Fundamentos da Computação',21,50),
  ('poscomp-computacao-2022-2026',3,'Tecnologia da Computação',51,70);

-- 5. Prova completa com até 200 questões (POSCOMP tem 70) -------------------

ALTER TABLE practice_attempt DROP CONSTRAINT practice_attempt_kind_shape;
ALTER TABLE practice_attempt ADD CONSTRAINT practice_attempt_kind_shape CHECK (
  (kind='PARTIAL' AND size BETWEEN 1 AND 30 AND exam_source_id IS NULL AND format_year IS NULL)
  OR (kind='EDITION' AND size BETWEEN 1 AND 200 AND area IS NULL AND exam_source_id IS NOT NULL
      AND deadline_at IS NOT NULL AND format_year IS NULL)
  OR (kind='FORMAT' AND size=45 AND area IS NULL AND exam_source_id IS NULL AND format_year IS NOT NULL AND format_year=2026
      AND deadline_at IS NOT NULL)
);
ALTER TABLE practice_item DROP CONSTRAINT practice_item_position_check;
ALTER TABLE practice_item ADD CONSTRAINT practice_item_position_check CHECK (position BETWEEN 1 AND 200);
