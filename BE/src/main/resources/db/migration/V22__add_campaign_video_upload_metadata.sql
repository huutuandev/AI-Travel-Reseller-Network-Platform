ALTER TABLE ai_contents
    ADD COLUMN original_file_name VARCHAR(255),
    ADD COLUMN media_type VARCHAR(100),
    ADD COLUMN file_size_bytes BIGINT,
    ADD COLUMN storage_key VARCHAR(100),
    ADD COLUMN support_request_id UUID REFERENCES campaign_support_requests(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX uq_ai_contents_storage_key ON ai_contents(storage_key) WHERE storage_key IS NOT NULL;
CREATE INDEX idx_ai_contents_support_request_id ON ai_contents(support_request_id);
