-- OFFICIAL é o conjunto histórico de oficiais e autorais (034).
-- A escolha estrita é própria do treino parcial sem foco, como em source_shape.
ALTER TABLE practice_attempt
  DROP CONSTRAINT practice_attempt_source_check,
  ADD CONSTRAINT practice_attempt_source_check
    CHECK (source IN ('OFFICIAL', 'OFFICIAL_ONLY', 'GENERATED', 'MIXED'));
