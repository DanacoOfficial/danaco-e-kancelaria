-- Migracja „niezawodność realizacji” (08.10.2026, poprawki po audycie zewnętrznym):
--  - cases.proba_cli: identyfikator aktywnej próby biegu silnika; most odsyła go w oddzwonieniu (API-03, API-04);
--  - analizy_cli.proba_id z indeksem unikalnym: ponowiona dostawa tego samego wyniku próby liczy się raz (API-04);
--  - cases.wynik_mail, cases.wynik_mail_proby: ponawianie wiadomości „wynik gotowy” (API-06);
--  - konsultacje.potwierdzono_at, konsultacje.powiadomiono_at: potwierdzenie eksperta niezależne od terminu (API-08)
--    i odtwarzanie powiadomień po przerwanej realizacji (API-05);
--  - zamowienia_produktow.realizacja_at: realizacja produktu po opłaceniu, wznawiana po błędzie (PŁ-02);
--  - lexarena_lista.zarezerwowano_dla / zarezerwowano_at: rabat early-access przypisany do jednego zamówienia (PŁ-05);
--  - platnosci_nadmiarowe: druga opłacona sesja tej samej sprawy albo zamówienia (PŁ-01, PŁ-09);
--  - indeksy cases(status, updated_at) i cases(updated_at) dla strażnika i retencji (PERF-02).
--
-- Wykonanie (danaco-nexus, PO wszystkich migracjach 2026-10-08 i PRZED wdrożeniem Workera z tymi poprawkami):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-08-zz-niezawodnosc-realizacji.sql
-- Migracja jest addytywna: dotychczasowy kod Workera działa po niej bez zmian.
-- Jednokrotna: ALTER TABLE … ADD COLUMN nie ma w SQLite wariantu IF NOT EXISTS. Przed ponownym wykonaniem
-- sprawdzić stan zapytaniem:
--   wrangler d1 execute lexai-db --remote --command "SELECT name FROM pragma_table_info('cases') WHERE name IN ('proba_cli','wynik_mail','wynik_mail_proby')"
-- i wykonać (--command) tylko brakujące instrukcje; CREATE … IF NOT EXISTS i UPDATE są idempotentne.
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).
ALTER TABLE cases ADD COLUMN proba_cli TEXT;
ALTER TABLE cases ADD COLUMN wynik_mail TEXT;
ALTER TABLE cases ADD COLUMN wynik_mail_proby INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_cases_status_zmiana ON cases(status, updated_at);
CREATE INDEX IF NOT EXISTS idx_cases_zmiana ON cases(updated_at);

ALTER TABLE analizy_cli ADD COLUMN proba_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS analizy_cli_proba ON analizy_cli(case_id, proba_id) WHERE proba_id IS NOT NULL;

ALTER TABLE konsultacje ADD COLUMN potwierdzono_at INTEGER;
ALTER TABLE konsultacje ADD COLUMN powiadomiono_at INTEGER;
-- Konsultacje sprzed migracji: powiadomienia już wyszły, potwierdzenie wynika ze stanu.
UPDATE konsultacje SET powiadomiono_at = created_at WHERE powiadomiono_at IS NULL;
UPDATE konsultacje SET potwierdzono_at = updated_at
  WHERE potwierdzono_at IS NULL AND status IN ('potwierdzona', 'termin_ustalony', 'zakonczona');

ALTER TABLE zamowienia_produktow ADD COLUMN realizacja_at INTEGER;
-- Zamówienia opłacone przed migracją były realizowane dotychczasowym kodem.
UPDATE zamowienia_produktow SET realizacja_at = updated_at WHERE status = 'oplacone' AND realizacja_at IS NULL;

ALTER TABLE lexarena_lista ADD COLUMN zarezerwowano_dla TEXT;
ALTER TABLE lexarena_lista ADD COLUMN zarezerwowano_at INTEGER;

CREATE TABLE IF NOT EXISTS platnosci_nadmiarowe (
  sesja_id        TEXT PRIMARY KEY,
  rodzaj          TEXT NOT NULL,
  obiekt_id       TEXT NOT NULL,
  payment_intent  TEXT,
  subscription_id TEXT,
  kwota_gr        INTEGER,
  waluta          TEXT,
  stan            TEXT NOT NULL DEFAULT 'do_zwrotu',
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_platnadm_pi ON platnosci_nadmiarowe(payment_intent);
CREATE INDEX IF NOT EXISTS idx_platnadm_obiekt ON platnosci_nadmiarowe(obiekt_id);
