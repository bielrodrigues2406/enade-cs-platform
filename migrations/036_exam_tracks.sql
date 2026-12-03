-- 036 · Trilhas: curso, áreas e pertencimento (ADR-018, MULTI-2). Não edita migrations aplicadas.
-- Um curso é dono de uma taxonomia. Uma trilha é uma família de provas
-- oferecida para um curso, com endereço público. Uma área pertence a um curso
-- (Algoritmos, Redes…) ou a uma família (Formação Geral do ENADE). A regra de
-- pertencimento fica em track_contains(), usada por todas as rotas do aluno.

-- 1. Cursos ------------------------------------------------------------------

CREATE TABLE exam_course (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z][a-z0-9-]{1,39}$'),
  name text NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 2 AND 80)
);

INSERT INTO exam_course(slug,name) VALUES ('computacao','Computação');

ALTER TABLE source_document ADD CONSTRAINT source_document_course_fk
  FOREIGN KEY (course_slug) REFERENCES exam_course(slug);
ALTER TABLE exam_blueprint ADD CONSTRAINT exam_blueprint_course_fk
  FOREIGN KEY (course_slug) REFERENCES exam_course(slug);

-- 2. Trilhas -----------------------------------------------------------------

CREATE TABLE exam_track (
  id text PRIMARY KEY CHECK (id ~ '^[a-z][a-z0-9-]{1,59}$'),
  exam_family_id text NOT NULL REFERENCES exam_family(id),
  course_slug text NOT NULL REFERENCES exam_course(slug),
  -- Endereço público da página da trilha; precisa continuar estável.
  path text NOT NULL UNIQUE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 60),
  -- Texto da página e da meta description: curto e sem promessa que o acervo não cumpre.
  description text NOT NULL CHECK (char_length(description) BETWEEN 40 AND 200),
  position integer NOT NULL UNIQUE CHECK (position BETWEEN 1 AND 999),
  UNIQUE (exam_family_id, course_slug)
);

-- O endereço começa pelo slug da família: /poscomp ou /enade/computacao. Assim
-- uma trilha nunca ocupa o caminho de uma tela do aplicativo (/provas, /questoes…).
CREATE FUNCTION validate_exam_track() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE family_slug text;
BEGIN
  SELECT slug INTO family_slug FROM exam_family WHERE id=NEW.exam_family_id;
  IF NEW.path IS DISTINCT FROM '/' || family_slug
    AND NEW.path IS DISTINCT FROM '/' || family_slug || '/' || NEW.course_slug THEN
    RAISE EXCEPTION 'Track path must be /<family> or /<family>/<course>' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER exam_track_path BEFORE INSERT OR UPDATE ON exam_track
  FOR EACH ROW EXECUTE FUNCTION validate_exam_track();

INSERT INTO exam_track(id,exam_family_id,course_slug,path,name,description,position) VALUES
  ('enade-computacao','ENADE','computacao','/enade/computacao','ENADE Computação',
   'Questões oficiais do ENADE de Computação com o gabarito do Inep, para estudar por área e fazer provas completas no tempo da prova. Gratuito.',1),
  ('poscomp','POSCOMP','computacao','/poscomp','POSCOMP',
   'Questões oficiais do POSCOMP com o gabarito da SBC, para estudar por área e fazer provas completas no tempo da prova. Gratuito; projeto independente, sem vínculo com a SBC.',2),
  ('pnd-computacao','PND','computacao','/pnd/computacao','PND Computação',
   'Questões oficiais da Prova Nacional Docente de Computação com o gabarito do Inep, para estudar por área. Gratuito.',3);

-- 3. Áreas das questões ------------------------------------------------------

CREATE TABLE question_area (
  exam_family_id text REFERENCES exam_family(id),
  course_slug text REFERENCES exam_course(slug),
  slug text NOT NULL CHECK (slug ~ '^[a-z][a-z0-9-]{1,39}$'),
  -- O nome é o topic das questões e discursivas da área.
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80 AND name=btrim(name)),
  position integer NOT NULL CHECK (position BETWEEN 1 AND 99),
  CONSTRAINT question_area_one_scope CHECK ((exam_family_id IS NULL) <> (course_slug IS NULL)),
  CONSTRAINT question_area_slug_unique UNIQUE NULLS NOT DISTINCT (exam_family_id, course_slug, slug),
  CONSTRAINT question_area_name_unique UNIQUE NULLS NOT DISTINCT (exam_family_id, course_slug, name),
  CONSTRAINT question_area_position_unique UNIQUE NULLS NOT DISTINCT (exam_family_id, course_slug, position)
);

-- Cada topic precisa ter um único dono: uma área de família não repete nome nem
-- slug de área de curso nem de outra família. Nome, slug e escopo não mudam,
-- porque as questões guardam o nome; só a posição pode ser ajustada.
CREATE FUNCTION validate_question_area() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='UPDATE' AND (NEW.name<>OLD.name OR NEW.slug<>OLD.slug
    OR NEW.exam_family_id IS DISTINCT FROM OLD.exam_family_id
    OR NEW.course_slug IS DISTINCT FROM OLD.course_slug) THEN
    RAISE EXCEPTION 'Question area name, slug and scope are immutable' USING ERRCODE='23514';
  END IF;
  IF EXISTS(
    SELECT 1 FROM question_area a
    WHERE (a.name=NEW.name OR a.slug=NEW.slug)
      AND ((a.exam_family_id IS NULL) <> (NEW.exam_family_id IS NULL)
        OR a.exam_family_id<>NEW.exam_family_id)
  ) THEN
    RAISE EXCEPTION 'A family area cannot share a name or slug with another scope' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER question_area_owner BEFORE INSERT OR UPDATE ON question_area
  FOR EACH ROW EXECUTE FUNCTION validate_question_area();

