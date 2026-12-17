ALTER TABLE screenshots
  ADD COLUMN content_type text NOT NULL DEFAULT 'image/png',
  ADD COLUMN file_size_bytes bigint NOT NULL DEFAULT 0
    CHECK (file_size_bytes BETWEEN 0 AND 10485760),
  ADD COLUMN upload_complete boolean NOT NULL DEFAULT false;

CREATE INDEX screenshots_upload_status_idx
  ON screenshots (upload_complete, created_at);
