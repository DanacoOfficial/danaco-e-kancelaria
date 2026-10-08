-- Spójny limit równoległych uploadów i sprzątanie przerwanych rezerwacji.
-- Wykonać przed wdrożeniem Workera, który atomowo rezerwuje miejsce w cases.
ALTER TABLE cases ADD COLUMN file_bytes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE cases ADD COLUMN file_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE cases ADD COLUMN pliki_retencja_at INTEGER;

CREATE TABLE IF NOT EXISTS case_file_upload_reservations (
  id          TEXT PRIMARY KEY,
  case_id     TEXT NOT NULL,
  file_key    TEXT NOT NULL UNIQUE,
  size_bytes  INTEGER NOT NULL CHECK (size_bytes > 0),
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_case_file_upload_reservations_case
  ON case_file_upload_reservations(case_id, created_at);
