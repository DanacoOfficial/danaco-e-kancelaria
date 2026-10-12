-- LexArena: źródła z bazy LEX (przepisy i orzeczenia) wyszukane raz przy zakładaniu sesji (silnik LexArena, trasa /zrodla).
-- Kolumna zawiera JSON {wersja, zapytania, przepisy, orzeczenia, brak}; NULL = sesja bez źródeł (wyszukiwanie zawiodło
-- albo sesja sprzed zmiany). Znika razem z sesją (retencja: wygaśnięcie dostępu, usunięcie konta).
--
-- Wykonanie (po zatwierdzeniu, PRZED wdrożeniem Workera, który czyta i zapisuje kolumnę):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-12-lexarena-zrodla.sql
-- Wycofanie: kolumna jest addytywna i nic jej nie wymaga; stary Worker ją ignoruje (D1 Time Travel, gdyby była potrzebna).

ALTER TABLE lexarena_sesje ADD COLUMN zrodla TEXT;
