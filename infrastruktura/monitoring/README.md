# infrastruktura/monitoring

## Cel
Strażnik stanu e-kancelaria.app na danaco-server (`alarm_ekancelaria.py`, instalowany jako
`/usr/local/sbin/ekancelaria-alarm.py`) i jego testy. Awaria e-kancelarii ma trafić do właściciela jako alarm krytyczny
z powiadomieniem push w danaco-diagnostic (`https://diagnostyka.danaco-group.pl`), a e-mail jest dodatkiem.

Za awarię uznajemy: niedziałającą stronę e-kancelaria.app, silnik, który nie odpowiada, analizy, które się nie wykonują,
oraz niedziałający most albo generator PDF.

### Co jest sprawdzane i jak często
| Co | Kto sprawdza | Jak często | Kiedy alarm krytyczny |
|---|---|---|---|
| `https://e-kancelaria.app/`, `/api/health`, `/cennik`, `/przepisy`, `/silnik/stan` (most przez bramę), `https://api.e-kancelaria.app/health` (Worker i baza D1) | danaco-diagnostic na danaco-nexus, z zewnątrz (cele `strony.dodatkowe` w ustawieniach danaco-server) | co 60 s | po 2 kolejnych nieudanych cyklach, każdy z dwiema powtórkami po 5 s (1–2 min) |
| most 3100, most-przepisy 3200, most-instytucje 3400, generator PDF 3500 (z sekretem), silnik 8792 (`/stan`, odpowiedź 200 z `"ok": true`, jedna powtórka po 3 s) | strażnik, tryb szybki | co minutę | po 2 kolejnych nieudanych przebiegach |
| wtyczka silnika, wszystkie konta Claude Code silnika (z rezerwą) na karencji | strażnik, tryb szybki (z `/stan` silnika) | co minutę | po 2 przebiegach |
| silnik LexArena 8798 (`/stan`, odpowiedź 200 z `"ok": true`, jedna powtórka po 3 s; osobna usługa `ekancelaria-lexarena`, niezależna od silnika analiz 8792) | strażnik, tryb szybki | co minutę | po 2 kolejnych nieudanych przebiegach |
| LexArena: wszystkie jej konta na karencji (`konta-lexarena`), `miejsce.ok` równe false (`miejsce-lexarena`); bez próbnego biegu modelu, tylko z `/stan` | strażnik, tryb szybki | co minutę | po 2 przebiegach; przy leżącej LexArenie zgłasza ją tylko jej wiersz kontroli stanu |
| kolejka stoi: analizy czekają, a żadna nie jest w toku | strażnik, tryb szybki | co minutę | po 5 kolejnych przebiegach (5 min) |
| same błędy: w ostatniej godzinie co najmniej 3 biegi silnika i żaden udany | strażnik, tryb szybki | co minutę | po 2 przebiegach |
| próbny bieg `/asystent` (piaskownica, konto, model) | strażnik, tryb szybki | co 15 min; po nieudanym biegu kolejny po minucie, przy trwającej awarii co 5 min; udany bieg klienta zastępuje próbny | po 2 kolejnych nieudanych biegach (najpóźniej ok. 16 min od awarii) |
| sprawy klientów: opłacone bez startu ponad 15 min albo w analizie ponad 40 min (Worker `/internal/sprawy`) | strażnik, tryb szybki | co minutę | po 2 przebiegach; Worker nieosiągalny = bez zmiany werdyktu (Workera pilnuje diagnostyka) |
| strażnik nie pracuje (wynik starszy niż 5 min albo nieczytelny) | danaco-diagnostic | co 10 s | od razu |
| pozostałe kontrole (certyfikaty, dyski, swap, restarty usług, wyszukiwarka, strefa przepisów, poczta do klientów, dziennik Workera, konta CLI, sprawy z błędem) | strażnik, tryb pełny | co 15 min | tylko e-mail (ten sam najwyżej raz na 6 h) |

Usługa `ekancelaria-lexarena` jest też na liście usług kontroli trybu pełnego (czy działa, samoczynne restarty). Most wystawia
jej `/stan` jako `https://e-kancelaria.app/silnik/lexarena/stan`; monitoring zewnętrzny w danaco-diagnostic można dopisać
opcjonalnie.

Kontrola kont CLI (raz na 6 h) pobiera wiersz polecenia z miejsca Code CLI `e-kancelaria/kontrola-kont`
(`danaco-code-cli polecenie`): program z magazynu Code CLI, model i ustawienia z `danaco-config`; niedostępne miejsce zgłasza sprawę
„Kontrola kont Claude Code nie ruszyła”, a nie awarię kont. Wyjście programu jest JSON-em (`--output-format json`);
strażnik wyciąga z niego powód (`opis_bledu_konta`): „limit konta (…)” przy komunikacie o limicie, w innych przypadkach
„błąd <kod>: <treść>”; bez JSON-u zostaje surowy tekst (do 160 znaków).

