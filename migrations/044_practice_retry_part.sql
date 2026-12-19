-- NULL preserva a seleção mista de tentativas antigas e clientes anteriores.
ALTER TABLE practice_attempt ADD COLUMN retry_part text
  CHECK (retry_part IS NULL OR (focus IS NOT DISTINCT FROM 'RETRY' AND retry_part IN ('INCORRECT', 'UNANSWERED')));
