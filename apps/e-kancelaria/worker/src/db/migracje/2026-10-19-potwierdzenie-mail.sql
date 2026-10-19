-- Migracja „potwierdzenie zamówienia” (19.10.2026, SPRZ-4):
--  - cases.potwierdzenie_mail: stan wysyłki potwierdzenia zamówienia (NULL | oczekuje | wyslane | nieudane);
--    wiadomość, której wysyłka się nie udała, czeka na cron (ponowPotwierdzeniaZamowien), na wzór wynik_mail;
--  - cases.potwierdzenie_mail_proby: liczba prób wysyłki (po 5 nieudanych: nieudane + alert operatora).
--
-- Wykonanie (PRZED wdrożeniem Workera z tą zmianą; kod toleruje brak kolumn, ale wtedy nie ponawia wysyłki):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-19-potwierdzenie-mail.sql
-- Migracja jest addytywna: dotychczasowy kod Workera działa po niej bez zmian.
-- Jednokrotna: ALTER TABLE … ADD COLUMN nie ma w SQLite wariantu IF NOT EXISTS. Przed ponownym wykonaniem
-- sprawdzić stan zapytaniem:
--   wrangler d1 execute lexai-db --remote --command "SELECT name FROM pragma_table_info('cases') WHERE name IN ('potwierdzenie_mail','potwierdzenie_mail_proby')"
-- i wykonać (--command) tylko brakujące instrukcje.
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).
ALTER TABLE cases ADD COLUMN potwierdzenie_mail TEXT;
ALTER TABLE cases ADD COLUMN potwierdzenie_mail_proby INTEGER NOT NULL DEFAULT 0;
