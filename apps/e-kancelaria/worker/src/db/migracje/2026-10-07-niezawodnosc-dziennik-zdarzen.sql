-- Dziennik zdarzeń Workera (07.10.2026): zdarzenia biznesowe i błędy bez danych osobowych.
--
-- Wykonanie (danaco-nexus, PRZED wdrożeniem Workera z gałęzi niezawodnosc):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-07-niezawodnosc-dziennik-zdarzen.sql
-- Migracja jest addytywna: dotychczasowy kod Workera działa po niej bez zmian, a nowy kod bez tabeli
-- tylko loguje błąd zapisu (Workers Logs działa niezależnie).
-- Retencja: cotygodniowy zegar usuwa wpisy info starsze niż 30 dni, ostrzeżenia i błędy starsze niż 180 dni.
-- Wycofanie: DROP TABLE dziennik_zdarzen (nic jej nie wymaga) albo D1 Time Travel.

CREATE TABLE IF NOT EXISTS dziennik_zdarzen (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  poziom     TEXT NOT NULL,
  zdarzenie  TEXT NOT NULL,
  sprawa     TEXT,
  kod        TEXT,
  czas_ms    INTEGER,
  szczegoly  TEXT
);
CREATE INDEX IF NOT EXISTS dziennik_zdarzen_czas ON dziennik_zdarzen (created_at);
CREATE INDEX IF NOT EXISTS dziennik_zdarzen_zdarzenie ON dziennik_zdarzen (zdarzenie, created_at);
CREATE INDEX IF NOT EXISTS dziennik_zdarzen_sprawa ON dziennik_zdarzen (sprawa);
