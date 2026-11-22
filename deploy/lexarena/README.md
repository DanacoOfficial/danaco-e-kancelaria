<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# deploy/lexarena — przepis wydania Danaco Core LexArena i wzór konfiguracji

## Cel
Przepis wydania programu `lexarena` (`release.conf`, `steps/`, `systemd/`) i wzór konfiguracji osobnej usługi engine
LexArena: produkcja `danaco-e-kancelaria-lexarena` (127.0.0.1:8798) i staging `danaco-e-kancelaria-lexarena-staging`
(127.0.0.1:8799). Wzór opisuje nazwy zmiennych plików env; wartości (w tym sekret) są wyłącznie na serwerze
w `/etc/danaco/secrets/e-kancelaria-app/`.

## Kto korzysta
- Silnik wydań: `sudo danaco-managed-deploy --project /srv/projects/danaco-e-kancelaria --program lexarena …`
  (do P11.7 `skrypty/release-danaco-core-lexarena.sh`).
- Jednostki `systemd/danaco-e-kancelaria-lexarena.service` i `danaco-e-kancelaria-lexarena-staging.service` (czytają pliki env;
  instaluje je `steps/activate`).
- Proxy (`services/e-kancelaria/analysis-proxy`) i engine LexAI Pro dostają dopisane zmienne (`PROXY_LEXARENA_ENGINE_*`, `ENGINE_ZUZYCIE_INNE`).

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `release.conf`, `steps/{build,activate,check}`, `systemd/` | przepis wydania programu `lexarena` (opis `../README.md`) | admin | tak |
| `konfiguracja.przyklad.env` | nazwy zmiennych z opisowymi wartościami `<...>` dla plików env LexAreny, proxy i engine LexAI Pro (bez sekretów) | sesja wydań | tak |

### Instalacja plików env (sudo, na danaco-kvm-gra2)
Pliki env nie leżą w repozytorium. Zakłada je właściciel albo sesja z `sudo`, bez wypisywania wartości:
1. `/etc/danaco/secrets/e-kancelaria-app/ekancelaria-lexarena.env` i `ekancelaria-lexarena-staging.env`: zawartość wg
   `konfiguracja.przyklad.env`, prawa jak `ekancelaria-analysis-service.env` (0640, `root:danaco-ekancelaria-lexai-pro`); `LEXARENA_ENGINE_SECRET` generowany
   losowo, wartość nigdy na ekran.
2. `ekancelaria-analysis-proxy.env`: dopisać `PROXY_LEXARENA_ENGINE_URL` i `PROXY_LEXARENA_ENGINE_SECRET` (ta sama wartość co `LEXARENA_ENGINE_SECRET`).
3. `ekancelaria-analysis-service.env`: dopisać dziennik zużycia LexAreny do `ENGINE_ZUZYCIE_INNE`.
4. Jednostki instaluje `steps/activate` przy wydaniu silnikiem (staging, potem produkcja tym samym wydaniem).
5. Po zmianie plików env: `sudo danaco-secrets-index` i wpis w `secrets/opisy-sekretow.tsv` (repozytorium `danaco-server-config`).

Użytkownik usługi (`danaco-ekancelaria-lexai-pro`) jest zmieniany w jednym miejscu: `User=` w obu jednostkach `systemd/` oraz pole
`konto` w `miejsce.json` config Code CLI `e-kancelaria/lexarena`.

## Sprzątanie
Nic tu nie narasta: katalog to przepis i wzór. Wycofanie usługi: `sudo systemctl disable --now danaco-e-kancelaria-lexarena
danaco-e-kancelaria-lexarena-staging`, jednostki i pliki env do kosza.
