-- V20: Enforce 1-to-1 tracking link per campaign application
DROP INDEX IF EXISTS idx_tracking_links_application_id;

CREATE UNIQUE INDEX uq_tracking_links_application_id
    ON tracking_links(campaign_application_id);
