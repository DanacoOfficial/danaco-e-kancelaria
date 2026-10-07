-- Migracja „dane do pisma” (07.10.2026): dane stron podane przez klienta do komparycji
-- pisma procesowego (imię i nazwisko, adres, PESEL opcjonalnie, strona przeciwna, sygnatura).
--
-- Wykonanie (danaco-nexus, PRZED wdrożeniem Workera z gałęzi dane-sprawy):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-07-dane-pisma.sql
-- Migracja jest addytywna: dotychczasowy kod Workera działa po niej bez zmian
-- (kolumny są puste do chwili, gdy klient poda dane w kreatorze albo na stronie wyniku).
-- Kolejność względem migracji etapów 3 i 3b dowolna (inne kolumny).
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).
--
-- RODO: kolumna trzyma wyłącznie dane potrzebne do pisma; PESEL nie trafia do silnika
-- ani do modelu (tylko do generatora PDF). Usunięcie konta (POST /users/me/usun)
-- zeruje obie kolumny razem z odpowiedziami i wynikiem sprawy.

-- JSON: {"klient": {"imie_nazwisko", "adres", "kod_pocztowy", "miejscowosc", "pesel"},
--        "strona_przeciwna": {"nazwa", "adres"}, "sygnatura"}; NULL = klient nie podał danych.
ALTER TABLE cases ADD COLUMN dane_pisma TEXT;
-- Czas ostatniego zapisu (ms), do rozliczalności zmian po stronie klienta.
ALTER TABLE cases ADD COLUMN dane_pisma_at INTEGER;
