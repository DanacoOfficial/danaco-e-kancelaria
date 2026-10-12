-- Migawka schematu D1 lexai-db z produkcji (sqlite_master, 07.10.2026, sama struktura, bez danych).
-- Odświeżenie (danaco-nexus): wrangler d1 execute lexai-db --remote --json --command "SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE '_cf_%'"
CREATE TABLE cases (
  id TEXT PRIMARY KEY,
  stripe_session_id TEXT,
  email TEXT NOT NULL,
  category TEXT NOT NULL,
  subtype TEXT,
  answers TEXT,
  file_keys TEXT,
  status TEXT DEFAULT 'pending',
  result TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
, plan TEXT DEFAULT 'basic', addons TEXT DEFAULT '[]', access_token TEXT, user_id TEXT);
CREATE INDEX idx_session ON cases(stripe_session_id);
CREATE INDEX idx_email ON cases(email);
CREATE INDEX idx_status ON cases(status);
CREATE INDEX idx_created_at ON cases(created_at DESC);
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE legal_sources (id TEXT PRIMARY KEY, type TEXT NOT NULL, identifier TEXT NOT NULL, title TEXT, source_url TEXT, date TEXT, checksum TEXT, vector_id TEXT, ingested_at INTEGER NOT NULL);
CREATE INDEX idx_legal_type ON legal_sources(type);
CREATE INDEX idx_legal_identifier ON legal_sources(identifier);
CREATE INDEX idx_legal_checksum ON legal_sources(checksum);
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  email_verified_at INTEGER,
  terms_accepted_at INTEGER NOT NULL,
  newsletter_opt_in_at INTEGER,
  newsletter_unsubscribed_at INTEGER,
  paid_cases_count INTEGER DEFAULT 0,
  last_active_at INTEGER,
  stripe_customer_id TEXT,
  created_at INTEGER NOT NULL
, imie_nazwisko TEXT, telefon TEXT, firma TEXT, nip TEXT, adres TEXT, kod_pocztowy TEXT, miejscowosc TEXT, profil_zaktualizowany_at INTEGER, rola TEXT NOT NULL DEFAULT "klient");
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_stripe ON users(stripe_customer_id);
CREATE TABLE magic_links (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  user_id TEXT,
  purpose TEXT NOT NULL,
  metadata TEXT,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_magic_email ON magic_links(email);
CREATE INDEX idx_magic_expires ON magic_links(expires_at);
CREATE INDEX idx_cases_user ON cases(user_id);
CREATE TABLE abandonment (
  email TEXT PRIMARY KEY,
  case_id TEXT,
  category TEXT,
  subtype TEXT,
  plan_id TEXT,
  step INTEGER,
  first_seen_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  status TEXT DEFAULT 'pending',
  reminded_at INTEGER,
  recovered_at INTEGER
);
CREATE INDEX idx_abandonment_status_seen ON abandonment(status, first_seen_at);
CREATE TABLE analizy_cli (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id     TEXT NOT NULL,
  ok          INTEGER NOT NULL,
  kod         TEXT,
  wynik       TEXT,
  czas_ms     INTEGER,
  model       TEXT,
  created_at  INTEGER NOT NULL
, konto TEXT);
CREATE INDEX analizy_cli_case ON analizy_cli (case_id);
CREATE INDEX analizy_cli_czas ON analizy_cli (created_at);
CREATE TABLE funnel_events (id INTEGER PRIMARY KEY AUTOINCREMENT, event TEXT NOT NULL, session_id TEXT, props TEXT, created_at INTEGER NOT NULL);
CREATE INDEX funnel_event_idx ON funnel_events(event);
CREATE INDEX funnel_czas_idx ON funnel_events(created_at);
CREATE TABLE demo_uzycia (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, ip TEXT, fingerprint TEXT, case_id TEXT, created_at INTEGER NOT NULL);
CREATE INDEX demo_email_idx ON demo_uzycia(email);
CREATE INDEX demo_ip_idx ON demo_uzycia(ip);
CREATE INDEX demo_fp_idx ON demo_uzycia(fingerprint);
CREATE TABLE limity_zadan (
  klucz  TEXT PRIMARY KEY,
  liczba INTEGER NOT NULL DEFAULT 0,
  okno   INTEGER NOT NULL
);
CREATE INDEX limity_zadan_okno ON limity_zadan (okno);
CREATE TABLE poczta_dziennik (id INTEGER PRIMARY KEY AUTOINCREMENT, rodzaj TEXT NOT NULL, adres TEXT NOT NULL, ok INTEGER NOT NULL, blad TEXT, resend_id TEXT, created_at INTEGER NOT NULL);
CREATE INDEX poczta_dziennik_czas ON poczta_dziennik (created_at);
