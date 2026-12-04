-- POS-IMP1: fonte que a organizadora não publicou em PDF (ADR-017).
-- A SBC não publicou o gabarito do POSCOMP 2023 nem a prova e o gabarito de
-- 2025 e 2026; os PDFs existem só na cópia catalogada (espelho fixado no
-- commit, com SHA-256 conferido). Para esses documentos, a URL oficial passa a
-- ser a página do exame na organizadora, e só vale com obtenção por cópia
-- (MIRROR): sem PDF na organizadora, não há download direto a registrar.

ALTER TABLE exam_family
  ADD COLUMN official_page_url text
    CHECK (official_page_url ~ '^https://[a-z0-9-]+(\.[a-z0-9-]+)+/[^?#[:space:]]*$');

UPDATE exam_family SET official_page_url='https://www.sbc.org.br/poscomp/' WHERE id='POSCOMP';

-- O formato de PDF sai da CHECK e vai para o gatilho da família, que conhece a
-- página oficial. A CHECK continua barrando credenciais, consulta e fragmento.
ALTER TABLE source_document DROP CONSTRAINT source_document_official_url_check;
ALTER TABLE source_document
  ADD CONSTRAINT source_document_official_url_check
    CHECK (official_url ~ '^https://[a-z0-9-]+(\.[a-z0-9-]+)+/[^?#[:space:]]*$');

CREATE OR REPLACE FUNCTION validate_source_family() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE family exam_family%ROWTYPE;
BEGIN
  SELECT * INTO family FROM exam_family WHERE id=NEW.exam_family_id;
  IF NEW.official_url ~ '\.pdf$' THEN
    IF NOT EXISTS(SELECT 1 FROM unnest(family.official_url_prefixes) AS prefix WHERE starts_with(NEW.official_url, prefix)) THEN
      RAISE EXCEPTION 'Official URL does not belong to the exam family' USING ERRCODE='23514';
    END IF;
  ELSIF family.official_page_url IS NULL OR NEW.official_url<>family.official_page_url THEN
    RAISE EXCEPTION 'Official URL must be a PDF of the exam family or its official page' USING ERRCODE='23514';
  ELSIF NEW.acquisition_method<>'MIRROR' THEN
    RAISE EXCEPTION 'The official page is accepted only for a catalogued mirror copy' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
