ALTER TABLE ai_contents
    DROP CONSTRAINT chk_ai_generation_status;

ALTER TABLE ai_contents
    ADD CONSTRAINT chk_ai_generation_status CHECK (
        generation_status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'SUPERSEDED')
    );
