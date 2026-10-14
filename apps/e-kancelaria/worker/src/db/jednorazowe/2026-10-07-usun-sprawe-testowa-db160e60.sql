-- Jednorazowe usunięcie sprawy testowej z audytu 07.10.2026: db160e60-0ab2-4147-9396-f4b34f22cc42.
-- Wykonuje koordynator wdrożenia (danaco-nexus); to NIE jest migracja i nie leży w katalogu migracje.
--
--   wrangler d1 execute lexai-db --remote --file=src/db/jednorazowe/2026-10-07-usun-sprawe-testowa-db160e60.sql
--
-- Stan sprawdzony odczytem 07.10.2026 o 18:49 UTC (wszystko poniżej potwierdzone zapytaniami SELECT):
--   cases: status pending, plan pro, kategoria pismo-sad, e-mail support@danaco-core.pl,
--          utworzona 2026-10-07 08:55:20 UTC (created_at = updated_at = 1791363320766),
--          stripe_session_id NULL, platnosc NULL, stripe_payment_intent NULL, zgody NULL, bez wyniku, bez plików.
--   Brak powiązań: analizy_cli, stripe_zdarzenia, konsultacje, demo_uzycia, abandonment, funnel_events
--   i spraw potomnych (parent_case_id) — po 0 wierszy. Stripe: 0 płatności i 0 zwrotów dla tej sprawy.
-- Sesja Stripe live tej sprawy: status open, unpaid, 399,00 PLN, utworzona 08:55:21 UTC, bez payment_intent;
-- wygasa sama 2026-10-08 08:55:21 UTC i nie wymaga żadnego działania. Gdyby ktoś ją opłacił po usunięciu
-- sprawy, webhook zapisze alert „Płatność bez analizy — sprawa nieznana” i obsługa zwróci środki.
--
-- Warunki w DELETE pilnują, że usuwana jest dokładnie ta sprawa i tylko dopóki jest nieopłacona i nietknięta;
-- przy jakiejkolwiek różnicy stanu instrukcja nie usunie nic (changes = 0).

SELECT id, status, plan, email, created_at, stripe_session_id, platnosc FROM cases
 WHERE id = 'db160e60-0ab2-4147-9396-f4b34f22cc42';

DELETE FROM cases
 WHERE id = 'db160e60-0ab2-4147-9396-f4b34f22cc42'
   AND status = 'pending'
   AND plan = 'pro'
   AND email = 'support@danaco-core.pl'
   AND created_at = 1791363320766
   AND (stripe_session_id IS NULL OR stripe_session_id = '')
   AND platnosc IS NULL
   AND result IS NULL
   AND NOT EXISTS (SELECT 1 FROM analizy_cli WHERE case_id = 'db160e60-0ab2-4147-9396-f4b34f22cc42')
   AND NOT EXISTS (SELECT 1 FROM cases WHERE parent_case_id = 'db160e60-0ab2-4147-9396-f4b34f22cc42');

-- Oczekiwany wynik: 0 wierszy.
SELECT COUNT(*) AS pozostalo FROM cases WHERE id = 'db160e60-0ab2-4147-9396-f4b34f22cc42';
