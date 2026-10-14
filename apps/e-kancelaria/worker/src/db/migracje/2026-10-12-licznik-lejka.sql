-- Anonimowe dzienne liczniki lejka sprzedaży (decyzja właściciela z 12.10.2026: pomiar także bez zgody na cookies).
-- Wiersz = jedna doba UTC, jedno zdarzenie, kanał i kampania ze strony wejścia (bez adresów, bez identyfikatora
-- kliknięcia, bez identyfikatora sesji, bez adresu IP) oraz krok/pakiet. Kolumna liczba rośnie o 1 przy każdym zdarzeniu.
-- Retencja: 365 dni (krok „licznik_lejka” w lib/retencja.ts), jak zdarzenia statystyczne.
--
-- Wykonanie (po zatwierdzeniu, PRZED wdrożeniem Workera, który zapisuje do tabeli):
--   wrangler d1 execute lexai-db --remote --file=src/db/migracje/2026-10-12-licznik-lejka.sql
-- Wycofanie: DROP TABLE lejek_dzienny (nic jej nie wymaga) albo D1 Time Travel.
-- Odczyt dobowy: SELECT dzien, zdarzenie, kanal, SUM(liczba) FROM lejek_dzienny GROUP BY 1,2,3 ORDER BY 1 DESC;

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
