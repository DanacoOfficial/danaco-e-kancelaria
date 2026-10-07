-- Migracja dodatku infrastruktury (07.10.2026, INFRA-4): stan niezależnego obserwatora serwera w Workerze.
--
-- Wykonanie (danaco-nexus, przed albo razem z wdrożeniem Workera z gałęzi dodatek-infra):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-07-infra-obserwator.sql
-- Migracja jest addytywna (nowa tabela). Bez niej obserwator niczego nie wysyła i tylko pisze błąd do dziennika Workera.
-- Wycofanie: DROP TABLE kontrola_origin; (kod obserwatora jest wtedy bezczynny).

CREATE TABLE IF NOT EXISTS kontrola_origin (
  nazwa         TEXT PRIMARY KEY,  -- punkt kontroli (np. „strona (api/health)")
  bledy         INTEGER NOT NULL DEFAULT 0,  -- kolejne przebiegi crona z błędem
  od            INTEGER,           -- początek serii błędów (ms)
  ostatni_alarm INTEGER            -- czas ostatniej wiadomości o awarii (ms); NULL = brak otwartego alarmu
);
