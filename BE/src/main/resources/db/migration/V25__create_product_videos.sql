CREATE TABLE product_videos (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    public_id TEXT NOT NULL UNIQUE,
    file_name TEXT NOT NULL,
    secure_url TEXT,
    thumbnail_url TEXT,
    size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
    duration_seconds DOUBLE PRECISION NOT NULL CHECK (duration_seconds > 0),
    cleanup_after TIMESTAMPTZ,
    CONSTRAINT product_video_active_url CHECK (cleanup_after IS NOT NULL OR secure_url IS NOT NULL)
);

CREATE UNIQUE INDEX uq_product_active_video ON product_videos (product_id) WHERE cleanup_after IS NULL;
CREATE INDEX idx_product_video_cleanup ON product_videos (cleanup_after) WHERE cleanup_after IS NOT NULL;
