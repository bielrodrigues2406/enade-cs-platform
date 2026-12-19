-- As versões e a ordem já ficam em practice_item. Não persistir o texto buscado.
ALTER TABLE practice_attempt ADD COLUMN from_catalog boolean NOT NULL DEFAULT false
  CHECK (NOT from_catalog OR (kind='PARTIAL' AND source='OFFICIAL_ONLY' AND focus IS NULL));
