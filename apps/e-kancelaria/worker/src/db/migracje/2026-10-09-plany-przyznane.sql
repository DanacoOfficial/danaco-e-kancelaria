-- Plany konta przyznane przez Operatora (decyzja właściciela z 08.10.2026): plan konta bez płatności w Stripe
-- i bez terminu, opcjonalnie z własnym tygodniowym limitem zapytań do wyszukiwarki AI.
-- Przydział ma pierwszeństwo przed abonamentem z rodziny „konto” (worker/src/lib/plan-konta.ts, planUzytkownika);
-- nie dotyczą go retencja, wygaszanie ani odnowienia abonamentów, bo nie jest wierszem tabeli abonamenty.
-- Usunięcie konta usuwa przydział (routes/users.ts).
--
-- Kolumny:
--   user_id            — konto (users.id), jeden przydział na konto;
--   produkt_id         — plan z katalogu Workera: konto-podstawowe | konto-premium | konto-kancelaria;
--   zapytan_ai_tydzien — tygodniowy limit zapytań AI; NULL = limit z planu;
--   powod              — notatka obsługi (np. „konto właściciela”).
--
-- Wykonanie (po zatwierdzeniu, PRZED wdrożeniem Workera z obsługą planów przyznanych):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-09-plany-przyznane.sql

CREATE TABLE IF NOT EXISTS konto_plany_przyznane (
  user_id            TEXT PRIMARY KEY,
  produkt_id         TEXT NOT NULL CHECK (produkt_id LIKE 'konto-%'),
  zapytan_ai_tydzien INTEGER CHECK (zapytan_ai_tydzien IS NULL OR zapytan_ai_tydzien >= 0),
  powod              TEXT,
  przyznano_at       INTEGER NOT NULL,
  updated_at         INTEGER NOT NULL
);
