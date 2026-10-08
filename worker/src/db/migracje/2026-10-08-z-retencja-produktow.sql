-- Po migracji 2026-10-08-sprzedaz-produkty: znacznik idempotentnej pseudonimizacji
-- zamówień produktów po maksymalnym okresie dokumentacji rozliczeniowej.
ALTER TABLE zamowienia_produktow ADD COLUMN retencja_at INTEGER;
