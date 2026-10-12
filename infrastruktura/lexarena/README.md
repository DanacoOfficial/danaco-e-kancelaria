# infrastruktura/lexarena

## Cel
Wzór konfiguracji osobnej usługi silnika LexArena (Danaco Core LexArena): produkcja `ekancelaria-lexarena` (127.0.0.1:8798)
i przedsionek `ekancelaria-lexarena-przedsionek` (127.0.0.1:8799). Katalog opisuje nazwy zmiennych plików env; wartości
(w tym sekret) są wyłącznie na serwerze w `/etc/danaco/secrets/e-kancelaria-app/`.

## Kto korzysta
- Właściciel serwera i sesje wydań (`skrypty/wydanie-danaco-core-lexarena.sh`), instalujące pliki env przed pierwszym wydaniem.
- Jednostki `infrastruktura/systemd/ekancelaria-lexarena.service` i `ekancelaria-lexarena-przedsionek.service` (czytają pliki env).
- Most (`infrastruktura/most`) i silnik LexAI Pro dostają dopisane zmienne (`MOST_LEXARENA_*`, `SILNIK_ZUZYCIE_INNE`).

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| konfiguracja.przyklad.env | nazwy zmiennych z opisowymi wartościami `<...>` dla plików env LexAreny, mostu i silnika LexAI Pro (bez sekretów) | sesja wydań | tak |

### Instalacja plików env (sudo, na danaco-server)
Pliki env nie leżą w repozytorium. Zakłada je właściciel albo sesja z `sudo`, bez wypisywania wartości:
1. `/etc/danaco/secrets/e-kancelaria-app/ekancelaria-lexarena.env` i `ekancelaria-lexarena-przedsionek.env`: zawartość wg
   `konfiguracja.przyklad.env`, prawa jak `ekancelaria-silnik.env` (0640, `root:ekancelaria-silnik`); `LEXARENA_SEKRET` generowany
   losowo, wartość nigdy na ekran.
2. `ekancelaria-most.env`: dopisać `MOST_LEXARENA_URL` i `MOST_LEXARENA_SEKRET` (ta sama wartość co `LEXARENA_SEKRET`).
3. `ekancelaria-silnik.env`: dopisać dziennik zużycia LexAreny do `SILNIK_ZUZYCIE_INNE`.
4. Jednostki: `skrypty/instaluj-infrastrukture.sh --wykonaj` (obejmuje nowe pliki `systemd/*.service` globem), potem
   `sudo systemctl enable ekancelaria-lexarena ekancelaria-lexarena-przedsionek`, a następne kroki wg `skrypty/wydanie-danaco-core-lexarena.sh`.
5. Po zmianie plików env: `sudo danaco-secrets-index` i wpis w `secrets/opisy-sekretow.tsv` (repozytorium `danaco-serwer-config`).

Użytkownik usługi (`ekancelaria-silnik`) jest zmieniany w jednym miejscu: `User=` w obu jednostkach oraz pole `konto`
w `miejsce.json` miejsca Code CLI `e-kancelaria/lexarena`.

## Sprzątanie
Nic tu nie narasta: katalog to wzór. Wycofanie usługi: `sudo systemctl disable --now ekancelaria-lexarena
ekancelaria-lexarena-przedsionek`, jednostki i pliki env do kosza.
