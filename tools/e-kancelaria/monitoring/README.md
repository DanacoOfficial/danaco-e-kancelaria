<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# tools/e-kancelaria/monitoring

## Cel
Monitor stanu e-kancelaria.app na danaco-kvm-gra2 (`monitor_ekancelaria.py`, instalowany jako
`/usr/local/sbin/danaco-e-kancelaria-monitor.py`) i jego testy. Awaria e-kancelarii ma trafić do właściciela jako alarm krytyczny
z powiadomieniem push w danaco-diagnostic (`https://diagnostyka.danaco-group.pl`), a e-mail jest dodatkiem.

Za awarię uznajemy: niedziałającą stronę e-kancelaria.app, engine, który nie odpowiada, analizy, które się nie wykonują,
oraz niedziałający proxy albo generator PDF.

### Co jest sprawdzane i jak często
| Co | Kto sprawdza | Jak często | Kiedy alarm krytyczny |
|---|---|---|---|
| `https://e-kancelaria.app/`, `/api/health`, `/cennik`, `/przepisy`, `/engine/stan` (proxy przez serwer Caddy), `https://api.e-kancelaria.app/health` (Worker i baza D1) | danaco-diagnostic na danaco-nexus, z zewnątrz (cele `strony.dodatkowe` w ustawieniach danaco-server) | co 60 s | po 2 kolejnych nieudanych cyklach, każdy z dwiema powtórkami po 5 s (1–2 min) |
| proxy 3100, lex-proxy 3200, lex-instytucje-proxy 3400, generator PDF 3500 (z sekretem), engine 8792 (`/stan`, odpowiedź 200 z `"ok": true`, jedna powtórka po 3 s) | monitor, tryb szybki | co minutę | po 2 kolejnych nieudanych przebiegach |
| plugin engine, wszystkie konta Claude Code engine (z rezerwą) na cooldown | monitor, tryb szybki (z `/stan` engine) | co minutę | po 2 przebiegach |
| engine LexArena 8798 (`/stan`, odpowiedź 200 z `"ok": true`, jedna powtórka po 3 s; osobna usługa `danaco-e-kancelaria-lexarena`, niezależna od engine analiz 8792) | monitor, tryb szybki | co minutę | po 2 kolejnych nieudanych przebiegach |
| LexArena: wszystkie jej konta na cooldown (`konta-lexarena`), `config.ok` równe false (`config-lexarena`); bez próbnego biegu modelu, tylko z `/stan` | monitor, tryb szybki | co minutę | po 2 przebiegach; przy leżącej LexArenie zgłasza ją tylko jej wiersz kontroli stanu |
| kolejka stoi: analizy czekają, a żadna nie jest w toku | monitor, tryb szybki | co minutę | po 5 kolejnych przebiegach (5 min) |
| same błędy: w ostatniej godzinie co najmniej 3 biegi engine i żaden udany | monitor, tryb szybki | co minutę | po 2 przebiegach |
| próbny bieg `/asystent` (sandbox, konto, model) | monitor, tryb szybki | co 15 min; po nieudanym biegu kolejny po minucie, przy trwającej awarii co 5 min; udany bieg klienta zastępuje próbny | po 2 kolejnych nieudanych biegach (najpóźniej ok. 16 min od awarii) |
| sprawy klientów: opłacone bez startu ponad 15 min albo w analizie ponad 40 min (Worker `/internal/sprawy`) | monitor, tryb szybki | co minutę | po 2 przebiegach; Worker nieosiągalny = bez zmiany werdyktu (Workera pilnuje diagnostyka) |
| monitor nie pracuje (wynik starszy niż 5 min albo nieczytelny) | danaco-diagnostic | co 10 s | od razu |
| pozostałe kontrole (certyfikaty, dyski, swap, restarty usług, wyszukiwarka, strefa przepisów, poczta do klientów, dziennik Workera, konta CLI, sprawy z błędem) | monitor, tryb pełny | co 15 min | tylko e-mail (ten sam najwyżej raz na 6 h) |

Usługa `danaco-e-kancelaria-lexarena` jest też na liście usług kontroli trybu pełnego (czy działa, samoczynne restarty). Proxy wystawia
jej `/stan` jako `https://e-kancelaria.app/engine/lexarena/stan`; monitoring zewnętrzny w danaco-diagnostic można dopisać
opcjonalnie.

Kontrola kont CLI (raz na 6 h) pobiera wiersz polecenia z config Code CLI `e-kancelaria/kontrola-kont`
(`danaco-code-cli command`): program z magazynu Code CLI, model i ustawienia z `danaco-config`; niedostępny config zgłasza sprawę
„Kontrola kont Claude Code nie ruszyła”, a nie awarię kont. Wyjście programu jest JSON-em (`--output-format json`);
monitor wyciąga z niego powód (`opis_bledu_konta`): „limit konta (…)” przy komunikacie o limicie, w innych przypadkach
„błąd <kod>: <treść>”; bez JSON-u zostaje surowy tekst (do 160 znaków).

