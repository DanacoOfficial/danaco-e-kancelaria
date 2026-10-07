CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  stripe_session_id TEXT,
  access_token TEXT,  -- 32-bytowy losowy token — wymagany przy GET wyniku
  email TEXT NOT NULL,
  category TEXT NOT NULL,
  subtype TEXT,
  answers TEXT,
  file_keys TEXT,
  plan TEXT DEFAULT 'basic',
  addons TEXT DEFAULT '[]',
  status TEXT DEFAULT 'pending',
  result TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_session ON cases(stripe_session_id);
CREATE INDEX IF NOT EXISTS idx_email ON cases(email);
CREATE INDEX IF NOT EXISTS idx_status ON cases(status);
CREATE INDEX IF NOT EXISTS idx_created_at ON cases(created_at DESC);

-- Tabela meta — klucz/wartość dla stanu systemu (data update bazy prawa etc.)
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Tabela legal_sources — audyt ingestowanych aktów prawnych i orzeczeń
CREATE TABLE IF NOT EXISTS legal_sources (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,              -- 'ustawa' | 'orzeczenie'
  identifier TEXT NOT NULL,        -- np. 'KC art.415' lub 'III CZP 45/24'
  title TEXT,
  source_url TEXT,                 -- ISAP / orzeczenia.ms.gov.pl
  date TEXT,                       -- ISO 8601
  checksum TEXT,                   -- SHA-256 treści — do detekcji zmian
  vector_id TEXT,                  -- ID w Vectorize
  ingested_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_legal_type ON legal_sources(type);
CREATE INDEX IF NOT EXISTS idx_legal_identifier ON legal_sources(identifier);
CREATE INDEX IF NOT EXISTS idx_legal_checksum ON legal_sources(checksum);

-- ============================================================
-- USERS — konta klientów + loyalty + newsletter opt-in
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                          -- UUID v4
  email TEXT NOT NULL UNIQUE,                   -- lowercase, trimmed
  email_verified_at INTEGER,                    -- null = unverified (cannot access panel)
  terms_accepted_at INTEGER NOT NULL,           -- RODO proof — timestamp akceptacji regulaminu
  newsletter_opt_in_at INTEGER,                 -- null = nie zapisany na newsletter
  newsletter_unsubscribed_at INTEGER,           -- null = aktywny subskrybent (jeśli opt_in ustawiony)
  paid_cases_count INTEGER DEFAULT 0,           -- licznik loyalty (kumulatywny, modulo 10 w logice)
  last_active_at INTEGER,                       -- login lub wejście w /panel — aktywność profilu
  stripe_customer_id TEXT,                      -- powiązanie z Stripe
  sesje_od INTEGER,                             -- sesje (JWT iat) wystawione nie później niż ta sekunda są unieważnione (BEZ-9)
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_stripe ON users(stripe_customer_id);

-- ============================================================
-- MAGIC_LINKS — weryfikacja emaila, logowanie, demo-start
-- ============================================================
CREATE TABLE IF NOT EXISTS magic_links (
  token_hash TEXT PRIMARY KEY,                  -- SHA-256 losowego tokenu (nie trzymamy plaintextu)
  email TEXT NOT NULL,                          -- dla signup może jeszcze nie istnieć user
  user_id TEXT,                                 -- null jeśli pre-signup (demo-verify zanim user powstanie)
  purpose TEXT NOT NULL,                        -- 'signup-verify' | 'login' | 'demo-verify'
  metadata TEXT,                                -- JSON: { case_id, newsletter_opt_in, terms_accepted }
  expires_at INTEGER NOT NULL,                  -- 15 min demo, 30 min login, 24h signup-verify
  used_at INTEGER,                              -- single-use — null = ważny
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_magic_email ON magic_links(email);
CREATE INDEX IF NOT EXISTS idx_magic_expires ON magic_links(expires_at);

-- ============================================================
-- ABANDONMENT — niedokończone zgłoszenia, follow-up po ~24h
-- ============================================================
-- Audyt 2026-05-30: brak abandonment recovery zmniejsza konwersję 15-25%.
-- Klient porzuca formularz w połowie (telefon, brak dokumentów, paradox of choice)
-- i nigdy nie wraca bez przypomnienia.
--
-- Flow: Next.js po 60s bezczynności z email wysyła POST /abandonment/register
-- → wpis lub UPDATE (idempotent na email). Cron (codziennie 09:00 UTC) szuka
-- rekordów starszych niż 23h, ze status='pending' i mailowo przypomina.
CREATE TABLE IF NOT EXISTS abandonment (
  email TEXT PRIMARY KEY,                       -- jeden rekord per email — idempotent
  case_id TEXT,                                 -- jeśli już utworzono case w Workerze
  category TEXT,                                -- np. "rozwod" — używane do customizacji emaila
  subtype TEXT,
  plan_id TEXT,
  step INTEGER,                                 -- na którym kroku porzucił (0-2 w new funnel)
  first_seen_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  status TEXT DEFAULT 'pending',                -- 'pending' | 'recovered' | 'reminded' | 'expired'
  reminded_at INTEGER,
  recovered_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_abandonment_status_seen ON abandonment(status, first_seen_at);

-- ============================================================
-- Migracje istniejących baz
-- ============================================================
-- Kolumna user_id w cases (FK do users, nullable dla legacy)
-- wrangler d1 execute lexai-db --remote --command="ALTER TABLE cases ADD COLUMN user_id TEXT"
-- wrangler d1 execute lexai-db --remote --command="CREATE INDEX idx_cases_user ON cases(user_id)"
--
-- Legacy migracje:
-- wrangler d1 execute lexai-db --remote --command="ALTER TABLE cases ADD COLUMN access_token TEXT"
-- wrangler d1 execute lexai-db --remote --command="ALTER TABLE cases ADD COLUMN plan TEXT DEFAULT 'basic'"
-- wrangler d1 execute lexai-db --remote --command="ALTER TABLE cases ADD COLUMN addons TEXT DEFAULT '[]'"
-- Licznik zadan wspolny dla wszystkich instancji Workera.
-- Klucz zawiera numer okna czasowego, wiec stare wpisy nie koliduja z biezacymi;
-- czyszczenie idzie cotygodniowym zegarem razem z retencja magic_links.
CREATE TABLE IF NOT EXISTS limity_zadan (
  klucz  TEXT PRIMARY KEY,
  liczba INTEGER NOT NULL DEFAULT 0,
  okno   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS limity_zadan_okno ON limity_zadan (okno);


-- Zdarzenia leja klienta z przegladarki. Tabela powstala recznie 03.09.2026
-- i dlugo nie byla w tym pliku — odtworzenie bazy ze schematu gubiloby pomiar,
-- a punkt /track przy bledzie zapisu zwraca "ok", wiec strata bylaby niewidoczna.
CREATE TABLE IF NOT EXISTS funnel_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  event      TEXT NOT NULL,
  session_id TEXT,
  props      TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS funnel_events_czas ON funnel_events (created_at);

-- Rola konta. Rozstrzyga o dostepie do sekcji /administracja. Do 03.09.2026
-- dostep szedl wylacznie z wykazu adresow w zmiennej srodowiskowej, wiec zmiana
-- uprawnien wymagala wdrozenia zamiast wpisu w bazie.
-- Wartosci: "klient" (domyslna), "admin".
ALTER TABLE users ADD COLUMN rola TEXT NOT NULL DEFAULT 'klient';

-- Konto abonamentowe, na ktorym liczyl silnik CLI. Dodane 03.09.2026 razem
-- z zapisem udanych biegow: do tej pory rejestr zbieral wylacznie awarie,
-- wiec nie dalo sie odpowiedziec, ile trwa przecietna analiza ani ktore
-- z czterech kont w rotacji zbliza sie do limitu tygodniowego.
ALTER TABLE analizy_cli ADD COLUMN konto TEXT;

-- Dziennik wysylki poczty. Do 04.09.2026 nieudany odsylacz logowania konczyl
-- w console.error, ktorego nikt nie czytal — a nieudany odsylacz to utrata klienta.
-- Adres jest dana osobowa: wpisy starsze niz 90 dni usuwa cotygodniowy zegar.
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

-- Etap 3 (07.10.2026): zgody konsumenta w cases, stan płatności Stripe,
-- tabela stripe_zdarzenia (idempotencja webhooka), zgoda w abandonment.
-- Pełna treść i procedura: src/db/migracje/2026-10-07-etap3-zgody-platnosci.sql

-- Dane do pisma (07.10.2026): dane stron podane przez klienta do komparycji pisma
-- (cases.dane_pisma JSON, cases.dane_pisma_at). Pełna treść i procedura:
-- src/db/migracje/2026-10-07-dane-pisma.sql (kolumny dodaje migracja, nie ten plik)
-- Dziennik zdarzeń Workera (07.10.2026): zdarzenia biznesowe i błędy bez danych osobowych,
-- retencja w cotygodniowym zegarze. Treść: src/db/migracje/2026-10-07-niezawodnosc-dziennik-zdarzen.sql
CREATE TABLE IF NOT EXISTS dziennik_zdarzen (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  poziom     TEXT NOT NULL,
  zdarzenie  TEXT NOT NULL,
  sprawa     TEXT,
  kod        TEXT,
  czas_ms    INTEGER,
  szczegoly  TEXT
);
CREATE INDEX IF NOT EXISTS dziennik_zdarzen_czas ON dziennik_zdarzen (created_at);
CREATE INDEX IF NOT EXISTS dziennik_zdarzen_zdarzenie ON dziennik_zdarzen (zdarzenie, created_at);
CREATE INDEX IF NOT EXISTS dziennik_zdarzen_sprawa ON dziennik_zdarzen (sprawa);
