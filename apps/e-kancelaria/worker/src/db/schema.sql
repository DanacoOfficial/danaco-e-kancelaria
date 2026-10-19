-- Schemat D1 `lexai-db` w stanie produkcji po wszystkich migracjach z src/db/migracje.
--
-- Plik służy do założenia NOWEJ bazy (wrangler d1 execute <baza> --file=src/db/schema.sql)
-- i jest idempotentny: każde polecenie to CREATE ... IF NOT EXISTS. Istniejącej bazy
-- nie zmienia — zmiany schematu idą WYŁĄCZNIE jako kolejne pliki w src/db/migracje,
-- a ten plik aktualizuje się razem z nimi. Zgodność pilnuje test/schemat.test.ts:
-- migawka produkcji (test/schemat-d1-production.sql) + migracje musi dać dokładnie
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
  platnosc TEXT,                      -- oczekuje | oplacona | nieudana | zwrocona | zwrocona_czesciowo | spor | spor_wygrany | spor_przegrany | do_wyjasnienia (kwota albo pakiet niezgodne z cennikiem: ręczna weryfikacja, analiza nie rusza)
  platnosc_at INTEGER,
  parent_case_id TEXT,                -- sprawa macierzysta zamówienia dokupionego po wyniku
  dane_pisma TEXT,                    -- JSON: dane stron do komparycji pisma (z PESEL); usuwa retencja razem z treścią
  dane_pisma_at INTEGER,
  abonament_id TEXT,                  -- abonament, w ramach którego zlecono analizę (platnosc = 'abonament')
  file_bytes INTEGER NOT NULL DEFAULT 0, -- bajty plików potwierdzonych; inicjalizowane z R2 przy pierwszym uploadzie po migracji
  file_count INTEGER NOT NULL DEFAULT 0, -- liczba plików potwierdzonych; razem z rezerwacjami ogranicza równoległe uploady
  pliki_retencja_at INTEGER,            -- prefiks R2 przeskanowany przez retencję, także gdy file_keys było puste
  proba_cli TEXT,                       -- identyfikator aktywnej próby biegu engine (proxy odsyła go w oddzwonieniu)
  wynik_mail TEXT,                      -- oczekuje | wyslane | nieudane — wiadomość „wynik gotowy”, ponawiana przez cron
  wynik_mail_proby INTEGER NOT NULL DEFAULT 0,
  potwierdzenie_mail TEXT,              -- oczekuje | wyslane | nieudane — potwierdzenie zamówienia, ponawiane przez cron
  potwierdzenie_mail_proby INTEGER NOT NULL DEFAULT 0,
  konto_zachowane_at INTEGER,           -- analiza zachowana w przestrzeni konta: retencja treści jej nie usuwa
  konto_bajty INTEGER NOT NULL DEFAULT 0, -- rozmiar treści zachowanej analizy liczony do limitu przestrzeni konta
  konto_zwolniona_at INTEGER            -- użytkownik zwolnił analizę z przestrzeni: retencja nie zachowuje jej ponownie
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
CREATE INDEX IF NOT EXISTS idx_cases_abonament ON cases(abonament_id, created_at);
CREATE INDEX IF NOT EXISTS idx_cases_status_zmiana ON cases(status, updated_at);
CREATE INDEX IF NOT EXISTS idx_cases_zmiana ON cases(updated_at);
CREATE INDEX IF NOT EXISTS idx_cases_konto ON cases(user_id, konto_zachowane_at);

-- Rezerwacja limitu przed zapisem do R2. Wpis jest usuwany po zatwierdzeniu uploadu
-- albo kompensacji; stare wpisy po przerwanym procesie czyści retencja.
CREATE TABLE IF NOT EXISTS case_file_upload_reservations (
  id          TEXT PRIMARY KEY,
  case_id     TEXT NOT NULL,
  file_key    TEXT NOT NULL UNIQUE,
  size_bytes  INTEGER NOT NULL CHECK (size_bytes > 0),
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_case_file_upload_reservations_case
  ON case_file_upload_reservations(case_id, created_at);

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
  updated_at      INTEGER NOT NULL,
  potwierdzono_at INTEGER,                      -- ekspert potwierdził dostępność (niezależnie od ustalania terminu)
  powiadomiono_at INTEGER                       -- wiadomości do klienta i obsługi po opłaceniu wysłane
);
CREATE INDEX IF NOT EXISTS idx_konsultacje_status ON konsultacje(status, created_at);