Kontrola Search Console (tryb pełny, `kontrola_gsc`): sprawa „Kontrola Search Console nie ruszyła”, gdy jednostka
`ekancelaria-gsc-kontrola` jest w stanie `failed` albo po 10:30 UTC nie ma dzisiejszego pliku
`kontrola-RRRR-MM-DD.json` w `/danaco-server/danaco-services/logs/e-kancelaria-app/production/gsc/` (timer startuje
08:20 UTC z opóźnieniem do 10 min). Bez tej kontroli nie idą też codzienne zgłoszenia do Indexing API (`ExecStartPost`).
Jednostka strażnika działa jako root z `ProtectSystem=strict`, więc odczyt katalogu `gsc/` (0750 admin) i `systemctl is-failed`
nie wymagają zmiany jednostki. Alarm: e-mail, ten sam najwyżej raz na 6 h.

Odstęp próbnego biegu (15 min, wcześniej 60 min): każdy bieg zużywa limit konta Claude, więc biegów jest najwyżej 96 na
dobę (krótkie pytanie, rozłożone na konta silnika), a przy ruchu klientów prawie wcale. Awaria z 07.10.2026 (24 min
„bwrap: execvp claude”) zostałaby wykryta w ciągu kwadransa zamiast godziny; częstsze biegi zjadałyby limit potrzebny
klientom, a awarie samego procesu silnika i kolejki wykrywają co minutę kontrole bez biegu.

### Kiedy przychodzi push
Strażnik w trybie szybkim zapisuje wynik do
`/danaco-server/danaco-services/danaco-diagnostic/data/kontrole/e-kancelaria.json` (format: `dane/kontrole/README.md`
usługi danaco-diagnostic). Usługa diagnostyki na danaco-server zamienia kontrolę w stanie `blad` w alarm krytyczny
(obszar „Kontrola aplikacji”), a danaco-nexus wysyła od razu e-mail i powiadomienie push (dociera także wtedy, gdy
danaco-server nie działa — wtedy przychodzi alarm braku łączności i alarm strony z zewnątrz). Po naprawie, gdy alarm
nie wraca przez 3 minuty, przychodzi osobne powiadomienie „Wraca do normy”.

### Polecenia
- Tryb pełny: `sudo /usr/bin/python3 /usr/local/sbin/ekancelaria-alarm.py` (timer `ekancelaria-alarm.timer`).
- Tryb szybki: `… ekancelaria-alarm.py --szybka` (timer `ekancelaria-alarm-szybki.timer`).
- Próba bez zapisu, bez poczty i bez próbnego biegu: `--proba` albo `--szybka --proba`.
- Testy: `python3 -m unittest discover -s infrastruktura/monitoring -p 'test_*.py'`.
- Instalacja: `skrypty/instaluj-infrastrukture.sh` (podgląd), potem `--wykonaj`.

## Kto korzysta
Jednostki `ekancelaria-alarm.service` i `ekancelaria-alarm-szybki.service` (root) na danaco-server, usługa
danaco-diagnostic (czyta wynik trybu szybkiego), właściciel (e-mail i push), koordynator wdrożeń.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | agenci e-kancelarii | tak |
| `alarm_ekancelaria.py` | strażnik: tryb pełny (e-mail) i szybki (wynik dla danaco-diagnostic) | agenci e-kancelarii | tak |
| `test_alarm.py` | testy strażnika bez sieci | agenci e-kancelarii | tak |

Stan strażnika na serwerze (poza repozytorium): `/var/lib/ekancelaria-alarm/` — znaczniki ciszy e-maili, `bieg-silnika`
(wynik ostatniego biegu), `bieg.blokada`, `szybka.json` (liczniki potwierdzeń trybu szybkiego), `generator.json`,
`restarty.json`, `konta-cli`, `ostatni-bieg`.

## Sprzątanie
W repozytorium nic nie jest czyszczone automatycznie. Stan w `/var/lib/ekancelaria-alarm/` strażnik nadpisuje sam;
usunięcie `szybka.json` zeruje liczniki potwierdzeń. Wycofanie trybu szybkiego: wyłączyć
`ekancelaria-alarm-szybki.timer` i usunąć przez `rm` plik `e-kancelaria.json` z `dane/kontrole/` diagnostyki (inaczej
jego nieświeży wynik da alarm krytyczny o braku strażnika).
