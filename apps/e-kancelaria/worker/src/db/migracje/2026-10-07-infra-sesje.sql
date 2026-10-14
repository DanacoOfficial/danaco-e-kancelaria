-- Migracja dodatku infrastruktury (07.10.2026, BEZ-9): unieważnianie sesji po stronie serwera.
--
-- Wykonanie (danaco-nexus, PRZED wdrożeniem Workera z gałęzi dodatek-infra):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-07-infra-sesje.sql
-- Migracja jest addytywna: dotychczasowy kod Workera działa po niej bez zmian, a nowy kod bez niej
-- pomija kontrolę (odczyt kolumny kończy się błędem, który trafia do dziennika) i nikogo nie wylogowuje.
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).

-- Sekunda (czas UNIX), do której włącznie sesje konta są unieważnione; NULL = brak unieważnień.
ALTER TABLE users ADD COLUMN sesje_od INTEGER;