-- Rejestr biegów engine Claude Code CLI: udane i nieudane, czas engine (czas_ms)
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
  czas_calkowity_ms INTEGER,
  proba_id          TEXT                -- próba biegu z oddzwonienia proxy; jedna dostawa na próbę
);
CREATE INDEX IF NOT EXISTS analizy_cli_case ON analizy_cli (case_id);
CREATE UNIQUE INDEX IF NOT EXISTS analizy_cli_proba ON analizy_cli(case_id, proba_id) WHERE proba_id IS NOT NULL;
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
  rola TEXT NOT NULL DEFAULT 'klient',          -- 'klient' | 'admin' — dostęp do sekcji /administracja
  sesje_od INTEGER                              -- sesje (JWT iat) wystawione nie później niż ta sekunda są unieważnione (BEZ-9)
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

-- Anonimowe dzienne liczniki lejka (pomiar bez zgody na cookies): bez identyfikatorów sesji, adresów IP i adresów stron.
-- Migracja: src/db/migracje/2026-10-12-licznik-lejka.sql.
CREATE TABLE IF NOT EXISTS lejek_dzienny (
  dzien     TEXT NOT NULL,
  zdarzenie TEXT NOT NULL,
  kanal     TEXT NOT NULL DEFAULT '-',
  kampania  TEXT NOT NULL DEFAULT '-',
  krok      TEXT NOT NULL DEFAULT '-',
  liczba    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (dzien, zdarzenie, kanal, kampania, krok)
);
CREATE INDEX IF NOT EXISTS lejek_dzienny_dzien ON lejek_dzienny (dzien);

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

-- Dziennik zdarzeń Workera: zdarzenia biznesowe i błędy bez danych osobowych (info 30 dni, błędy 180 dni).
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
-- Produkty spoza kreatora: abonamenty B2B, Pakiet rodzinny, LexArena, analiza VIP
-- (opis kolumn i statusów: src/db/migracje/2026-10-08-sprzedaz-produkty.sql)
-- ============================================================
-- cena_gr to cena NETTO w groszach (centach); kasa pobiera brutto: netto + VAT 23% (lib/produkty.ts, od 10.10.2026).
CREATE TABLE IF NOT EXISTS produkty_ceny (
  produkt_id   TEXT PRIMARY KEY,
  cena_gr      INTEGER NOT NULL CHECK (cena_gr > 0),
  waluta       TEXT NOT NULL DEFAULT 'pln' CHECK (waluta IN ('pln', 'eur')),
  ustawiono_at INTEGER NOT NULL
);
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
  updated_at              INTEGER NOT NULL,
  retencja_at             INTEGER,           -- czas pseudonimizacji po okresie dokumentacji rozliczeniowej
  realizacja_at           INTEGER            -- dostęp, abonament albo sprawa VIP uruchomione po opłaceniu
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_zamprod_sesja
  ON zamowienia_produktow(stripe_session_id)
  WHERE stripe_session_id IS NOT NULL AND stripe_session_id != '';
