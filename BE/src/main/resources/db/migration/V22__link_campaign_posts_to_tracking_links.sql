ALTER TABLE reseller_campaign_posts
    ADD COLUMN tracking_link_id UUID REFERENCES tracking_links(id) ON DELETE RESTRICT;

CREATE INDEX idx_rcp_tracking_link_id ON reseller_campaign_posts(tracking_link_id);
