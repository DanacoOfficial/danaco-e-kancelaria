-- Jednorazowe: dwa konta właściciela z planem przyznanym, bez płatności i bez terminu (polecenie z 08.10.2026).
--   dnaharnowicz@danaco-group.pl — rola admin, Konto Kancelaria (1 GB), 100 zapytań AI tygodniowo;
--   tomasz.nah@gmail.com         — konto gościa (rola klient), Konto Premium (250 MB), 20 zapytań AI tygodniowo.
-- Konta mają potwierdzony adres; logowanie odsyłaczem e-mail jak na każdym koncie.
-- Plik jest idempotentny: ponowne wykonanie nie tworzy duplikatów i przywraca opisany stan.
--
-- Wykonuje koordynator wydania PO migracji 2026-10-09-plany-przyznane.sql; to NIE jest migracja:
--   wrangler d1 execute lexai-db --remote --file=src/db/jednorazowe/2026-10-09-konta-wlasciciela.sql

INSERT INTO users (id, email, email_verified_at, terms_accepted_at, created_at, rola)
SELECT lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))), 2) || '-'
       || substr('89ab', 1 + (abs(random()) % 4), 1) || substr(lower(hex(randomblob(2))), 2) || '-' || lower(hex(randomblob(6))),
       'dnaharnowicz@danaco-group.pl',
       CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000,
       CAST(strftime('%s', 'now') AS INTEGER) * 1000, 'admin'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'dnaharnowicz@danaco-group.pl');

INSERT INTO users (id, email, email_verified_at, terms_accepted_at, created_at, rola)
SELECT lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))), 2) || '-'
       || substr('89ab', 1 + (abs(random()) % 4), 1) || substr(lower(hex(randomblob(2))), 2) || '-' || lower(hex(randomblob(6))),
       'tomasz.nah@gmail.com',
       CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000,
       CAST(strftime('%s', 'now') AS INTEGER) * 1000, 'klient'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'tomasz.nah@gmail.com');

UPDATE users SET email_verified_at = COALESCE(email_verified_at, CAST(strftime('%s', 'now') AS INTEGER) * 1000), rola = 'admin'
 WHERE email = 'dnaharnowicz@danaco-group.pl';
UPDATE users SET email_verified_at = COALESCE(email_verified_at, CAST(strftime('%s', 'now') AS INTEGER) * 1000), rola = 'klient'
 WHERE email = 'tomasz.nah@gmail.com';

INSERT INTO konto_plany_przyznane (user_id, produkt_id, zapytan_ai_tydzien, powod, przyznano_at, updated_at)
SELECT id, 'konto-kancelaria', 100, 'konto właściciela (admin)',
       CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000
  FROM users WHERE email = 'dnaharnowicz@danaco-group.pl'
ON CONFLICT(user_id) DO UPDATE SET produkt_id = excluded.produkt_id, zapytan_ai_tydzien = excluded.zapytan_ai_tydzien,
  powod = excluded.powod, updated_at = excluded.updated_at;

INSERT INTO konto_plany_przyznane (user_id, produkt_id, zapytan_ai_tydzien, powod, przyznano_at, updated_at)
SELECT id, 'konto-premium', 20, 'konto gościa właściciela',
       CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000
  FROM users WHERE email = 'tomasz.nah@gmail.com'
ON CONFLICT(user_id) DO UPDATE SET produkt_id = excluded.produkt_id, zapytan_ai_tydzien = excluded.zapytan_ai_tydzien,
  powod = excluded.powod, updated_at = excluded.updated_at;

SELECT u.email, u.rola, u.email_verified_at IS NOT NULL AS potwierdzony, p.produkt_id, p.zapytan_ai_tydzien
  FROM users u JOIN konto_plany_przyznane p ON p.user_id = u.id
 WHERE u.email IN ('dnaharnowicz@danaco-group.pl', 'tomasz.nah@gmail.com');
