-- Konta klientów: przestrzeń konta (pliki, notatki, eksporty z bazy LEX, zachowane analizy),
-- wyszukiwarka AI bazy LEX z tygodniowym limitem planu oraz kredyty dokupione w Stripe.
-- Plany konta (Podstawowe, Premium, Kancelaria) to abonamenty z produktami konto-* w tabeli abonamenty.
--
-- Wykonanie (po zatwierdzeniu, PRZED wdrożeniem Workera z trasami /konto):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-09-konta-klientow.sql

-- Pozycje przestrzeni konta; treść w R2 pod kluczem konto/<user_id>/<id>.
-- rodzaj: plik | notatka | eksport-lex; status: rezerwacja (zapis w toku) | gotowy.
CREATE TABLE IF NOT EXISTS konto_pliki (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  rodzaj      TEXT NOT NULL,
  nazwa       TEXT NOT NULL,
  typ         TEXT NOT NULL,
  rozmiar     INTEGER NOT NULL CHECK (rozmiar >= 0),
  klucz       TEXT NOT NULL UNIQUE,
  zrodlo      TEXT,
  status      TEXT NOT NULL DEFAULT 'rezerwacja',
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_konto_pliki_user ON konto_pliki(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_konto_pliki_status ON konto_pliki(status, created_at);

-- Zapytania wyszukiwarki AI; zrodlo: limit (tygodniowy limit planu) | zapytania | kredyty.
CREATE TABLE IF NOT EXISTS lex_ai_zapytania (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  zrodlo      TEXT NOT NULL,
  trasa       TEXT,
  created_at  INTEGER NOT NULL,
  zwrocono_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_lex_ai_user ON lex_ai_zapytania(user_id, created_at);

-- Ruchy sald konta: saldo kredyty | zapytania; powod: zakup | zapytanie | zwrot_zapytania | zwrot_platnosci.
-- Unikalność (zamowienie_id, powod) chroni przed podwójnym dopisaniem zakupu albo zwrotu.
CREATE TABLE IF NOT EXISTS kredyty_ruchy (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL,
  saldo         TEXT NOT NULL CHECK (saldo IN ('kredyty', 'zapytania')),
  zmiana        INTEGER NOT NULL,
  powod         TEXT NOT NULL,
  zamowienie_id TEXT,
  zapytanie_id  TEXT,
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_kredyty_user ON kredyty_ruchy(user_id, saldo);
CREATE UNIQUE INDEX IF NOT EXISTS idx_kredyty_zamowienie
  ON kredyty_ruchy(zamowienie_id, powod)
  WHERE zamowienie_id IS NOT NULL;

-- Analiza zachowana w przestrzeni konta: retencja treści sprawy jej nie usuwa, a konto_bajty liczą się do limitu planu.
ALTER TABLE cases ADD COLUMN konto_zachowane_at INTEGER;
ALTER TABLE cases ADD COLUMN konto_bajty INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_cases_konto ON cases(user_id, konto_zachowane_at);
