-- Migracja „sprzedaż” (08.10.2026): automatyczne ścieżki zakupu produktów widocznych na stronie,
-- które dotąd nie miały zakupu: abonamenty B2B (Starter, Professional, Enterprise), Pakiet rodzinny,
-- LexArena (Solo, Live, Premium) i analiza VIP.
--
-- Wykonanie (danaco-nexus, PRZED wdrożeniem Workera z gałęzi sprzedaz):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-08-sprzedaz-produkty.sql
-- Migracja jest addytywna: dotychczasowy kod Workera działa po niej bez zmian.
-- Kolejność względem migracji etapu 3 i 3b: po obu (korzysta z cases i users).
-- Wycofanie: D1 Time Travel (wrangler d1 time-travel restore lexai-db --timestamp=<przed>).

-- Ceny produktów, których strona nie podaje (abonamenty B2B, Pakiet rodzinny). Wiersz = cena
-- obowiązująca i włączony zakup; brak wiersza = zakup wyłączony, strona zostaje przy „zapytaj o wycenę”.
-- Ustawienie ceny (kwota w groszach, waluta pln|eur):
--   INSERT INTO produkty_ceny (produkt_id, cena_gr, waluta, ustawiono_at)
--     VALUES ('b2b-starter', <grosze>, 'eur', strftime('%s','now') * 1000)
--     ON CONFLICT(produkt_id) DO UPDATE SET cena_gr = excluded.cena_gr, waluta = excluded.waluta,
--                                           ustawiono_at = excluded.ustawiono_at;
-- Wyłączenie zakupu: DELETE FROM produkty_ceny WHERE produkt_id = '<id>';
CREATE TABLE IF NOT EXISTS produkty_ceny (
  produkt_id   TEXT PRIMARY KEY,
  cena_gr      INTEGER NOT NULL CHECK (cena_gr > 0),
  waluta       TEXT NOT NULL DEFAULT 'pln' CHECK (waluta IN ('pln', 'eur')),
  ustawiono_at INTEGER NOT NULL
);

