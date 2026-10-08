-- Cennik B2B kredytowy (08.10.2026): pakiety Starter, Professional i Enterprise dopisują kredyty do konta,
-- a analizy i pisma zlecane w panelu albo przez REST API zużywają kredyty według wewnętrznego przelicznika
-- (worker/src/lib/przelicznik.ts). Klucze API należą do konta, nie do abonamentu.
--
-- Ruchy kredytów analiz: kredyty_ruchy.powod = 'analiza' (obciążenie) albo 'zwrot_analizy', zapytanie_id = id sprawy;
-- sprawa zlecona na kredyty ma cases.platnosc = 'kredyty'.
--
-- Wykonanie (po zatwierdzeniu cennika przez właściciela, PRZED wdrożeniem Workera z cennikiem kredytowym):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-09-zzz-kredyty-b2b.sql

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
-- Jedno obciążenie i najwyżej jeden zwrot na zapytanie albo sprawę (zwrot idempotentny przez INSERT OR IGNORE).
CREATE UNIQUE INDEX IF NOT EXISTS idx_kredyty_zapytanie
  ON kredyty_ruchy(zapytanie_id, powod)
  WHERE zapytanie_id IS NOT NULL;