-- As 18 áreas que estavam em apps/api/src/question-areas.ts, na mesma ordem. Os
-- slugs são os do Núcleo (data/core-concepts/<slug>.json).
INSERT INTO question_area(exam_family_id,course_slug,slug,name,position) VALUES
  ('ENADE',NULL,'formacao-geral','Formação Geral',1),
  (NULL,'computacao','algoritmos','Algoritmos',1),
  (NULL,'computacao','programacao','Programação',2),
  (NULL,'computacao','teoria-computacao','Teoria da computação',3),
  (NULL,'computacao','compiladores','Compiladores',4),
  (NULL,'computacao','matematica','Matemática',5),
  (NULL,'computacao','arquitetura','Arquitetura de computadores',6),
  (NULL,'computacao','sistemas-operacionais','Sistemas operacionais',7),
  (NULL,'computacao','redes','Redes',8),
  (NULL,'computacao','sistemas-distribuidos','Sistemas distribuídos',9),
  (NULL,'computacao','banco-de-dados','Banco de dados',10),
  (NULL,'computacao','engenharia-de-software','Engenharia de software',11),
  (NULL,'computacao','ihc','Interação humano-computador',12),
  (NULL,'computacao','inteligencia-artificial','Inteligência artificial',13),
  (NULL,'computacao','computacao-grafica','Computação gráfica',14),
  (NULL,'computacao','seguranca','Segurança',15),
  (NULL,'computacao','sistemas-de-informacao','Sistemas de informação',16),
  (NULL,'computacao','sociedade-e-etica','Sociedade e ética',17);

-- 4. Curso da questão --------------------------------------------------------

ALTER TABLE editorial_question
  ADD COLUMN course_slug text NOT NULL DEFAULT 'computacao' REFERENCES exam_course(slug);

-- Oficiais já existentes herdam o curso da prova (hoje, todas são de computacao).
UPDATE editorial_question q SET course_slug=s.course_slug
  FROM source_document s WHERE s.id=q.official_exam_id AND q.course_slug<>s.course_slug;

-- A oficial recebe o curso da prova; autoral e gerada declaram o seu. Nenhuma
-- questão troca de curso depois de criada.
CREATE FUNCTION set_question_course() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='UPDATE' THEN
    IF NEW.course_slug<>OLD.course_slug THEN
      RAISE EXCEPTION 'Question course is immutable' USING ERRCODE='23514';
    END IF;
  ELSIF NEW.official_exam_id IS NOT NULL THEN
    SELECT s.course_slug INTO NEW.course_slug FROM source_document s WHERE s.id=NEW.official_exam_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER editorial_question_course BEFORE INSERT OR UPDATE ON editorial_question
  FOR EACH ROW EXECUTE FUNCTION set_question_course();

-- 5. Trilha do treino parcial ------------------------------------------------

-- NULL: treino sem trilha (todo o acervo), como antes. Prova completa e
-- simulado de formato não guardam trilha: a prova já pertence a uma.
ALTER TABLE practice_attempt
  ADD COLUMN track_id text REFERENCES exam_track(id),
  ADD CONSTRAINT practice_attempt_track_kind CHECK (track_id IS NULL OR kind='PARTIAL');

-- 6. Pertencimento -----------------------------------------------------------

-- O conteúdo (questão ou discursiva) está na trilha quando a área dele é de uma
-- família, como a Formação Geral do ENADE, e essa família é a da trilha; ou
-- quando o curso dele é o da trilha. Nos dois casos, conteúdo oficial precisa
-- ser de prova da família da trilha. content_family é NULL nas autorais e geradas.
CREATE FUNCTION track_contains(track text, content_family text, content_course text, topic text)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS(
    SELECT 1 FROM exam_track t
    LEFT JOIN question_area family_area
      ON family_area.exam_family_id IS NOT NULL AND family_area.name=topic
    WHERE t.id=track
      AND (content_family IS NULL OR content_family=t.exam_family_id)
      AND CASE WHEN family_area.exam_family_id IS NOT NULL
        THEN family_area.exam_family_id=t.exam_family_id
        ELSE content_course=t.course_slug END
  )
$$;

-- A mesma regra para uma versão de questão: a família vem da prova (só nas
-- oficiais) e o curso, da questão lógica. Uso: question_in_track($1, q).
CREATE FUNCTION question_in_track(track text, version question_version)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT track_contains(track,
    (SELECT s.exam_family_id FROM source_document s WHERE s.id=version.exam_source_id),
    (SELECT q.course_slug FROM editorial_question q WHERE q.id=version.question_id),
    version.topic)
$$;

-- E para uma discursiva, sempre oficial: família e curso vêm da prova.
CREATE FUNCTION discursive_in_track(track text, question discursive_question)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT track_contains(track, s.exam_family_id, s.course_slug, question.area)
  FROM source_document s WHERE s.id=question.exam_source_id
$$;