-- Zamówienie produktu spoza kreatora: jedno na każde przejście do płatności.
-- status: oczekuje | oplacone | nieudane | zwrocone | spor
-- obsluga_status (czynności ręczne po stronie obsługi): nowe | w_realizacji | zrealizowane; NULL = brak.
CREATE TABLE IF NOT EXISTS zamowienia_produktow (
  id                      TEXT PRIMARY KEY,
  produkt_id              TEXT NOT NULL,
  rodzaj                  TEXT NOT NULL,
  email                   TEXT NOT NULL,
  user_id                 TEXT,
  kwota_gr                INTEGER NOT NULL,
  cena_bazowa_gr          INTEGER NOT NULL,
  waluta                  TEXT NOT NULL,
  rabat                   TEXT,
  status                  TEXT NOT NULL DEFAULT 'oczekuje',
  access_token            TEXT NOT NULL,
  case_id                 TEXT,
  dane                    TEXT,
  zgody                   TEXT,
  zgody_wersja            TEXT,
  zgody_at                INTEGER,
  stripe_session_id       TEXT,
  stripe_payment_intent   TEXT,
  stripe_customer_id      TEXT,
  stripe_subscription_id  TEXT,
  platnosc                TEXT,
  platnosc_at             INTEGER,
  obsluga_status          TEXT,
  obsluga_termin_do       INTEGER,
  obsluga_przypomniano    INTEGER,
  created_at              INTEGER NOT NULL,
  updated_at              INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_zamprod_sesja
  ON zamowienia_produktow(stripe_session_id)
  WHERE stripe_session_id IS NOT NULL AND stripe_session_id != '';
CREATE INDEX IF NOT EXISTS idx_zamprod_email ON zamowienia_produktow(email);
CREATE INDEX IF NOT EXISTS idx_zamprod_pi ON zamowienia_produktow(stripe_payment_intent);
CREATE INDEX IF NOT EXISTS idx_zamprod_sub ON zamowienia_produktow(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_zamprod_obsluga ON zamowienia_produktow(obsluga_status, obsluga_termin_do);

-- Abonament: dostęp do platformy w ramach planu (Starter, Professional, Enterprise, Pakiet rodzinny).
-- status: aktywny | zalegly (nieudana płatność, trwa ponawianie) | rezygnacja (do końca okresu) | zakonczony
-- limit_miesieczny NULL = bez limitu (Enterprise, Pakiet rodzinny); okres liczony miesiącami od okres_od.
CREATE TABLE IF NOT EXISTS abonamenty (
  id                      TEXT PRIMARY KEY,
  zamowienie_id           TEXT NOT NULL UNIQUE,
  user_id                 TEXT,
  email                   TEXT NOT NULL,
  produkt_id              TEXT NOT NULL,
  status                  TEXT NOT NULL DEFAULT 'aktywny',
  limit_miesieczny        INTEGER,
  plan_analizy            TEXT NOT NULL,
  okres_od                INTEGER NOT NULL,
  oplacony_do             INTEGER,
  stripe_customer_id      TEXT,
  stripe_subscription_id  TEXT,
  rezygnacja_at           INTEGER,
  zakonczono_at           INTEGER,
  created_at              INTEGER NOT NULL,
  updated_at              INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_abon_sub
  ON abonamenty(stripe_subscription_id)
  WHERE stripe_subscription_id IS NOT NULL AND stripe_subscription_id != '';
CREATE INDEX IF NOT EXISTS idx_abon_user ON abonamenty(user_id, status);
CREATE INDEX IF NOT EXISTS idx_abon_email ON abonamenty(email);

-- Płatności abonamentu (faktury Stripe): powiązanie zwrotów i sporów z zamówieniem oraz okres opłacony.
-- Faktura pierwszej płatności bywa dostarczona przed sesją Checkout, więc abonament_id może być pusty.
CREATE TABLE IF NOT EXISTS abonamenty_platnosci (
  faktura_id       TEXT PRIMARY KEY,
  zamowienie_id    TEXT NOT NULL,
  abonament_id     TEXT,
  payment_intent   TEXT,
  kwota_gr         INTEGER,
  okres_od         INTEGER,
  okres_do         INTEGER,
  stan             TEXT NOT NULL DEFAULT 'oplacona',
  created_at       INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_abonpl_zam ON abonamenty_platnosci(zamowienie_id);
CREATE INDEX IF NOT EXISTS idx_abonpl_pi ON abonamenty_platnosci(payment_intent);

-- Klucze API abonamentu (Authorization: Bearer ...): przechowywany jest wyłącznie skrót SHA-256.
CREATE TABLE IF NOT EXISTS abonamenty_klucze (
  id               TEXT PRIMARY KEY,
  abonament_id     TEXT NOT NULL,
  prefiks          TEXT NOT NULL,
  skrot            TEXT NOT NULL UNIQUE,
  nazwa            TEXT,
  created_at       INTEGER NOT NULL,
  uzyto_at         INTEGER,
  uniewazniono_at  INTEGER
);
CREATE INDEX IF NOT EXISTS idx_abonkl_abon ON abonamenty_klucze(abonament_id);

-- Sprawa założona w ramach abonamentu (zużywa limit miesięczny zamiast płatności za sprawę).
ALTER TABLE cases ADD COLUMN abonament_id TEXT;
CREATE INDEX IF NOT EXISTS idx_cases_abonament ON cases(abonament_id, created_at);

-- LexArena: lista oczekujących (rabat early-access 40% na pierwszą sesję), dostęp kupiony w pakiecie
-- i sesje symulacji rozprawy.
CREATE TABLE IF NOT EXISTS lexarena_lista (
  email           TEXT PRIMARY KEY,
  zrodlo          TEXT,
  created_at      INTEGER NOT NULL,
  wykorzystano_at INTEGER
);

CREATE TABLE IF NOT EXISTS lexarena_dostepy (
  id              TEXT PRIMARY KEY,
  zamowienie_id   TEXT NOT NULL UNIQUE,
  user_id         TEXT,
  email           TEXT NOT NULL,
  pakiet          TEXT NOT NULL,
  sesji_limit     INTEGER NOT NULL,
  rund_limit      INTEGER NOT NULL,
  dostep_do       INTEGER NOT NULL,
  created_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lexdost_email ON lexarena_dostepy(email);

-- status sesji: w_toku | zakonczona | raport_gotowy | blad
CREATE TABLE IF NOT EXISTS lexarena_sesje (
  id              TEXT PRIMARY KEY,
  dostep_id       TEXT NOT NULL,
  kategoria       TEXT NOT NULL,
  brief           TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'w_toku',
  rundy           INTEGER NOT NULL DEFAULT 0,
  transkrypt      TEXT NOT NULL DEFAULT '[]',
  raport          TEXT,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL,
  zakonczona_at   INTEGER
);
CREATE INDEX IF NOT EXISTS idx_lexses_dostep ON lexarena_sesje(dostep_id, created_at);