Kontrola Search Console (tryb pełny, `kontrola_gsc`): sprawa „Kontrola Search Console nie ruszyła”, gdy jednostka
`danaco-e-kancelaria-gsc-check` jest w stanie `failed` albo po 10:30 UTC nie ma dzisiejszego pliku
`kontrola-RRRR-MM-DD.json` w `/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/gsc/` (timer startuje
08:20 UTC z opóźnieniem do 10 min). Bez tej kontroli nie idą też codzienne zgłoszenia do Indexing API (`ExecStartPost`).
Jednostka monitor działa jako root z `ProtectSystem=strict`, więc odczyt katalogu `gsc/` (0750 admin) i `systemctl is-failed`
nie wymagają zmiany jednostki. Alarm: e-mail, ten sam najwyżej raz na 6 h.

Odstęp próbnego biegu (15 min, wcześniej 60 min): każdy bieg zużywa limit konta Claude, więc biegów jest najwyżej 96 na
dobę (krótkie pytanie, rozłożone na konta engine), a przy ruchu klientów prawie wcale. Awaria z 07.10.2026 (24 min
„bwrap: execvp claude”) zostałaby wykryta w ciągu kwadransa zamiast godziny; częstsze biegi zjadałyby limit potrzebny
klientom, a awarie samego procesu engine i kolejki wykrywają co minutę kontrole bez biegu.

### Kiedy przychodzi push
Monitor w trybie szybkim zapisuje wynik do
`/danaco-server/danaco-services/danaco-diagnostic/data/kontrole/e-kancelaria.json` (format: `dane/kontrole/README.md`
usługi danaco-diagnostic). Usługa diagnostyki na danaco-kvm-gra2 zamienia kontrolę w stanie `blad` w alarm krytyczny
(obszar „Kontrola aplikacji”), a danaco-nexus wysyła od razu e-mail i powiadomienie push (dociera także wtedy, gdy
danaco-server nie działa — wtedy przychodzi alarm braku łączności i alarm strony z zewnątrz). Po naprawie, gdy alarm
nie wraca przez 3 minuty, przychodzi osobne powiadomienie „Wraca do normy”.

### Polecenia
- Tryb pełny: `sudo /usr/bin/python3 /usr/local/sbin/danaco-e-kancelaria-monitor.py` (timer `danaco-e-kancelaria-monitor.timer`).
- Tryb szybki: `… danaco-e-kancelaria-monitor.py --szybka` (timer `danaco-e-kancelaria-monitor-fast.timer`).
- Próba bez zapisu, bez poczty i bez próbnego biegu: `--test-run` albo `--szybka --test-run`.
- Testy: `python3 -m unittest discover -s tools/e-kancelaria/monitoring -p 'test_*.py'`.
- Instalacja: `tools/e-kancelaria/skrypty/instaluj-infrastrukture.sh` (podgląd), potem `--wykonaj`.

## Kto korzysta
Jednostki `danaco-e-kancelaria-monitor.service` i `danaco-e-kancelaria-monitor-fast.service` (root) na danaco-kvm-gra2, usługa
danaco-diagnostic (czyta wynik trybu szybkiego), właściciel (e-mail i push), koordynator wdrożeń.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | agenci e-kancelarii | tak |
| `monitor_ekancelaria.py` | monitor: tryb pełny (e-mail) i szybki (wynik dla danaco-diagnostic) | agenci e-kancelarii | tak |
| `test_monitor.py` | testy monitor bez sieci | agenci e-kancelarii | tak |

Stan monitor na serwerze (poza repozytorium): `/srv/projects/danaco-e-kancelaria/environments/production/data/monitor/` — znaczniki ciszy e-maili, `bieg-engine`
(wynik ostatniego biegu), `bieg.blokada`, `szybka.json` (liczniki potwierdzeń trybu szybkiego), `generator.json`,
`restarty.json`, `konta-cli`, `ostatni-bieg`.

## Sprzątanie
W repozytorium nic nie jest czyszczone automatycznie. Stan w `/srv/projects/danaco-e-kancelaria/environments/production/data/monitor/` monitor nadpisuje sam;
usunięcie `szybka.json` zeruje liczniki potwierdzeń. Wycofanie trybu szybkiego: wyłączyć
`danaco-e-kancelaria-monitor-fast.timer` i usunąć przez `rm` plik `e-kancelaria.json` z `dane/kontrole/` diagnostyki (inaczej
jego nieświeży wynik da alarm krytyczny o braku monitor).
