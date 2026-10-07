-- Schemat D1 `lexai-db` w stanie produkcji po wszystkich migracjach z src/db/migracje.
--
-- Plik służy do założenia NOWEJ bazy (wrangler d1 execute <baza> --file=src/db/schema.sql)
-- i jest idempotentny: każde polecenie to CREATE ... IF NOT EXISTS. Istniejącej bazy
-- nie zmienia — zmiany schematu idą WYŁĄCZNIE jako kolejne pliki w src/db/migracje,
-- a ten plik aktualizuje się razem z nimi. Zgodność pilnuje test/schemat.test.ts:
-- migawka produkcji (test/schemat-d1-produkcja.sql) + migracje musi dać dokładnie
-- ten sam schemat co ten plik.
--
-- Odświeżenie migawki produkcji (danaco-nexus):
--   wrangler d1 execute lexai-db --remote --json --command \
--     "SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE '_cf_%'"

-- ============================================================
-- CASES — sprawy: zamówienie, płatność, analiza, wynik
-- ============================================================
CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  stripe_session_id TEXT,
  access_token TEXT,                  -- 32-bajtowy losowy token, wymagany przy GET wyniku
  email TEXT NOT NULL,
  category TEXT NOT NULL,
  subtype TEXT,
  answers TEXT,                       -- JSON: odpowiedzi z kreatora
  file_keys TEXT,                     -- JSON: klucze dokumentów w R2 (dopisuje wyłącznie /files)
  plan TEXT DEFAULT 'basic',
  addons TEXT DEFAULT '[]',           -- JSON: dodatki z opłaconej sesji Stripe
  status TEXT DEFAULT 'pending',      -- pending | paid | analyzing | completed | error | refunded
  result TEXT,                        -- JSON wyniku (albo komunikat błędu przy statusie error)
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  user_id TEXT,                       -- konto klienta (nullable dla spraw sprzed kont)
  zgody TEXT,                         -- JSON: zgody z formularza zamówienia (art. 38 pkt 13 u.p.k.)
  zgody_wersja TEXT,                  -- wersje dokumentów, nazwa:RRRR-MM-DD;…
  zgody_at INTEGER,
  stripe_payment_intent TEXT,
  platnosc TEXT,                      -- oczekuje | oplacona | nieudana | zwrocona | zwrocona_czesciowo | spor | spor_wygrany | spor_przegrany
  platnosc_at INTEGER,
  parent_case_id TEXT                 -- sprawa macierzysta zamówienia dokupionego po wyniku
);
CREATE INDEX IF NOT EXISTS idx_session ON cases(stripe_session_id);
CREATE INDEX IF NOT EXISTS idx_email ON cases(email);
CREATE INDEX IF NOT EXISTS idx_status ON cases(status);
CREATE INDEX IF NOT EXISTS idx_created_at ON cases(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cases_user ON cases(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_cases_session_u
  ON cases(stripe_session_id)
  WHERE stripe_session_id IS NOT NULL AND stripe_session_id != '';
CREATE INDEX IF NOT EXISTS idx_cases_payment_intent ON cases(stripe_payment_intent);
CREATE INDEX IF NOT EXISTS idx_cases_parent ON cases(parent_case_id);

-- Zdarzenia Stripe już obsłużone (identyfikator evt_…); ponowna dostawa jest pomijana.
CREATE TABLE IF NOT EXISTS stripe_zdarzenia (
  id         TEXT PRIMARY KEY,
  typ        TEXT NOT NULL,
  sprawa_id  TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS stripe_zdarzenia_czas ON stripe_zdarzenia (created_at);

-- Konsultacja ekspercka (1000 zł): stan obsługi przez eksperta i umówiony termin.
-- status: oczekuje_na_potwierdzenie | potwierdzona | termin_zaproponowany | termin_ustalony | zakonczona
CREATE TABLE IF NOT EXISTS konsultacje (
  case_id         TEXT PRIMARY KEY,
  email           TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'oczekuje_na_potwierdzenie',
  terminy_klienta TEXT,
  termin          TEXT,
  forma           TEXT,
  kontakt         TEXT,
  uwagi           TEXT,
  dostep_do       INTEGER,
  odpowiedz_do    INTEGER,
  przypomniano    INTEGER,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_konsultacje_status ON konsultacje(status, created_at);

-- Rejestr biegów silnika Claude Code CLI: udane i nieudane, czas silnika (czas_ms)
-- oraz czas od zlecenia do oddzwonienia razem z kolejką (czas_calkowity_ms).
CREATE TABLE IF NOT EXISTS analizy_cli (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id           TEXT NOT NULL,
  ok                INTEGER NOT NULL,
  kod               TEXT,
  wynik             TEXT,
  czas_ms           INTEGER,
  model             TEXT,
  created_at        INTEGER NOT NULL,
  konto             TEXT,
  czas_calkowity_ms INTEGER
);
CREATE INDEX IF NOT EXISTS analizy_cli_case ON analizy_cli (case_id);
CREATE INDEX IF NOT EXISTS analizy_cli_czas ON analizy_cli (created_at);

-- ============================================================
-- USERS — konta klientów, profil, newsletter
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                          -- UUID v4 (konta z migracji wstecznej: 32 znaki szesnastkowe)
  email TEXT NOT NULL UNIQUE,                   -- lowercase, trimmed; konto usunięte: usuniete-<id>@e-kancelaria.invalid
  email_verified_at INTEGER,                    -- null = adres niepotwierdzony
  terms_accepted_at INTEGER NOT NULL,           -- RODO — czas akceptacji regulaminu
  newsletter_opt_in_at INTEGER,                 -- null = nie zapisany na newsletter
  newsletter_unsubscribed_at INTEGER,           -- null = aktywny subskrybent (jeśli opt_in ustawiony)
  paid_cases_count INTEGER DEFAULT 0,           -- liczba opłaconych spraw konta (przeliczana z cases)
  last_active_at INTEGER,
  stripe_customer_id TEXT,
  created_at INTEGER NOT NULL,
  imie_nazwisko TEXT,                           -- profil: podpowiedzi w formularzu i dane do faktury
  telefon TEXT,
  firma TEXT,
  nip TEXT,
  adres TEXT,
  kod_pocztowy TEXT,
  miejscowosc TEXT,
  profil_zaktualizowany_at INTEGER,
  rola TEXT NOT NULL DEFAULT 'klient'           -- 'klient' | 'admin' — dostęp do sekcji /administracja
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_stripe ON users(stripe_customer_id);

-- Odsyłacze logowania, potwierdzenia adresu i zmiany adresu (w bazie tylko skrót tokenu).
CREATE TABLE IF NOT EXISTS magic_links (
  token_hash TEXT PRIMARY KEY,                  -- SHA-256 losowego tokenu
  email TEXT NOT NULL,
  user_id TEXT,
  purpose TEXT NOT NULL,                        -- 'signup-verify' | 'login' | 'email-change'
  metadata TEXT,                                -- JSON: terms_accepted, newsletter_opt_in, case_id, powrot
  expires_at INTEGER NOT NULL,                  -- 30 min login i zmiana adresu, 24 h potwierdzenie
  used_at INTEGER,                              -- jednorazowy — null = ważny
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_magic_email ON magic_links(email);
CREATE INDEX IF NOT EXISTS idx_magic_expires ON magic_links(expires_at);

-- Niedokończone zgłoszenia: jedno przypomnienie po zgodzie z formularza, retencja 30 dni.
CREATE TABLE IF NOT EXISTS abandonment (
  email TEXT PRIMARY KEY,                       -- jeden rekord na adres
  case_id TEXT,
  category TEXT,
  subtype TEXT,
  plan_id TEXT,
  step INTEGER,                                 -- na którym kroku kreatora porzucono zgłoszenie
  first_seen_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  status TEXT DEFAULT 'pending',                -- 'pending' | 'recovered' | 'reminded' | 'expired'
  reminded_at INTEGER,
  recovered_at INTEGER,
  zgoda_at INTEGER                              -- czas zgody na przypomnienie (bez zgody wpis nie powstaje)
);
CREATE INDEX IF NOT EXISTS idx_abandonment_status_seen ON abandonment(status, first_seen_at);

-- ============================================================
-- Pomiar, limity, poczta, demo
-- ============================================================
-- Zdarzenia lejka: z przeglądarki (po zgodzie na cookies analityczne) oraz z Workera (anonimowe).
CREATE TABLE IF NOT EXISTS funnel_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  event      TEXT NOT NULL,
  session_id TEXT,
  props      TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS funnel_event_idx ON funnel_events(event);
CREATE INDEX IF NOT EXISTS funnel_czas_idx ON funnel_events(created_at);

-- Licznik żądań wspólny dla wszystkich instancji Workera. Klucz zawiera numer okna
-- czasowego; wpisy sprzed dwóch godzin usuwa zegar co 15 minut.
CREATE TABLE IF NOT EXISTS limity_zadan (
  klucz  TEXT PRIMARY KEY,
  liczba INTEGER NOT NULL DEFAULT 0,
  okno   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS limity_zadan_okno ON limity_zadan (okno);

-- Dziennik wysyłki poczty. Adres to dana osobowa: wpisy starsze niż 90 dni usuwa zegar tygodniowy.
CREATE TABLE IF NOT EXISTS poczta_dziennik (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  rodzaj     TEXT NOT NULL,
  adres      TEXT NOT NULL,
  ok         INTEGER NOT NULL,
  blad       TEXT,
  resend_id  TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS poczta_dziennik_czas ON poczta_dziennik (created_at);

-- Pakiet Demo wycofany 04.09.2026; tabela zostaje jako ślad dotychczasowych użyć (0 wierszy na produkcji).
CREATE TABLE IF NOT EXISTS demo_uzycia (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT,
  ip          TEXT,
  fingerprint TEXT,
  case_id     TEXT,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS demo_email_idx ON demo_uzycia(email);
CREATE INDEX IF NOT EXISTS demo_ip_idx ON demo_uzycia(ip);
CREATE INDEX IF NOT EXISTS demo_fp_idx ON demo_uzycia(fingerprint);

-- ============================================================
-- Baza prawna (seed używany wyłącznie przez ścieżkę API, nieaktywną w trybie "wylacznie")
-- ============================================================
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS legal_sources (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,              -- 'ustawa' | 'orzeczenie'
  identifier TEXT NOT NULL,        -- np. 'KC art.415' lub 'III CZP 45/24'
  title TEXT,
  source_url TEXT,
  date TEXT,
  checksum TEXT,                   -- SHA-256 treści — wykrywanie zmian
  vector_id TEXT,                  -- identyfikator w Vectorize
  ingested_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_legal_type ON legal_sources(type);
CREATE INDEX IF NOT EXISTS idx_legal_identifier ON legal_sources(identifier);
CREATE INDEX IF NOT EXISTS idx_legal_checksum ON legal_sources(checksum);
