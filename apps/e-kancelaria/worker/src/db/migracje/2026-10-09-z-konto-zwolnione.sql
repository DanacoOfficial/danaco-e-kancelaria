-- Analiza zwolniona z przestrzeni konta przez użytkownika: retencja usuwa jej treść po 30 dniach
-- i nie przenosi jej z powrotem do przestrzeni automatycznie. Ponowne „Zachowaj” czyści znacznik.
--
-- Wykonanie (po zatwierdzeniu, po 2026-10-09-konta-klientow.sql, PRZED wdrożeniem Workera):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-09-z-konto-zwolnione.sql

ALTER TABLE cases ADD COLUMN konto_zwolniona_at INTEGER;
