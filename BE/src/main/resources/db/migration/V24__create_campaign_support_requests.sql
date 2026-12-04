CREATE TABLE campaign_support_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL REFERENCES merchants(id) ON DELETE RESTRICT,
    campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE RESTRICT,
    description TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    admin_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    cancelled_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    CONSTRAINT chk_campaign_support_request_status
        CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED')),
    CONSTRAINT chk_campaign_support_request_resolution
        CHECK ((status IN ('COMPLETED', 'REJECTED') AND resolved_at IS NOT NULL)
            OR (status NOT IN ('COMPLETED', 'REJECTED') AND resolved_at IS NULL)),
    CONSTRAINT chk_campaign_support_request_cancellation
        CHECK ((status = 'CANCELLED' AND cancelled_at IS NOT NULL)
            OR (status <> 'CANCELLED' AND cancelled_at IS NULL))
);

CREATE INDEX idx_campaign_support_requests_merchant_created
    ON campaign_support_requests(merchant_id, created_at DESC, id);
CREATE INDEX idx_campaign_support_requests_status_created
    ON campaign_support_requests(status, created_at DESC, id);
CREATE INDEX idx_campaign_support_requests_campaign
    ON campaign_support_requests(campaign_id);
