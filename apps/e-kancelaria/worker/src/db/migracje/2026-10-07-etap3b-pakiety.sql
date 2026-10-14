-- Migracja etapu 3b (07.10.2026): zamówienia dokupione do zakończonej sprawy
-- (Rozbudowa analizy, Lex Boost, Lex Boost+ z linku w mailu z wynikiem) oraz
-- Konsultacja ekspercka jako osobny produkt z umówieniem terminu.
--
-- Wykonanie (danaco-nexus, PRZED wdrożeniem Workera z gałęzi etap3b-pakiety):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-07-etap3b-pakiety.sql
-- Migracja jest addytywna: dotychczasowy kod Workera działa po niej bez zmian.
-- Kolejność względem etapu 3 dowolna (inne kolumny i tabele).
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).

-- Sprawa macierzysta zamówienia dokupionego; plan takiej sprawy to
-- 'rozbudowa-analizy' | 'lex-boost' | 'lex-boost-plus'.
ALTER TABLE cases ADD COLUMN parent_case_id TEXT;
CREATE INDEX IF NOT EXISTS idx_cases_parent ON cases(parent_case_id);

-- Konsultacja ekspercka (1000 zł): stan obsługi przez eksperta i umówiony termin.
-- status: oczekuje_na_potwierdzenie | potwierdzona | termin_zaproponowany | termin_ustalony | zakonczona
CREATE TABLE IF NOT EXISTS konsultacje (
  case_id         TEXT PRIMARY KEY,
  email           TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'oczekuje_na_potwierdzenie',
  terminy_klienta TEXT,
  termin          TEXT,
  forma           TEXT,
  kontakt         TEXT,
  uwagi           TEXT,
  dostep_do       INTEGER,
  odpowiedz_do    INTEGER,
  przypomniano    INTEGER,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_konsultacje_status ON konsultacje(status, created_at);