CREATE INDEX IF NOT EXISTS idx_zamprod_email ON zamowienia_produktow(email);
CREATE INDEX IF NOT EXISTS idx_zamprod_pi ON zamowienia_produktow(stripe_payment_intent);
CREATE INDEX IF NOT EXISTS idx_zamprod_sub ON zamowienia_produktow(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_zamprod_obsluga ON zamowienia_produktow(obsluga_status, obsluga_termin_do);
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

-- Jedna rezerwacja emaila obejmuje oczekujące checkouty i aktywny abonament.
-- Wygasa_at = NULL oznacza aktywną umowę; migracje i schema.sql mają ten sam kontrakt.
CREATE TABLE IF NOT EXISTS abonament_rezerwacje (
  email         TEXT PRIMARY KEY,
  zamowienie_id TEXT NOT NULL UNIQUE,
  wygasa_at     INTEGER,
  updated_at    INTEGER NOT NULL
);
INSERT OR IGNORE INTO abonament_rezerwacje (email, zamowienie_id, wygasa_at, updated_at)
SELECT lower(email), zamowienie_id, NULL, CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM abonamenty
WHERE status IN ('aktywny', 'zalegly', 'rezygnacja')
ORDER BY updated_at DESC;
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
CREATE TABLE IF NOT EXISTS lexarena_lista (
  email           TEXT PRIMARY KEY,
  zrodlo          TEXT,
  created_at      INTEGER NOT NULL,
  wykorzystano_at INTEGER,
  zarezerwowano_dla TEXT,                       -- zamówienie, któremu przypisano rabat early-access
  zarezerwowano_at  INTEGER,
  token_hash        TEXT,                       -- odsyłacz potwierdzający adres (NULL = wpis sprzed potwierdzeń)
  potwierdzono_at   INTEGER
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
  zakonczona_at   INTEGER,
  zrodla          TEXT                        -- JSON źródeł z LEX (migracja 2026-10-12-lexarena-zrodla.sql); NULL = bez źródeł
);
CREATE INDEX IF NOT EXISTS idx_lexses_dostep ON lexarena_sesje(dostep_id, created_at);

-- Druga opłacona sesja tej samej sprawy albo zamówienia: płatność do zwrotu, osobno od płatności finansującej.
CREATE TABLE IF NOT EXISTS platnosci_nadmiarowe (
  sesja_id        TEXT PRIMARY KEY,
  rodzaj          TEXT NOT NULL,              -- sprawa | zamowienie
  obiekt_id       TEXT NOT NULL,
  payment_intent  TEXT,
  subscription_id TEXT,
  kwota_gr        INTEGER,
  waluta          TEXT,
  stan            TEXT NOT NULL DEFAULT 'do_zwrotu',  -- do_zwrotu | zwrocona
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_platnadm_pi ON platnosci_nadmiarowe(payment_intent);
CREATE INDEX IF NOT EXISTS idx_platnadm_obiekt ON platnosci_nadmiarowe(obiekt_id);

-- ============================================================
-- Konta klientów: przestrzeń konta, wyszukiwarka AI bazy LEX, kredyty
-- (opis kolumn: src/db/migracje/2026-10-09-konta-klientow.sql)
-- ============================================================
CREATE TABLE IF NOT EXISTS konto_pliki (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  rodzaj      TEXT NOT NULL,                    -- plik | notatka | eksport-lex
  nazwa       TEXT NOT NULL,
  typ         TEXT NOT NULL,
  rozmiar     INTEGER NOT NULL CHECK (rozmiar >= 0),
  klucz       TEXT NOT NULL UNIQUE,             -- R2: konto/<user_id>/<id>
  zrodlo      TEXT,                             -- JSON: odnośnik do treści bazy LEX
  status      TEXT NOT NULL DEFAULT 'rezerwacja', -- rezerwacja | gotowy
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_konto_pliki_user ON konto_pliki(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_konto_pliki_status ON konto_pliki(status, created_at);

CREATE TABLE IF NOT EXISTS lex_ai_zapytania (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  zrodlo      TEXT NOT NULL,                    -- limit | zapytania | kredyty
  trasa       TEXT,
  created_at  INTEGER NOT NULL,
  zwrocono_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_lex_ai_user ON lex_ai_zapytania(user_id, created_at);

CREATE TABLE IF NOT EXISTS kredyty_ruchy (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL,
  saldo         TEXT NOT NULL CHECK (saldo IN ('kredyty', 'zapytania')),
  zmiana        INTEGER NOT NULL,
  powod         TEXT NOT NULL,                  -- zakup | zapytanie | zwrot_zapytania | zwrot_platnosci | analiza | zwrot_analizy
  zamowienie_id TEXT,
  zapytanie_id  TEXT,
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_kredyty_user ON kredyty_ruchy(user_id, saldo);
CREATE UNIQUE INDEX IF NOT EXISTS idx_kredyty_zamowienie
  ON kredyty_ruchy(zamowienie_id, powod)
  WHERE zamowienie_id IS NOT NULL;
-- Obciążenie i zwrot zapytania AI albo analizy na kredyty (powod analiza | zwrot_analizy, zapytanie_id = id sprawy).
CREATE UNIQUE INDEX IF NOT EXISTS idx_kredyty_zapytanie
  ON kredyty_ruchy(zapytanie_id, powod)
  WHERE zapytanie_id IS NOT NULL;

-- Klucze REST API konta z pakietem B2B (jawna wartość pokazywana raz, w bazie skrót SHA-256).
CREATE TABLE IF NOT EXISTS konto_klucze_api (
  id               TEXT PRIMARY KEY,
  user_id          TEXT NOT NULL,
  prefiks          TEXT NOT NULL,
  skrot            TEXT NOT NULL UNIQUE,
  nazwa            TEXT,
  created_at       INTEGER NOT NULL,
  uzyto_at         INTEGER,
  uniewazniono_at  INTEGER
);
CREATE INDEX IF NOT EXISTS idx_konto_klucze_user ON konto_klucze_api(user_id);

-- Plany konta przyznane przez Operatora: bez płatności i bez terminu; pierwszeństwo przed abonamentem
-- (opis kolumn: src/db/migracje/2026-10-09-plany-przyznane.sql)
CREATE TABLE IF NOT EXISTS konto_plany_przyznane (
  user_id            TEXT PRIMARY KEY,
  produkt_id         TEXT NOT NULL CHECK (produkt_id LIKE 'konto-%'),
  zapytan_ai_tydzien INTEGER CHECK (zapytan_ai_tydzien IS NULL OR zapytan_ai_tydzien >= 0), -- NULL = limit planu
  powod              TEXT,
  przyznano_at       INTEGER NOT NULL,
  updated_at         INTEGER NOT NULL
);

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
