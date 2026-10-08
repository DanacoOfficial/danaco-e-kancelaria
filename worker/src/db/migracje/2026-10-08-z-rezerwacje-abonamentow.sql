-- Migracja „rezerwacje abonamentów” (08.10.2026): jedna rezerwacja adresu e-mail obejmuje otwarty
-- checkout abonamentu albo trwający abonament, więc dwa równoległe zamówienia nie uruchomią dwóch abonamentów.
-- wygasa_at = NULL: abonament trwający; wartość: lease kasy (45 min od otwarcia kasy, odnawiany przy
-- ponownym otwarciu i zwalniany przez checkout.session.expired) albo płatności w rozliczeniu (21 dni).
--
-- Wykonanie (danaco-nexus, PO 2026-10-08-sprzedaz-produkty i PRZED wdrożeniem Workera z tej gałęzi):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-08-z-rezerwacje-abonamentow.sql
-- Migracja jest addytywna i idempotentna (CREATE TABLE IF NOT EXISTS, INSERT OR IGNORE); można ją powtórzyć.
-- Dotychczasowy kod Workera tabeli nie używa. Otwarte checkouty sprzed wdrożenia dostają lease
-- 26 h od utworzenia zamówienia, bo ich sesje Stripe wygasają po domyślnych 24 h.
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).
CREATE TABLE IF NOT EXISTS abonament_rezerwacje (
  email         TEXT PRIMARY KEY,
  zamowienie_id TEXT NOT NULL UNIQUE,
  wygasa_at     INTEGER,
  updated_at    INTEGER NOT NULL
);

-- Aktywne abonamenty blokują nowe zamówienia bezterminowo do eventu zakończenia.
INSERT OR IGNORE INTO abonament_rezerwacje (email, zamowienie_id, wygasa_at, updated_at)
SELECT lower(email), zamowienie_id, NULL, CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM abonamenty
WHERE status IN ('aktywny', 'zalegly', 'rezygnacja')
ORDER BY updated_at DESC;

-- Przenieś jeden najnowszy otwarty checkout dla emaila. Starsze oczekujące sesje,
-- gdyby mimo wszystko zostały opłacone, odrzuci warunek rezerwacji w webhooku.
INSERT OR IGNORE INTO abonament_rezerwacje (email, zamowienie_id, wygasa_at, updated_at)
SELECT lower(z.email), z.id, z.created_at + 26 * 60 * 60 * 1000, z.updated_at
FROM zamowienia_produktow z
WHERE z.rodzaj = 'abonament'
  AND z.status IN ('oczekuje', 'nieudane')
  AND NOT EXISTS (
    SELECT 1 FROM abonamenty a
    WHERE lower(a.email) = lower(z.email)
      AND a.status IN ('aktywny', 'zalegly', 'rezygnacja')
  )
ORDER BY z.created_at DESC;
