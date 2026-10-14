-- Migracja etapu 3 (07.10.2026): dowód zgód konsumenta, stan płatności Stripe,
-- idempotencja webhooka, zgoda na przypomnienie o porzuconym zgłoszeniu.
--
-- Wykonanie (danaco-nexus, PRZED wdrożeniem Workera z gałęzi etap3-oferta-prawo):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-07-etap3-zgody-platnosci.sql
-- Kontrola kolizji przed indeksem unikalnym (oczekiwane 0 wierszy):
--   SELECT stripe_session_id, COUNT(*) FROM cases WHERE stripe_session_id IS NOT NULL
--     AND stripe_session_id != '' GROUP BY 1 HAVING COUNT(*) > 1;
-- Migracja jest addytywna: dotychczasowy kod Workera działa po niej bez zmian.
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).

-- Zgody złożone w formularzu zamówienia (JSON), ich wersja i czas złożenia.
ALTER TABLE cases ADD COLUMN zgody TEXT;
ALTER TABLE cases ADD COLUMN zgody_wersja TEXT;
ALTER TABLE cases ADD COLUMN zgody_at INTEGER;

-- Stan płatności niezależny od stanu analizy: oczekuje | oplacona | nieudana |
-- zwrocona | zwrocona_czesciowo | spor | spor_wygrany | spor_przegrany.
ALTER TABLE cases ADD COLUMN stripe_payment_intent TEXT;
ALTER TABLE cases ADD COLUMN platnosc TEXT;
ALTER TABLE cases ADD COLUMN platnosc_at INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cases_session_u
  ON cases(stripe_session_id)
  WHERE stripe_session_id IS NOT NULL AND stripe_session_id != '';
CREATE INDEX IF NOT EXISTS idx_cases_payment_intent ON cases(stripe_payment_intent);

-- Zdarzenia Stripe już obsłużone (identyfikator evt_…); ponowna dostawa jest pomijana.
CREATE TABLE IF NOT EXISTS stripe_zdarzenia (
  id         TEXT PRIMARY KEY,
  typ        TEXT NOT NULL,
  sprawa_id  TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS stripe_zdarzenia_czas ON stripe_zdarzenia (created_at);

-- Przypomnienie o porzuconym zgłoszeniu wyłącznie po zgodzie z formularza.
ALTER TABLE abandonment ADD COLUMN zgoda_at INTEGER;
