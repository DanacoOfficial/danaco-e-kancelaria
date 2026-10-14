-- Migracja „retencja i uploady” (08.10.2026): spójny limit równoległych uploadów (rezerwacje miejsca
-- przed zapisem do R2) i znacznik przeskanowania prefiksu R2 przez retencję.
--
-- Wykonanie (danaco-nexus, PRZED wdrożeniem Workera z tej gałęzi; nowy kod uploadu bez tych kolumn zwraca 500):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-08-retencja-uploady.sql
-- Kolejność: pierwsza z migracji 2026-10-08 (dotyczy wyłącznie tabeli cases).
-- Migracja jest addytywna: dotychczasowy kod Workera działa po niej bez zmian.
-- Jednokrotna: ALTER TABLE … ADD COLUMN nie ma w SQLite wariantu IF NOT EXISTS. Przed ponownym
-- wykonaniem sprawdzić stan zapytaniem:
--   wrangler d1 execute lexai-db --remote --command "SELECT name FROM pragma_table_info('cases') WHERE name IN ('file_bytes','file_count','pliki_retencja_at')"
-- i wykonać (--command) tylko brakujące instrukcje; CREATE TABLE/INDEX IF NOT EXISTS są idempotentne.
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).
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
