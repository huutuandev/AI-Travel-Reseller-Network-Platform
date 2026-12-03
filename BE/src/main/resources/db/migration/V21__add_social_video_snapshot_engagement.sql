ALTER TABLE social_video_metric_snapshots
    ADD COLUMN comments_count BIGINT CHECK (comments_count IS NULL OR comments_count >= 0),
    ADD COLUMN shares_count BIGINT CHECK (shares_count IS NULL OR shares_count >= 0);
