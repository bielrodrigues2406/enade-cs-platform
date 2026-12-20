-- Leitura estruturada da questão oficial (LEIT-1, ADR-021). É uma camada da
-- questão lógica: a questão N impressa na prova S tem o mesmo texto em todas
-- as versões. Publicar, corrigir ou retirar a leitura não toca na versão, nas
-- alternativas, nos recortes de página nem no gabarito.

-- Última conferência aplicada a cada questão, guardada também depois da
-- retirada. Uma conferência anterior ou conflitante não desfaz a decisão mais
-- nova, e reaplicar a mesma decisão não muda nada.
CREATE TABLE question_reading_decision (
  question_id text PRIMARY KEY,
  origin text NOT NULL DEFAULT 'OFFICIAL' CHECK (origin = 'OFFICIAL'),
  verdict text NOT NULL CHECK (verdict IN ('APPROVED', 'BLOCKED')),
  -- Resumo da leitura aprovada; a decisão de bloqueio não tem.
  reading_digest text CHECK (reading_digest ~ '^[a-f0-9]{64}$'),
  reviewer text NOT NULL CHECK (reviewer ~ '^[a-z][a-z0-9-]{1,39}$'),
  reviewed_at timestamptz NOT NULL,
  decided_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK ((verdict = 'APPROVED') = (reading_digest IS NOT NULL)),
  UNIQUE (question_id, reading_digest),
  FOREIGN KEY (question_id, origin) REFERENCES editorial_question(id, origin) ON DELETE CASCADE
);

-- Blocos e alternativas são texto puro, validados na publicação
-- (apps/api/src/question-reading.ts); o banco confere forma e tamanho.
CREATE TABLE question_reading (
  question_id text PRIMARY KEY,
  origin text NOT NULL DEFAULT 'OFFICIAL' CHECK (origin = 'OFFICIAL'),
  blocks jsonb NOT NULL CHECK (jsonb_typeof(blocks) = 'array' AND jsonb_array_length(blocks) BETWEEN 1 AND 80),
  options jsonb NOT NULL CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) BETWEEN 2 AND 5),
  reading_digest text NOT NULL CHECK (reading_digest ~ '^[a-f0-9]{64}$'),
  -- Conferência por agentes (ADR-010): quem extraiu nunca confere.
  extractor text NOT NULL CHECK (extractor ~ '^[a-z][a-z0-9-]{1,39}$'),
  reviewer text NOT NULL CHECK (reviewer ~ '^[a-z][a-z0-9-]{1,39}$'),
  reviewed_at timestamptz NOT NULL,
  review_notes text NOT NULL DEFAULT '' CHECK (char_length(review_notes) <= 2000),
  published_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK (extractor <> reviewer),
  CHECK (octet_length(blocks::text) + octet_length(options::text) <= 131072),
  FOREIGN KEY (question_id, origin) REFERENCES editorial_question(id, origin) ON DELETE CASCADE,
  -- A leitura publicada é sempre a da última aprovação. O banco confere isso
  -- no commit, porque a publicação grava a leitura e a decisão na mesma
  -- transação.
  CONSTRAINT question_reading_is_last_approval
    FOREIGN KEY (question_id, reading_digest) REFERENCES question_reading_decision(question_id, reading_digest)
    DEFERRABLE INITIALLY DEFERRED
);

-- Figuras recortadas do mesmo PDF, na ordem do índice usado pelos blocos
-- ("figure".image = position - 1). O recorte de página continua em
-- question_version_image, com a versão.
CREATE TABLE question_reading_figure (
  question_id text NOT NULL REFERENCES question_reading(question_id) ON DELETE CASCADE,
  position integer NOT NULL CHECK (position BETWEEN 1 AND 20),
  asset_sha256 text NOT NULL REFERENCES question_asset(sha256),
  source_page integer NOT NULL CHECK (source_page BETWEEN 1 AND 1000),
  box numeric(8, 2)[] NOT NULL CHECK (
    cardinality(box) = 4 AND box[1] >= 0 AND box[2] >= 0 AND box[3] > box[1] AND box[4] > box[2]
  ),
  dpi integer NOT NULL CHECK (dpi BETWEEN 72 AND 600),
  PRIMARY KEY (question_id, position)
);
CREATE INDEX question_reading_figure_asset_idx ON question_reading_figure(asset_sha256);

-- Publicar e retirar uma leitura ficam no histórico editorial, com o agente.
ALTER TABLE editorial_event DROP CONSTRAINT editorial_event_event_type_check;
ALTER TABLE editorial_event ADD CONSTRAINT editorial_event_event_type_check CHECK (event_type IN (
  'CREATED', 'EDITED', 'SUBMITTED', 'REJECTED', 'PUBLISHED', 'VERSION_CREATED',
  'READING_PUBLISHED', 'READING_WITHDRAWN'
));
