# infrastruktura/lexarena

## Cel
Wzór konfiguracji osobnej usługi engine LexArena (Danaco Core LexArena): produkcja `ekancelaria-lexarena-engine` (127.0.0.1:8798)
i staging `ekancelaria-lexarena-engine-staging` (127.0.0.1:8799). Katalog opisuje nazwy zmiennych plików env; wartości
(w tym sekret) są wyłącznie na serwerze w `/etc/danaco/secrets/e-kancelaria-app/`.

## Kto korzysta
- Właściciel serwera i sesje wydań (`skrypty/release-danaco-core-lexarena.sh`), instalujące pliki env przed pierwszym wydaniem.
- Jednostki `infrastruktura/systemd/ekancelaria-lexarena-engine.service` i `ekancelaria-lexarena-engine-staging.service` (czytają pliki env).
- Proxy (`infrastruktura/engine-proxy`) i engine LexAI Pro dostają dopisane zmienne (`PROXY_LEXARENA_ENGINE_*`, `ENGINE_ZUZYCIE_INNE`).

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| konfiguracja.przyklad.env | nazwy zmiennych z opisowymi wartościami `<...>` dla plików env LexAreny, proxy i engine LexAI Pro (bez sekretów) | sesja wydań | tak |

### Instalacja plików env (sudo, na danaco-server)
Pliki env nie leżą w repozytorium. Zakłada je właściciel albo sesja z `sudo`, bez wypisywania wartości:
1. `/etc/danaco/secrets/e-kancelaria-app/ekancelaria-lexarena-engine.env` i `ekancelaria-lexarena-engine-staging.env`: zawartość wg
   `konfiguracja.przyklad.env`, prawa jak `ekancelaria-engine.env` (0640, `root:ekancelaria-silnik`); `LEXARENA_ENGINE_SECRET` generowany
   losowo, wartość nigdy na ekran.
2. `ekancelaria-engine-proxy.env`: dopisać `PROXY_LEXARENA_ENGINE_URL` i `PROXY_LEXARENA_ENGINE_SECRET` (ta sama wartość co `LEXARENA_ENGINE_SECRET`).
3. `ekancelaria-engine.env`: dopisać dziennik zużycia LexAreny do `ENGINE_ZUZYCIE_INNE`.
4. Jednostki: `skrypty/instaluj-infrastrukture.sh --wykonaj` (obejmuje nowe pliki `systemd/*.service` globem), potem
   `sudo systemctl enable ekancelaria-lexarena-engine ekancelaria-lexarena-engine-staging`, a następne kroki wg `skrypty/release-danaco-core-lexarena.sh`.
5. Po zmianie plików env: `sudo danaco-secrets-index` i wpis w `secrets/opisy-sekretow.tsv` (repozytorium `danaco-serwer-config`).

Użytkownik usługi (`ekancelaria-silnik`; nazwa konta systemowego do decyzji właściciela) jest zmieniany w jednym miejscu: `User=` w obu jednostkach oraz pole `konto`
w `miejsce.json` config Code CLI `e-kancelaria/lexarena`.

## Sprzątanie
Nic tu nie narasta: katalog to wzór. Wycofanie usługi: `sudo systemctl disable --now ekancelaria-lexarena-engine
ekancelaria-lexarena-engine-staging`, jednostki i pliki env do kosza.
