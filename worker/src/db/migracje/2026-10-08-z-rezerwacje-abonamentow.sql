-- Jedna rezerwacja emaila na checkout abonamentu albo istniejący abonament.
-- wygasa_at=NULL oznacza aktywny abonament; oczekująca płatność ma lease 26 h,
-- a prywatny endpoint danych płatności odświeża lease przy ponowieniu checkoutu.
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
