-- Lista oczekujących LexArena z potwierdzeniem adresu (pełne debugowanie 08.10.2026): formularz witryny wpisywał
-- dowolny adres na listę z rabatem early-access i wysyłał na niego wiadomość, bez udziału właściciela adresu.
--
-- Kolumny lexarena_lista:
--   token_hash     — SHA-256 odsyłacza potwierdzającego (wpis z formularza); NULL = wpis sprzed tej zmiany;
--   potwierdzono_at — chwila kliknięcia odsyłacza.
-- Rabat przysługuje wpisowi bez tokenu (sprzed zmiany) albo potwierdzonemu (worker/src/lib/produkty.ts, cenaProduktu).
--
-- Wykonanie (po zatwierdzeniu, PRZED wdrożeniem Workera z potwierdzeniem listy):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-09-zz-lexarena-potwierdzenie.sql

ALTER TABLE lexarena_lista ADD COLUMN token_hash TEXT;
ALTER TABLE lexarena_lista ADD COLUMN potwierdzono_at INTEGER;
