-- Migracja „retencja produktów” (08.10.2026): znacznik idempotentnej pseudonimizacji zamówień
-- produktów po maksymalnym okresie dokumentacji rozliczeniowej (lib/retencja.ts, krok produkty_po_okresie).
--
-- Wykonanie (danaco-nexus, PO 2026-10-08-sprzedaz-produkty i PRZED wdrożeniem Workera z tej gałęzi):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-08-z-retencja-produktow.sql
-- Migracja jest addytywna: dotychczasowy kod Workera działa po niej bez zmian.
-- Jednokrotna: przy ponownym wykonaniu pada na „duplicate column name” bez innych skutków. Stan sprawdza:
--   wrangler d1 execute lexai-db --remote --command "SELECT name FROM pragma_table_info('zamowienia_produktow') WHERE name = 'retencja_at'"
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).
ALTER TABLE zamowienia_produktow ADD COLUMN retencja_at INTEGER;
