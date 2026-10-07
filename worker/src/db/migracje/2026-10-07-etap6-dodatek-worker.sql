-- Migracja dodatku Workera (07.10.2026): czas biegu z kolejką w rejestrze silnika,
-- przeliczenie licznika opłaconych spraw, tokeny dostępu dla spraw sprzed tokenów
-- i data stanu bazy RAG w meta.
--
-- Wykonanie (danaco-nexus, PRZED wdrożeniem Workera z gałęzi dodatek-worker):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-07-etap6-dodatek-worker.sql
-- Kolumna jest addytywna: dotychczasowy kod Workera działa po migracji bez zmian,
-- a nowy kod zapisuje biegi także przed migracją (zapis bez kolumny jako zapas).
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).

-- Czas od zlecenia do oddzwonienia mostu, razem z oczekiwaniem w kolejce silnika.
-- czas_ms to wyłącznie bieg silnika, więc przy kolejce był prawie o połowę krótszy
-- od czasu, który widzi most i strażnik.
ALTER TABLE analizy_cli ADD COLUMN czas_calkowity_ms INTEGER;

-- Licznik opłaconych spraw konta liczony z tabeli cases (te same reguły co kod:
-- sesja Stripe przypięta do sprawy, płatność niezwrócona, nieoczekująca i nieudana,
-- albo analiza w ramach abonamentu). Dotąd rósł tylko przy webhooku, więc sprawy
-- z migracji wstecznej były poza nim.
UPDATE users SET paid_cases_count = (
  SELECT COUNT(*) FROM cases
  WHERE cases.user_id = users.id
    AND ((cases.stripe_session_id IS NOT NULL AND cases.stripe_session_id != ''
          AND COALESCE(cases.platnosc, 'oplacona') NOT IN ('oczekuje', 'nieudana', 'zwrocona'))
         OR cases.platnosc = 'abonament')
);

-- Sprawy założone przed wprowadzeniem tokenu dostępu (wynik otwierał sam identyfikator).
-- Token w tym samym formacie co z kreatora: 32 bajty szesnastkowo. Odsyłacze do wyniku
-- tych spraw wymagają teraz tokenu albo sesji właściciela; na produkcji jest 5 takich
-- spraw (testowe sesje cs_test_ z kwietnia 2026).
UPDATE cases SET access_token = lower(hex(randomblob(32)))
WHERE access_token IS NULL OR access_token = '';

-- Data stanu bazy RAG: updated_at wskazywał ostatni przebieg crona (04.10.2026), a nie
-- chwilę zmiany (seed z 17.04.2026). Od tego wydania cron nie odświeża go bez zmiany daty.
UPDATE meta SET updated_at = (SELECT MAX(ingested_at) FROM legal_sources)
WHERE key = 'legal_data_updated_at' AND EXISTS (SELECT 1 FROM legal_sources);
