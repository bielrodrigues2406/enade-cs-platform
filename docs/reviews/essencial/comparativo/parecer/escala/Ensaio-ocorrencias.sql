-- Caderno · teste isolado de identidade e histórico. PostgreSQL 17.
-- Usar apenas em base de teste. Não é uma migration. Não lê nem grava dados da aplicação.
-- A correspondência Azul 70 / Amarelo 85 é da ADR-020. Demais IDs, gabaritos e
-- alterações são sintéticos. Não reproduzem documentos ou resultados do Inep.
BEGIN;
SET LOCAL search_path TO pg_temp;
CREATE TEMP TABLE booklet_demo (
  id text PRIMARY KEY,
  exam text NOT NULL, edition text NOT NULL, application text NOT NULL,
  day smallint NOT NULL CHECK(day>0), code text NOT NULL,
  UNIQUE (exam,edition,application,day,code)
);
CREATE TEMP TABLE item_demo (
  id text PRIMARY KEY,
  authority text NOT NULL, source_item text NOT NULL, revision int NOT NULL CHECK(revision>0),
  UNIQUE(authority,source_item,revision)
);
CREATE TEMP TABLE occurrence_demo (
  id text PRIMARY KEY, booklet text NOT NULL REFERENCES booklet_demo,
  item text NOT NULL REFERENCES item_demo,
  printed_number integer NOT NULL CHECK(printed_number>0),
  language text CHECK(language IS NULL OR language IN ('en','es')),
  UNIQUE NULLS NOT DISTINCT (booklet,printed_number,language)
);
CREATE TEMP TABLE key_demo (
  occurrence text NOT NULL REFERENCES occurrence_demo,
  revision int NOT NULL CHECK(revision>0),
  stage text NOT NULL CHECK(stage IN ('preliminar','definitivo','anulada')),
  official_option text,
  CHECK((stage='anulada')=(official_option IS NULL)),
  PRIMARY KEY(occurrence,revision)
);
CREATE TEMP TABLE attempt_demo (
  seq int PRIMARY KEY, student text NOT NULL, track text NOT NULL,
  occurrence text NOT NULL, revision int NOT NULL, option_id text NOT NULL,
  FOREIGN KEY(occurrence,revision) REFERENCES key_demo(occurrence,revision)
);
INSERT INTO booklet_demo VALUES
 ('az','ENEM','2025','regular',1,'1'),('am','ENEM','2025','regular',1,'2'),
 ('outro','ENEM','2025','outra',1,'1');
INSERT INTO item_demo VALUES
 ('v1','demonstracao','comum',1),('v2','demonstracao','comum',2),
 ('i','demonstracao','ingles',1),('e','demonstracao','espanhol',1);
INSERT INTO occurrence_demo VALUES
 ('a','az','v1',70,NULL),('b','am','v1',85,NULL),('c','outro','v2',70,NULL),
 ('d','az','i',1,'en'),('e','az','e',1,'es');
INSERT INTO key_demo VALUES ('a',1,'preliminar','op-x'),('b',1,'definitivo','op-y');
INSERT INTO attempt_demo VALUES (1,'p1','t1','a',1,'op-x'),(2,'p1','t1','b',1,'op-y'),
 (3,'p2','t1','a',1,'op-z'),(4,'p1','t2','b',1,'op-x');
INSERT INTO key_demo VALUES ('a',2,'definitivo','op-y'),('a',3,'anulada',NULL);
DO $$
BEGIN
 IF (SELECT count(*) FROM occurrence_demo WHERE booklet='az' AND printed_number=1)<>2 THEN
   RAISE EXCEPTION 'línguas colidiram'; END IF;
 IF (SELECT count(DISTINCT booklet) FROM occurrence_demo WHERE printed_number=70)<>2 THEN
   RAISE EXCEPTION 'aplicações colidiram'; END IF;
 BEGIN
   INSERT INTO occurrence_demo VALUES ('repetida','az','v2',70,NULL);
   RAISE EXCEPTION 'posição sem língua duplicada';
 EXCEPTION WHEN unique_violation THEN NULL; END;
 BEGIN
   INSERT INTO occurrence_demo VALUES ('repetida','az','v2',1,'en');
   RAISE EXCEPTION 'posição de língua duplicada';
 EXCEPTION WHEN unique_violation THEN NULL; END;
 BEGIN
   INSERT INTO attempt_demo VALUES (5,'p1','t1','b',2,'op-z');
   RAISE EXCEPTION 'aceitou versão da chave de outra ocorrência';
 EXCEPTION WHEN foreign_key_violation THEN NULL; END;
 BEGIN
   INSERT INTO key_demo VALUES ('a',4,'anulada','op-qualquer');
   RAISE EXCEPTION 'anulada com opção';
 EXCEPTION WHEN check_violation THEN NULL; END;
 IF (SELECT count(*) FROM attempt_demo WHERE student='p1' AND track='t1')<>2 THEN
   RAISE EXCEPTION 'escopo do histórico'; END IF;
 IF (SELECT count(DISTINCT (authority,source_item)) FROM attempt_demo a
     JOIN occurrence_demo o ON o.id=a.occurrence JOIN item_demo i ON i.id=o.item
     WHERE a.student='p1' AND a.track='t1')<>1 THEN RAISE EXCEPTION 'cores duplicaram cobertura'; END IF;
 IF (SELECT count(*) FROM item_demo WHERE authority='demonstracao' AND source_item='comum')<>2 THEN
   RAISE EXCEPTION 'perda de versões'; END IF;
 IF NOT EXISTS (SELECT 1 FROM attempt_demo JOIN key_demo USING(occurrence,revision)
                WHERE seq=1 AND stage='preliminar' AND option_id=official_option) THEN
   RAISE EXCEPTION 'perda do gabarito da tentativa'; END IF;
END $$;
SELECT '10 verificações concluídas' AS resultado;
ROLLBACK;
