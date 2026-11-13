---
name: ekancelaria-zmiana-nazw-2026-10
description: >-
  Zmiana przenośni w nazwach technicznych e-kancelaria.app na standardowe terminy (silnik -> engine, most -> proxy,
  przedsionek -> staging, alarm i strażnik -> monitor, wtyczka -> plugin, piaskownica -> sandbox, karencja -> cooldown,
  atrapa -> mock, wydanie -> release, punkty przywracania -> rollback). Tabela nazw i czynności przy wydaniu poza
  repozytorium: pliki env, jednostki systemd, dane, Caddy, Worker, danaco-config, monitor. Kolejność i powrót.
  Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v1.0.0
date: 12.10.2026
mark: Danaco Core CRS
---

# Zmiana nazw technicznych 2026-10 — czynności przy wydaniu

Podstawa: `docs/decyzje-wlasciciela-2026-10-08.md` § 14 pkt 6 i 9 (decyzje z 12.10.2026, wieczór). Kod: gałąź
`zmiana-nazw-slownik-b` (start z `main` f274f02). Ta gałąź zmienia wyłącznie repozytorium; nic poza nim nie zostało
zmienione. Wszystko, co jest poza repozytorium (`/etc`, `/usr/local/sbin`, `danaco-config`, Cloudflare, dane), robi się
dopiero w oknie wydania, według sekcji 3. Zgodnie z § 14 pkt 5 jest to część jednego wydania: platforma + engine LexAI Pro +
engine LexArena.

## 1. Co się zmieniło w repozytorium

### 1.1 Katalogi i pliki

| Stara nazwa | Nowa nazwa |
|---|---|
| `danaco-core-lexai-pro/silnik/` | `danaco-core-lexai-pro/engine/` |
| `danaco-core-lexarena/silnik/` | `danaco-core-lexarena/engine/` |
| `danaco-core-{lexai-pro,lexarena}/silnik/serwer.py`, `test_serwer.py` | `.../engine/server.py`, `test_server.py` (plan zmiany nazw, wydanie usługi e-kancelaria; jednostki i skrypty release wskazują `engine/server.py`) |
| `danaco-core-lexai-pro/wtyczka/` | `danaco-core-lexai-pro/plugin/` |
| `danaco-core-lexai-pro/agenci/`, `danaco-core-lexarena/agenci/` | `.../agents/` |
| `danaco-core-lexai-pro/konfiguracja/przedsionek.env` | `.../konfiguracja/staging.env` |
| `danaco-core-lexai-pro/konfiguracja/analiza-kontrolna.json` | `.../konfiguracja/check-analysis.json` |
| `plugin/danaco-core-crs-066/danaco-lexai-pro/SILNIK.md` | `.../ENGINE.md` |
| `engine/przedsionek.py`, `test_przedsionek.py` | `engine/staging.py`, `test_staging.py` |
| `engine/atrapa_code_cli.py` | `engine/mock_code_cli.py` |
| `engine/miejsce_code_cli.py`, `test_miejsce_code_cli.py` | `engine/code_cli_config.py`, `test_code_cli_config.py` |
| `engine/proba_kontekstu.py` | `engine/context_check.py` |
| `engine/test_piaskownica.py` | `engine/test_sandbox.py` |
| `engine/testy/polecenia-miejsc/` | `engine/testy/polecenia-config/` |
| `infrastruktura/silnik/` (wzór env) | `infrastruktura/engine/` |
| `infrastruktura/most/` (`most.py`, `test_most.py`) | `infrastruktura/analysis-proxy/` (`analysis_proxy.py`, `test_analysis_proxy.py`) |
| `infrastruktura/most-przepisy/` (`most_przepisy.py`) | `infrastruktura/przepisy-proxy/` (`przepisy_proxy.py`) |
| `infrastruktura/most-instytucje/` (`most_instytucje.py`) | `infrastruktura/instytucje-proxy/` (`instytucje_proxy.py`) |
| `infrastruktura/monitoring/alarm_ekancelaria.py`, `test_alarm.py` | `infrastruktura/monitoring/monitor_ekancelaria.py`, `test_monitor.py` |
| `infrastruktura/systemd/wydania-uslug/ekancelaria-most.30-wydanie.conf` | `infrastruktura/systemd/service-releases/ekancelaria-analysis-proxy.30-release.conf` |
| `skrypty/wydanie-danaco-core-lexai-pro.sh` | `skrypty/release-danaco-core-lexai-pro.sh` |
| `skrypty/wydanie-danaco-core-lexarena.sh` | `skrypty/release-danaco-core-lexarena.sh` |
| `skrypty/wydanie-uslug.sh` | `skrypty/release-services.sh` (argument usługi: `analysis-proxy`) |
| `skrypty/wdroz-witryne.sh`, `skrypty/wdroz-workera.sh` | `skrypty/release-website.sh`, `skrypty/release-worker.sh` |
| `skrypty/punkty-przywracania.sh` | `skrypty/rollback-points.sh` |
| `skrypty/lighthouse-proba.sh` | `skrypty/lighthouse-test-run.sh` |
| `aplikacja/src/app/repozytorium/most.ts` (+ test) | `aplikacja/src/app/repozytorium/przepisy-proxy.ts` (+ test) |
| `aplikacja/src/lib/rozmowa-silnik.ts` (+ test) | `aplikacja/src/lib/lex-analysis-client.ts` (+ test; klient usługi analizy LEX) |
| `worker/src/lib/silnik-cli.ts` | `worker/src/lib/engine-cli.ts` |
| `worker/test/atrapy.ts`, `straznik.test.ts` | `worker/test/mocks.ts`, `monitor.test.ts` |
| `worker/test/schemat-d1-produkcja.sql` | `worker/test/schemat-d1-production.sql` |

### 1.2 Opcje skryptów

| Stara | Nowa |
|---|---|
| `--wycofaj` (release-*.sh) | `--rollback` |
| `--proba` (release-website.sh, release-worker.sh, release-services.sh, monitor, monitoring zewnętrzny) | `--test-run` |
| `--analiza-kontrolna` (release-danaco-core-lexai-pro.sh) | `--check-analysis` |
| `--przedsionek`, `--produkcja` (release-danaco-core-lexai-pro.sh, release-danaco-core-lexarena.sh) | `--staging`, `--production` |
| `--silnik` (rollback-points.sh) | `--engine` (rodzaj punktu: `engine` albo `plugin`) |
| `--wydanie KATALOG` (rollback-points.sh) | `--release KATALOG` |

### 1.3 Jednostki systemd (repozytorium: `infrastruktura/systemd/`)

Nazwy według słownika docelowego (`danaco-diagnostic/docs/plan-zmiany-nazw.md` §1, wydanie usługi e-kancelaria i §12: usługa analizy to
`ekancelaria-analysis-service`, nie dosłowne `engine`). Kolumna „stan” — odczyt `systemctl` z 13.10.2026 15:40 UTC.
Wariant pośredni (`ekancelaria-engine*`, `-engine-proxy`, `-lex-proxy`, `-lex-instytucje-proxy`, `-monitor-szybki`,
`-lexarena-engine*`) był zainstalowany tylko w staging; w wariancie docelowym jest zastępowany tak samo jak nazwy dawne.

| Dawna jednostka (produkcja) | Wariant pośredni (tylko staging) | Nowa jednostka (wariant docelowy) | Stan na serwerze 13.10 |
|---|---|---|---|
| `ekancelaria-silnik.service` (+ `.d/10-grupa-i-wyjscie.conf`, `20-umask-etap2.conf`) | — | `danaco-e-kancelaria-analysis-service.service` (+ te same pliki `.d`) | dawna: enabled, active |
| `ekancelaria-silnik-przedsionek.service` | `ekancelaria-engine-staging.service` | `danaco-e-kancelaria-analysis-service-staging.service` | dawna: disabled; wariant pośredni: active (drop-in `90-przed-oknem-2026-10.conf`) |
| — | — | `danaco-e-kancelaria-lexarena.service` | brak (pierwsza instalacja produkcji LexAreny) |
| — | `ekancelaria-lexarena-engine-staging.service` | `danaco-e-kancelaria-lexarena-staging.service` | wariant pośredni: active |
| `ekancelaria-most.service` (+ `.d/10-wyjscie.conf`) | — | `danaco-e-kancelaria-analysis-proxy.service` | dawna: enabled, active |
| `ekancelaria-most-przepisy.service` (+ `.d`) | — | `danaco-e-kancelaria-przepisy-proxy.service` | dawna: enabled, active |
| `ekancelaria-most-instytucje.service` (+ `.d`) | — | `danaco-e-kancelaria-instytucje-proxy.service` | dawna: enabled, active |
| `ekancelaria-alarm.service`, `.timer` | — | `danaco-e-kancelaria-monitor.service`, `.timer` | timer enabled |
| `ekancelaria-alarm-szybki.service`, `.timer` | — | `danaco-e-kancelaria-monitor-fast.service`, `.timer` | timer enabled |
| `ekancelaria-generator-pdf.service` | — | `danaco-e-kancelaria-pdf-generator.service` (port 3500 — dawną zatrzymać przed startem nowej) | dawna: enabled, active |
| `ekancelaria-retencja.service`, `.timer` (+ `/usr/local/sbin/ekancelaria-retencja.py`) | — | `danaco-e-kancelaria-retention.service`, `.timer` (+ `/usr/local/sbin/danaco-e-kancelaria-retention.py`) | timer enabled |
| `ekancelaria-gsc-kontrola.service`, `.timer` | — | `danaco-e-kancelaria-gsc-check.service`, `.timer` | timer enabled |
| `ekancelaria-licznik-googlebota.service`, `.timer` | — | `danaco-e-kancelaria-googlebot-counter.service`, `.timer` | timer enabled |

Bez zmian: `e-kancelaria.service` (nazwa własna). `danaco-lex-mcp-ekancelaria.service` działa już pod nową nazwą (dostarcza
ją projekt danaco-lex); martwa kopia `danaco-lex-most-ekancelaria.service` została usunięta z tego repozytorium.

Instalacja nowych plików: `skrypty/instaluj-infrastrukture.sh` (podgląd, potem `--wykonaj`). Skrypt nie usuwa starych
jednostek ani starych plików z `/etc`; robi to sekcja 3.

### 1.4 Zmienne środowiska (klucze w plikach env, w `wrangler.toml` i w kodzie)

Reguły (przedrostki): `SILNIK_*` -> `ENGINE_*`; `LEXARENA_*` -> `LEXARENA_ENGINE_*`; `MOST_*` -> `PROXY_*`;
`MOST_SILNIK_*` -> `PROXY_ENGINE_*`; `MOST_LEXARENA_*` -> `PROXY_LEXARENA_ENGINE_*`; w kluczach sekretów `SEKRET` -> `SECRET`
(`ENGINE_SECRET`, `LEXARENA_ENGINE_SECRET`, `PROXY_SECRET`, `PROXY_ENGINE_SECRET`, `PROXY_LEXARENA_ENGINE_SECRET`,
`PROXY_WORKER_SECRET`); reszta nazwy zostaje (np. `ENGINE_KATALOG_DANYCH`, `PROXY_LIMIT_CZASU`). Wyjątki słownikowe:

| Stary klucz | Nowy klucz |
|---|---|
| `SILNIK_SEKRET` | `ENGINE_SECRET` |
| `SILNIK_PRZEDSIONEK_URL`, `LEXARENA_PRZEDSIONEK_URL` | `ENGINE_STAGING_URL`, `LEXARENA_ENGINE_STAGING_URL` |
| `SILNIK_KARENCJA_*`, `LEXARENA_KARENCJA_*` | `ENGINE_COOLDOWN_*`, `LEXARENA_ENGINE_COOLDOWN_*` |
| `SILNIK_ODSWIEZANIE_KARENCJI`, `LEXARENA_ODSWIEZANIE_KARENCJI` | `ENGINE_ODSWIEZANIE_COOLDOWN`, `LEXARENA_ENGINE_ODSWIEZANIE_COOLDOWN` |
| `SILNIK_PIASKOWNICA`, `LEXARENA_PIASKOWNICA` | `ENGINE_SANDBOX`, `LEXARENA_ENGINE_SANDBOX` |
| `SILNIK_WTYCZKA`, `SILNIK_TRYB_WTYCZKI`, `SILNIK_PY_WTYCZKI`, `SILNIK_SKILL_WTYCZKI` | `ENGINE_PLUGIN`, `ENGINE_TRYB_PLUGIN`, `ENGINE_PY_PLUGIN`, `ENGINE_SKILL_PLUGIN` |
| `SILNIK_AGENCI`, `LEXARENA_AGENCI` | `ENGINE_AGENTS`, `LEXARENA_ENGINE_AGENTS` |
| `MOST_SEKRET`, `MOST_WORKER_SEKRET` | `PROXY_SECRET`, `PROXY_WORKER_SECRET` |
| `MOST_URL` (aplikacja) | `PROXY_URL` |
| `PRZEPISY_MOST_URL`, `INSTYTUCJE_MOST_URL` (aplikacja) | `PRZEPISY_PROXY_URL`, `INSTYTUCJE_PROXY_URL` |
| `LEX_SILNIK_URL`, `LEX_SILNIK_SEKRET` (aplikacja) | `LEX_ENGINE_URL`, `LEX_ENGINE_SECRET` |
| `DANACO_LEX_ROZMOWA_SILNIK_LIMIT_MS` (aplikacja) | `DANACO_LEX_ROZMOWA_ENGINE_LIMIT_MS` |
| Worker: `SILNIK_URL`, `SILNIK_SEKRET`, `SILNIK_TRYB` | `ENGINE_URL`, `ENGINE_SECRET`, `ENGINE_TRYB` |

Pełna lista (142 klucze, para po parze): z kodu zdjętego z f274f02 przepuszczonego przez te same reguły; kontrolna lista
dla każdego pliku env powstaje w kroku „Nowe pliki env obok starych" (porównanie nazw kluczy).

Bez zmian celowo (to nie nasze nazwy albo wartości kontraktu): `LEX_SILNIK_LIMIT_CZASU` i `LEX_SILNIK_ROWNOLEGLE`
(zmienne silnika projektu danaco-lex), `LEXARENA_INBOX` (skrzynka formularza lista oczekujących), `ASYSTENT_CLI_URL`,
`ASYSTENT_CLI_SEKRET`, `WORKER_SECRET`, `RETENCJA_TRYB` (wartości `wykonaj` i `proba`).

### 1.5 Trasy HTTP, nagłówki, pola kontraktu

| Stare | Nowe |
|---|---|
| publiczna trasa `/silnik/*` (Caddy -> proxy 3100) | `/engine/*` (`/engine/analiza`, `/engine/zlec`, `/engine/sprawa`, `/engine/asystent`, `/engine/lexarena/<krok>`, `/engine/stan`) |
| nagłówek `X-Silnik-Sekret` | `X-Engine-Secret` |
| nagłówek `X-Lexarena-Sekret` | `X-Lexarena-Engine-Secret` |
| `/stan` engine LexAI Pro: pola `wydanie`, `agenci`, `miejsca` | `release`, `agents`, `configs` |
| `/stan` engine LexArena: pola `wydanie`, `agenci`, `miejsce` | `release`, `agents`, `config` |
| `podlaczenie-przedsionka.json` (plik podłączenia, pole `wydanie`) | `podlaczenie-staging.json` (pole `release`) |
| `_meta.etapy_wtyczki`, `_meta.audyt_wtyczki` w wyniku analizy | `_meta.etapy_plugin`, `_meta.audyt_plugin` |
| odpowiedź Worker -> panel: `sprzedaz.silnik.*` | `sprzedaz.engine.*` |
| odpowiedź formularzy: `delivery: "most"` | `delivery: "proxy"` |
| kody błędów i zdarzeń: `blad_silnika`, `silnik_niedostepny`, `most_nieosiagalny`, `most_kod_*` | `blad_engine`, `engine_niedostepny`, `proxy_nieosiagalny`, `proxy_kod_*` |
| zdarzenia Workera: `wynik.blad_silnika`, `wynik.niepowodzenie_straznika`, `straznik_*` | `wynik.blad_engine`, `wynik.niepowodzenie_monitor`, `monitor_*` |
| pole czasu `czas_mostu_ms` | `czas_proxy_ms` |
| wartość etapu `produkcja` / `przedsionek` (`ENGINE_ETAP`) | `production` / `staging` |
| klucz `PUNKT`: `rodzaj=silnik\|wtyczka` | `rodzaj=engine\|plugin` (nowe punkty; patrz sekcja 4) |

Uwaga dla D1: wiersze `zdarzenia` sprzed wydania zachowują stare kody. Przeglądy, które liczą zdarzenia po kodzie,
muszą uwzględnić oba warianty przez okres retencji dziennika.

### 1.6 Ścieżki danych, dzienników i stanu (domyślne w kodzie)

Dane produkcji **nie zostają** w starych katalogach, tylko są przenoszone (`mv` na tym samym systemie plików: atomowe,
bez kopiowania, bez utraty danych; katalog docelowy nie może wcześniej istnieć):

| Stara ścieżka | Nowa ścieżka |
|---|---|
| `environments/production/data/silnik` | `environments/production/data/engine` |
| `environments/staging/data/silnik` | `environments/staging/data/engine` |
| `environments/production/data/most` | `environments/production/data/analysis-proxy` |
| `environments/production/data/alarm` | `environments/production/data/monitor` |
| `/danaco-server/danaco-services/logs/e-kancelaria-app/production/mosty/` | `.../production/proxy/` |
| `mosty/ekancelaria-most.log` | `proxy/ekancelaria-analysis-proxy.log` |
| `mosty/ekancelaria-most-przepisy.log` | `proxy/ekancelaria-przepisy-proxy.log` |
| `mosty/ekancelaria-most-instytucje.log` (jeśli jest) | `proxy/ekancelaria-instytucje-proxy.log` |
| `/var/lib/ekancelaria-silnik` (ścieżka zapisu w `miejsce.json`; katalog nie istnieje) | `/var/lib/ekancelaria-analysis-service` |
| `/var/lib/ekancelaria-alarm/konta-cli` (cel wyniku kontroli kont) | `/var/lib/ekancelaria-monitor/konta-cli` |
| `releases/danaco-core-lexai-pro/.poprzednie-produkcja` | `.poprzednie-production` |
| `releases/most/` (kanał wydań proxy, jeszcze nieużywany) | `releases/analysis-proxy/` |
| `/usr/local/sbin/ekancelaria-alarm.py` | `/usr/local/sbin/danaco-e-kancelaria-monitor.py` |

Użytkownik i grupa systemowa `ekancelaria-silnik` (uid 982, gid 977) zostają pod tą nazwą (plan-zmiany-nazw.md, decyzja o nazwach kont systemowych: nazwę konta
zmienia się wyłącznie na decyzję właściciela, razem z `User=` i ACL). Zmienia się tylko katalog domowy `.../data/silnik` ->
`.../data/engine` (krok „Konto systemowe i dane").

## 2. Poza repozytorium (do zmiany przy wydaniu)

### 2.1 Pliki env w `/etc/danaco/secrets/e-kancelaria-app/`

Nowe pliki powstają obok starych (stare zostają do końca weryfikacji). Wartości nie trafiają na ekran; zmieniają się
wyłącznie nazwy kluczy i ścieżki w wartościach (krok „Nowe pliki env obok starych"). Właściciel i tryb jak w pliku źródłowym.

| Źródło | Nowy plik (wariant docelowy) | Reguła nazw kluczy |
|---|---|---|
| `ekancelaria-silnik.env` (produkcja, dawne klucze) | `ekancelaria-analysis-service.env` | `engine.sed` + `wartosci.sed` + `sciezki.sed` |
| `ekancelaria-engine-staging.env` (wariant pośredni, klucze już `ENGINE_*`; używa go dziś staging) | `ekancelaria-analysis-service-staging.env` | tylko `sciezki.sed` (kopia z nową nazwą) |
| `ekancelaria-lexarena-engine.env` (wariant pośredni, klucze już `LEXARENA_ENGINE_*`) | `ekancelaria-lexarena.env` — **kolizja nazwy**: jeśli plik `ekancelaria-lexarena.env` z dawnymi kluczami `LEXARENA_*` istnieje, najpierw przenieść go do kwarantanny (krok „Nowe pliki env obok starych", nie nadpisywać) | tylko `sciezki.sed` |
| `ekancelaria-lexarena-engine-staging.env` (wariant pośredni) | `ekancelaria-lexarena-staging.env` | tylko `sciezki.sed` |
| `ekancelaria-most.env` | `ekancelaria-analysis-proxy.env` | `proxy.sed` + `wartosci.sed` + `sciezki.sed` |
| `ekancelaria-most-przepisy.env` | `ekancelaria-przepisy-proxy.env` | `proxy.sed` + `wartosci.sed` + `sciezki.sed` |
| `ekancelaria-most-instytucje.env` | `ekancelaria-instytucje-proxy.env` | `proxy.sed` + `wartosci.sed` + `sciezki.sed` |
| `ekancelaria-generator-pdf.env` | `ekancelaria-pdf-generator.env` | bez zmiany kluczy (`GENERATOR_PDF_*`); kopia z nową nazwą |
| `ekancelaria.env` (aplikacja; nazwa pliku bez zmiany) | ten sam plik | `aplikacja.sed` (klucze w pliku; ścieżki w wartościach nie występują) |
| `mcp-lex-ekancelaria.json`; `mcp-ekancelaria.env` (projekt danaco-lex, już po zmianie) | bez zmian | — |

`danaco-e-kancelaria-analysis-service-staging.service` wczytuje kolejno `ekancelaria-analysis-service.env` i
`-staging.env` (tak jak dziś w wariancie pośrednim: `ekancelaria-engine.env` + `ekancelaria-engine-staging.env`). Po kroku „Nowe pliki env obok starych" porównać same
nazwy kluczy (bez wartości) nowego `ekancelaria-analysis-service.env` z plikiem `ekancelaria-engine.env` wariantu pośredniego:
`diff <(sudo cut -d= -f1 $E/ekancelaria-engine.env | sort) <(sudo cut -d= -f1 $E/ekancelaria-analysis-service.env | sort)` —
różnica oznacza, że staging w wariancie pośrednim działał na innym zestawie kluczy niż produkcja; rozstrzygnąć przed oknem.

Konto `danaco-ekancelaria-analysis` jest grupą pliku (`root:danaco-ekancelaria-analysis`, 0640) dla env engine i LexArena oraz dla
`mcp-lex-ekancelaria.json`; nazwa grupy zostaje (decyzja o nazwach kont systemowych), nowe pliki dostają tę samą grupę (`chown --reference`).

Reguły `*.sed` (do `$TMPDIR`, kolejność ma znaczenie; każda dotyczy klucza na początku wiersza, także w wierszach
zakomentowanych):

```sed
# engine.sed
s/^(#?[[:space:]]*)SILNIK_SEKRET=/\1ENGINE_SECRET=/
s/^(#?[[:space:]]*)SILNIK_PRZEDSIONEK_URL=/\1ENGINE_STAGING_URL=/
s/^(#?[[:space:]]*)SILNIK_ODSWIEZANIE_KARENCJI=/\1ENGINE_ODSWIEZANIE_COOLDOWN=/
s/^(#?[[:space:]]*)SILNIK_KARENCJA_/\1ENGINE_COOLDOWN_/
s/^(#?[[:space:]]*)SILNIK_PIASKOWNICA=/\1ENGINE_SANDBOX=/
s/^(#?[[:space:]]*)SILNIK_TRYB_WTYCZKI=/\1ENGINE_TRYB_PLUGIN=/
s/^(#?[[:space:]]*)SILNIK_WTYCZKA=/\1ENGINE_PLUGIN=/
s/^(#?[[:space:]]*)SILNIK_PY_WTYCZKI=/\1ENGINE_PY_PLUGIN=/
s/^(#?[[:space:]]*)SILNIK_SKILL_WTYCZKI=/\1ENGINE_SKILL_PLUGIN=/
s/^(#?[[:space:]]*)SILNIK_AGENCI=/\1ENGINE_AGENTS=/
s/^(#?[[:space:]]*)SILNIK_/\1ENGINE_/

# lexarena.sed (po każdej regule szczegółowej "t kluczeOK" omija regułę ogólną, żeby nie podwoić ENGINE)
s/^(#?[[:space:]]*)LEXARENA_SEKRET=/\1LEXARENA_ENGINE_SECRET=/
t kluczeOK
s/^(#?[[:space:]]*)LEXARENA_PRZEDSIONEK_URL=/\1LEXARENA_ENGINE_STAGING_URL=/
t kluczeOK
s/^(#?[[:space:]]*)LEXARENA_ODSWIEZANIE_KARENCJI=/\1LEXARENA_ENGINE_ODSWIEZANIE_COOLDOWN=/
t kluczeOK
s/^(#?[[:space:]]*)LEXARENA_KARENCJA_/\1LEXARENA_ENGINE_COOLDOWN_/
t kluczeOK
s/^(#?[[:space:]]*)LEXARENA_PIASKOWNICA=/\1LEXARENA_ENGINE_SANDBOX=/
t kluczeOK
s/^(#?[[:space:]]*)LEXARENA_AGENCI=/\1LEXARENA_ENGINE_AGENTS=/
t kluczeOK
s/^(#?[[:space:]]*)LEXARENA_/\1LEXARENA_ENGINE_/
t kluczeOK
s/^(#?[[:space:]]*)SILNIK_ZUZYCIE_INNE=/\1ENGINE_ZUZYCIE_INNE=/
:kluczeOK

# proxy.sed
s/^(#?[[:space:]]*)MOST_LEXARENA_SEKRET=/\1PROXY_LEXARENA_ENGINE_SECRET=/
s/^(#?[[:space:]]*)MOST_LEXARENA_/\1PROXY_LEXARENA_ENGINE_/
s/^(#?[[:space:]]*)MOST_SILNIK_SEKRET=/\1PROXY_ENGINE_SECRET=/
s/^(#?[[:space:]]*)MOST_SILNIK_/\1PROXY_ENGINE_/
s/^(#?[[:space:]]*)MOST_WORKER_SEKRET=/\1PROXY_WORKER_SECRET=/
s/^(#?[[:space:]]*)MOST_SEKRET=/\1PROXY_SECRET=/
s/^(#?[[:space:]]*)MOST_/\1PROXY_/

# aplikacja.sed
s/^(#?[[:space:]]*)MOST_SEKRET=/\1PROXY_SECRET=/
s/^(#?[[:space:]]*)MOST_URL=/\1PROXY_URL=/
s/^(#?[[:space:]]*)PRZEPISY_MOST_URL=/\1PRZEPISY_PROXY_URL=/
s/^(#?[[:space:]]*)INSTYTUCJE_MOST_URL=/\1INSTYTUCJE_PROXY_URL=/
s/^(#?[[:space:]]*)LEX_SILNIK_URL=/\1LEX_ENGINE_URL=/
s/^(#?[[:space:]]*)LEX_SILNIK_SEKRET=/\1LEX_ENGINE_SECRET=/
s/^(#?[[:space:]]*)DANACO_LEX_ROZMOWA_SILNIK_LIMIT_MS=/\1DANACO_LEX_ROZMOWA_ENGINE_LIMIT_MS=/

# sciezki.sed (wartości: ścieżki w kluczach wszystkich plików engine, proxy i lexarena)
s#(/e-kancelaria-app/environments/(production|staging)/data)/silnik#\1/engine#g
s#(/e-kancelaria-app/environments/(production|staging)/data)/most#\1/analysis-proxy#g
s#(/e-kancelaria-app/environments/(production|staging)/data)/alarm#\1/monitor#g
s#(/danaco-core-(lexai-pro|lexarena))/silnik#\1/engine#g
s#(/danaco-core-lexai-pro)/wtyczka#\1/plugin#g
s#(/danaco-core-(lexai-pro|lexarena))/agenci#\1/agents#g
s#(/logs/e-kancelaria-app/(production|staging))/mosty#\1/proxy#g
s#/ekancelaria-most-przepisy\.log#/ekancelaria-przepisy-proxy.log#g
s#/ekancelaria-most\.log#/ekancelaria-analysis-proxy.log#g
s#/var/lib/ekancelaria-silnik#/var/lib/ekancelaria-analysis-service#g
# wariant pośredni -> wariant docelowy (pliki env stagingu w wariancie pośrednim)
s#(/e-kancelaria-app/environments/(production|staging)/data)/engine-proxy#\1/analysis-proxy#g
s#/ekancelaria-lex-instytucje-proxy\.log#/ekancelaria-instytucje-proxy.log#g
s#/ekancelaria-lex-proxy\.log#/ekancelaria-przepisy-proxy.log#g
s#/ekancelaria-engine-proxy\.log#/ekancelaria-analysis-proxy.log#g
s#/var/lib/ekancelaria-engine#/var/lib/ekancelaria-analysis-service#g

# wartosci.sed (wartości kluczy etapu i nazwa pliku podłączenia; stosować po regułach kluczy, bo wiersze mają już nowe klucze)
s/^(#?[[:space:]]*(LEXARENA_ENGINE_|ENGINE_)ETAP=)przedsionek$/\1staging/
s/^(#?[[:space:]]*(LEXARENA_ENGINE_|ENGINE_)ETAP=)produkcja$/\1production/
s#podlaczenie-przedsionka\.json#podlaczenie-staging.json#g
```

Kod porównuje etap z literałami `staging` i `production` (`staging.py`, `domyslne_zuzycie_inne`, kontrola `/stan.etap` w
`release-*.sh`), więc wartości `przedsionek` i `produkcja` w kluczu etapu muszą zostać zamienione razem z kluczami; inaczej
staging zachowywałby się jak produkcja. Wartości `PROXY_USLUGA` (`analiza`, `wyszukiwarka`) nie zmieniają się.

Reguły kluczy sprawdzono automatycznie na 142 nazwach zmiennych wyciągniętych z kodu f274f02 (0 rozbieżności z regułami
użytymi w kodzie).

### 2.2 Caddy

Źródło prawdy dla kodu: `infrastruktura/caddy/e-kancelaria.caddy` (repozytorium aplikacji). Na serwerze:
`/etc/caddy/witryny/e-kancelaria.caddy` to zwykły plik (nie dowiązanie), dziś identyczny z f274f02; instaluje go
`skrypty/instaluj-infrastrukture.sh --wykonaj` (kopia, walidacja jako konto `caddy`, `systemctl reload danaco-caddy`).
Kopia pomocnicza w `danaco-config`: `danaco-server-config/services/caddy/server/witryny/e-kancelaria.caddy` (README Caddy:
„zmiana w obu miejscach”) — zmienić tak samo.

Zmiana w pliku: blok `handle /silnik/*` -> `handle /engine/*`, matcher `@silnik path /silnik/*` -> `@engine path /engine/*`,
komentarze (`PROXY_LIMIT_CZASU`).

Opcjonalnie, na czas okna (usunąć po wdrożeniu Workera): alias dla starego Workera, który jeszcze woła `/silnik/*` ze
starym nagłówkiem:

```caddy
	handle /silnik/* {
		uri strip_prefix /silnik
		rewrite * /engine{uri}
		request_header X-Engine-Secret {http.request.header.X-Silnik-Sekret}
		reverse_proxy 127.0.0.1:3100
	}
```

(blok dokładnie w miejscu dzisiejszego `handle /silnik/*`, z tymi samymi ustawieniami limitów czasu co blok `/engine/*`).

### 2.3 Worker Cloudflare

`worker/wrangler.toml` (w repozytorium): `SILNIK_TRYB` -> `ENGINE_TRYB`, `SILNIK_URL` -> `ENGINE_URL` (zmienne jawne, wdrażane
razem z kodem). Sekret `SILNIK_SEKRET` -> `ENGINE_SECRET`:

1. Przed wdrożeniem kodu (krok „Sekret Workera"): `ENGINE_SECRET` z tą samą wartością co dziś `SILNIK_SEKRET` (wartość jest w
   `PROXY_SECRET` pliku proxy engine po zmianie nazw). Stary Worker ignoruje nowy sekret.
2. Po zaliczonej weryfikacji (krok „Po wydaniu”): usunięcie sekretu `SILNIK_SEKRET` (`wrangler secret delete SILNIK_SEKRET`).

Polecenia z `worker/` (token API z `/etc/danaco/secrets/api/cloudflare.env`, wartość sekretu przez stdin z pliku env, nigdy
w argumentach ani na ekranie):

```bash
sudo awk -F= '$1=="PROXY_SECRET"{sub(/^[^=]*=/,""); printf "%s", $0}' /etc/danaco/secrets/e-kancelaria-app/ekancelaria-analysis-proxy.env \
  | npx wrangler secret put ENGINE_SECRET
```

Wdrożenie: `skrypty/release-worker.sh --test-run` (kontrole), potem `skrypty/release-worker.sh --wykonaj`.

### 2.4 `danaco-config`

`danaco-code-cli-config` (po zmianie: `danaco-code-cli zloz` dla miejsc e-kancelarii; identyfikatory miejsc
`e-kancelaria/lexaipro`, `.../lexarena`, `.../pan-paragraf`, `.../kontrola-kont` zostają):

| Plik | Pole | Stara wartość | Nowa wartość |
|---|---|---|---|
| `danaco-e-kancelaria-config/lexaipro/miejsce.json` | `konto` | `ekancelaria-silnik` | bez zmiany (decyzja o nazwach kont systemowych) |
| to samo | `terytorium.zapis[0]` | `/var/lib/ekancelaria-silnik` | `/var/lib/ekancelaria-analysis-service` |
| to samo | `jednostka.nazwy` | `ekancelaria-silnik.service`, `ekancelaria-silnik-przedsionek.service` | `danaco-e-kancelaria-analysis-service.service`, `danaco-e-kancelaria-analysis-service-staging.service` |
| `danaco-e-kancelaria-config/lexarena/miejsce.json` | `konto`, `terytorium.zapis[0]`, `jednostka.nazwy` | `ekancelaria-silnik`, `/var/lib/ekancelaria-silnik`, `danaco-e-kancelaria-lexarena.service`, `ekancelaria-lexarena-przedsionek.service` | `ekancelaria-silnik` (decyzja o nazwach kont systemowych), `/var/lib/ekancelaria-analysis-service`, `danaco-e-kancelaria-lexarena.service`, `danaco-e-kancelaria-lexarena-staging.service` |
| `danaco-e-kancelaria-config/pan-paragraf/miejsce.json` | `konto`, `terytorium.zapis[0]` | `ekancelaria-silnik`, `/var/lib/ekancelaria-silnik` | `ekancelaria-silnik` (decyzja o nazwach kont systemowych), `/var/lib/ekancelaria-analysis-service` |
| `danaco-e-kancelaria/kontrola-kont/miejsce.json` | `konto`, `terytorium.zapis[0]` | jak wyżej | jak wyżej |
| `kontrola-kont/danaco-server.json` | `konto_systemowe` | `ekancelaria-silnik` | bez zmiany (decyzja o nazwach kont systemowych) |
| to samo | `konta_modelu.plik` | `.../ekancelaria-silnik.env` | `.../ekancelaria-analysis-service.env` |
| to samo | `konta_modelu.zmienna` | `SILNIK_PROFILE` | `ENGINE_PROFILE` |
| to samo | `terytorium.zapis[0]` | `/var/lib/ekancelaria-silnik` | `/var/lib/ekancelaria-analysis-service` |
| to samo | `cel_wyniku.sciezka` | `/var/lib/ekancelaria-alarm/konta-cli` | `/var/lib/ekancelaria-monitor/konta-cli` |
| to samo | `opis`, `cel_wyniku.alarm` | `strażnik ekancelaria-alarm`, `ekancelaria-alarm.service` | `monitor ekancelaria-monitor`, `danaco-e-kancelaria-monitor.service` |

Pliki `danaco-e-kancelaria/{analiza,czat,wyszukiwanie,lexarena-*}/miejsce.json` (stare konfiguracje sprzed § 14 pkt 7) mają
te same pola `konto`/`zapis` — zmienić tak samo albo usunąć na polecenie właściciela. Pole `wersja: "produkcja"` w miejscach
i `wersja_silnika: "produkcja"` w `kontrola-kont/danaco-server.json` to wartości schematu narzędzia wspólnego
`danaco-code-cli` — bez zmian. Opis `README.md` / `roznice-ze-startem.md` tych miejsc: zaktualizować nazwy jednostek.

`danaco-server-config`:

| Plik | Zmiana |
|---|---|
| `secrets/opisy-sekretow.tsv`, wiersze `e-kancelaria-app/ekancelaria-most.env`, `-most-przepisy.env`, `-most-instytucje.env`, `-silnik*.env`, `-lexarena.env`, `-lexarena-przedsionek.env` | nazwy plików i kolumna „do czego” według sekcji 2.1 (kolumna „używa”: nowe nazwy jednostek); `most-ekancelaria.env` bez zmian; po zmianie `sudo danaco-secrets-index` |
| `secrets-manifest.md` | wiersze plików z sekcji 2.1; właściciel bez zmiany (`root:danaco-ekancelaria-analysis`, decyzja o nazwach kont systemowych) |
| `accounts/server/passwd` | nazwa `ekancelaria-silnik` bez zmiany (decyzja o nazwach kont systemowych); tylko dom `.../data/engine` |
| `systemd/server/live-README.md` | wiersze `ekancelaria-alarm*` -> `ekancelaria-monitor*` |
| `bin/server/sbin/live-README.md` | wiersz `ekancelaria-alarm.py` -> `danaco-e-kancelaria-monitor.py` |
| `bin/server/sbin/danaco-sesje-czysc` (+ kopia w `bin/nexus/sbin/`) | `VARLIB=${DANACO_SESSIONS_CLEANUP_VARLIB:-/var/lib/ekancelaria-silnik}` -> `/var/lib/ekancelaria-analysis-service` oraz komentarze |
| `layout/server/secrets/e-kancelaria-app.md` | nazwy plików env, strażnik `ekancelaria-alarm` -> monitor `ekancelaria-monitor` |
| `diagnostic/nexus/live-README.md` (wiersz o próbnym biegu `/asystent`) | `ekancelaria-alarm-szybki.timer` -> `danaco-e-kancelaria-monitor-fast.timer` |
| `services/caddy/server/witryny/e-kancelaria.caddy` | jak w sekcji 2.2 |

Przed zmianą każdego z tych plików sprawdzić zgodnie z procedurą `danaco-config` (repozytorium + skrypt wdrożenia,
nie ręcznie w `/etc`).

### 2.5 Monitor stanu i monitoring zewnętrzny

* `/usr/local/sbin/ekancelaria-alarm.py` -> `/usr/local/sbin/danaco-e-kancelaria-monitor.py` (instaluje
  `instaluj-infrastrukture.sh`, nazwa pliku w repozytorium: `infrastruktura/monitoring/monitor_ekancelaria.py`).
* Timery: wyłączyć `ekancelaria-alarm.timer` i `ekancelaria-alarm-szybki.timer`, włączyć `danaco-e-kancelaria-monitor.timer` i
  `danaco-e-kancelaria-monitor-fast.timer` (instalator włącza nowe, starych nie wyłącza).
* Stan monitora: `data/alarm` -> `data/monitor` razem ze znacznikami; plik `bieg-silnika` (znacznik biegu) po zmianie nazwy
  powstaje jako `bieg-engine` — pierwszy przebieg odtwarza znacznik (jedna dodatkowa próba `/asystent`).
* Monitoring zewnętrzny na danaco-nexus: dawna jednostka `ekancelaria-monitor-zewnetrzny.{service,timer}` i
  `/usr/local/sbin/ekancelaria-monitor-zewnetrzny.py` -> `ekancelaria-external-monitor.{service,timer}` i
  `/usr/local/sbin/danaco-e-kancelaria-external-monitor.py` (repozytorium: `infrastruktura/external-monitor/`, plik `external_monitor.py`,
  instalacja według `INSTALACJA.md`). Kolejność na nexusie (ostatni krok okna, plan zmiany nazw, wydanie usługi e-kancelaria, krok 4): `disable --now` dawnego timera,
  instalacja nowej pary, `--test-run`, `enable --now danaco-e-kancelaria-external-monitor.timer`; dawne pliki do kwarantanny jak w kroku „Stare pliki jednostek".
  Nowa kopia sprawdza `/engine/stan`.
  Opcja `--proba` -> `--test-run`.
* Pierwszy przebieg po zmianie: `sudo python3 /usr/local/sbin/danaco-e-kancelaria-monitor.py --test-run` (kod 0, `uwag=0`).

## 3. Kolejność czynności przy wydaniu

Założenie: `main` w kopii roboczej `repositories/aplikacja` jest scalona z gałęzią `zmiana-nazw-slownik-b` dopiero w
kroku „Scalenie gałęzi do `main`" (jednostki proxy i monitora działają z tego drzewa, więc scalenie zmienia im ścieżki). Wszystko, co wymaga
`sudo`, wykonuje właściciel albo agent z jego zgodą. Okno: czas bez analiz klientów (`w_toku: 0`).

### Przygotowanie (produkcja bez zmian)

* **Punkt przywracania starym skryptem** (zanim cokolwiek się zmieni; z kopii `main` sprzed scalenia):
  `skrypty/punkty-przywracania.sh utworz --opis "przed zmianą nazw 2026-10"`. Punkty sprzed zmiany nazw czyta wyłącznie
  stary skrypt (patrz sekcja 4); nowy skrypt odmawia ich przywrócenia z komunikatem.
* **Kopia starych jednostek i skryptów** do powrotu: `git -C repositories/aplikacja archive f274f02 infrastruktura skrypty
  | tar -x -C $TMPDIR/stare-f274f02` (katalog zostaje do końca weryfikacji).
* **Nowe pliki env obok starych** (tabela 2.1). Bloki `*.sed` z sekcji 2.1 zapisać jako osobne pliki w `$TMPDIR`
  (`engine.sed`, `lexarena.sed`, `proxy.sed`, `aplikacja.sed`, `wartosci.sed`, `sciezki.sed`). Dla każdej pary stary -> nowy
  złożyć właściwy zestaw w jeden plik i zastosować go (przykład dla engine; analogicznie pozostałe pary z tabeli):

  ```bash
  E=/etc/danaco/secrets/e-kancelaria-app
  cat $TMPDIR/engine.sed $TMPDIR/wartosci.sed $TMPDIR/sciezki.sed > $TMPDIR/engine-wszystko.sed
  sudo sh -c 'sed -E -f "$1" "$2" > "$3" && chown --reference="$2" "$3" && chmod --reference="$2" "$3"' \
       _ $TMPDIR/engine-wszystko.sed $E/ekancelaria-silnik.env $E/ekancelaria-analysis-service.env
  # kontrole bez wypisywania wartości (wszystkie wyniki: 0 albo pusto)
  sudo cut -d= -f1 $E/ekancelaria-analysis-service.env | sort | uniq -d                                        # pusto: brak dubli kluczy
  sudo grep -cE '^(#?[[:space:]]*)(SILNIK_|MOST_|LEXARENA_[A-Z_]*SEKRET)' $E/ekancelaria-analysis-service.env   # 0: brak starych kluczy
  sudo grep -vE '^[[:space:]]*#' $E/ekancelaria-analysis-service.env | grep -cE '=(przedsionek|produkcja)$|silnik|wtyczk|przedsion|ekancelaria-most|/mosty|data/(most|alarm)'   # 0 (poza odwołaniami do projektu danaco-lex)
  ```

  Dla `ekancelaria.env` (aplikacja) tak samo, wynik do `ekancelaria.env.nowy` (potem `mv` w kroku „Pliki env").
* **Migracja D1** (addytywna, stary Worker ją ignoruje): na danaco-nexus
  `wrangler d1 execute lexai-db --remote --file=worker/src/db/migracje/2026-10-12-lexarena-zrodla.sql` — przed `release-worker.sh --wykonaj`.
* **Sekret Workera** `ENGINE_SECRET` (sekcja 2.3, polecenie `wrangler secret put`); stary Worker nadal działa.
* **Zmiany w `danaco-config`** (sekcja 2.4) jako commity w repozytoriach, jeszcze niewdrożone na serwer.
* **Sprawdzenia przed oknem**: `curl -s 127.0.0.1:8792/stan` -> `licznik.w_toku`, `w_kolejce`, `w_przekazaniu` równe 0;
  `systemctl is-active` dla `ekancelaria-silnik`, `ekancelaria-most*`, `ekancelaria-generator-pdf` (produkcja) oraz
  `ekancelaria-engine-staging`, `ekancelaria-lexarena-engine-staging` (staging w wariancie pośrednim); `df -h /danaco-server`.
  Okno produkcji: 18:00–20:30 UTC (plan-zmiany-nazw.md, zasada 6); `ekancelaria-monitor-fast` może w trakcie zgłosić alert —
  zapowiedzieć z góry. Retencja nie w przedziale 03:30–04:00.

### Okno wydania

* **Zatrzymanie i wyłączenie starych jednostek** (kolejność: monitor, proxy, engine):

  ```bash
  sudo systemctl disable --now ekancelaria-alarm.timer ekancelaria-alarm-szybki.timer
  sudo systemctl stop ekancelaria-alarm.service ekancelaria-alarm-szybki.service
  sudo systemctl disable --now ekancelaria-most.service ekancelaria-most-przepisy.service ekancelaria-most-instytucje.service
  sudo systemctl disable --now ekancelaria-silnik-przedsionek.service ekancelaria-silnik.service
  # staging wariantu pośredniego (jedyne jednostki wariantu pośredniego na serwerze)
  sudo systemctl disable --now ekancelaria-engine-staging.service ekancelaria-lexarena-engine-staging.service
  # pozostałe jednostki zmieniające nazwę w wariancie docelowym (port 3500 musi się zwolnić przed ekancelaria-pdf-generator)
  sudo systemctl disable --now ekancelaria-generator-pdf.service
  sudo systemctl disable --now ekancelaria-retencja.timer ekancelaria-gsc-kontrola.timer ekancelaria-licznik-googlebota.timer
  ```

  Produkcja LexAreny (`danaco-e-kancelaria-lexarena.service`) nie istnieje jeszcze na serwerze — nic do zatrzymania.
* **Scalenie gałęzi do `main`** (decyzja właściciela, `--ff-only`; bez `push` wykonuje się osobno).
* **Konto systemowe i dane** (usługi zatrzymane):

  ```bash
  R=/danaco-server/danaco-projects/e-kancelaria-app
  # Konto systemowe zostaje „ekancelaria-silnik” (nazwę kont ustala właściciel w osobnej sesji, 13.10.2026);
  # zmienia się wyłącznie katalog domowy, bo przenosimy katalog danych.
  sudo usermod -d $R/environments/production/data/engine ekancelaria-silnik
  sudo mv $R/environments/production/data/silnik $R/environments/production/data/engine
  # staging: 13.10 ma już data/engine (wariant pośredni) i nie ma data/silnik — ten wiersz pominąć, jeśli źródła brak
  [ -d $R/environments/staging/data/silnik ] && sudo mv $R/environments/staging/data/silnik $R/environments/staging/data/engine
  sudo mv $R/environments/production/data/most   $R/environments/production/data/analysis-proxy
  sudo mv $R/environments/production/data/alarm  $R/environments/production/data/monitor
  sudo mv $R/releases/danaco-core-lexai-pro/.poprzednie-produkcja $R/releases/danaco-core-lexai-pro/.poprzednie-production
  L=/danaco-server/danaco-services/logs/e-kancelaria-app/production
  sudo mv $L/mosty $L/proxy
  sudo mv $L/proxy/ekancelaria-most.log          $L/proxy/ekancelaria-analysis-proxy.log
  sudo mv $L/proxy/ekancelaria-most-przepisy.log $L/proxy/ekancelaria-przepisy-proxy.log
  ```

  Przed `mv` sprawdzić, że katalogi docelowe nie istnieją (`ls -d`); jeśli `production/data/engine` istnieje, to ślad uruchomienia
  testów z domyślnymi ścieżkami i trzeba go usunąć przez kosz, zanim `silnik` zostanie przeniesiony. Jeśli w katalogach danych
  leży stary plik `podlaczenie-przedsionka.json`, jest nieaktualny (chwilowe podłączenie) — przenieść do `$TMPDIR`.
  Rotowane dzienniki `*.log.N.gz` w `proxy/` przemianować analogicznie (nazwy bazowe jak wyżej).
* **Pliki env**: nowe pliki z kroku „Nowe pliki env obok starych" już leżą; w `ekancelaria.env` podmienić plik na wersję z nowymi kluczami
  (`mv ekancelaria.env.nowy ekancelaria.env`, zachować właściciela i tryb).
* **Instalacja konfiguracji repozytorium na serwer**: `skrypty/instaluj-infrastrukture.sh` (podgląd: lista nowych
  jednostek, `e-kancelaria.caddy`, `ekancelaria-dzienniki`, `danaco-e-kancelaria-monitor.py`), po sprawdzeniu
  `skrypty/instaluj-infrastrukture.sh --wykonaj` (instalacja, `daemon-reload`, walidacja i `reload` Caddy, włączenie timerów
  retencji, licznika Googlebota i monitora). Opcjonalnie wcześniej wstawić do Caddy alias `/silnik/*` (sekcja 2.2).
* **Stare pliki jednostek** z `/etc/systemd/system/`: przenieść do kwarantanny (nie kasować w oknie), potem `daemon-reload`:
  `ekancelaria-silnik.service`, `ekancelaria-silnik.service.d/`, `ekancelaria-silnik-przedsionek.service`,
  `ekancelaria-most.service`, `ekancelaria-most.service.d/`, `ekancelaria-most-przepisy.service`, `ekancelaria-most-przepisy.service.d/`,
  `ekancelaria-most-instytucje.service`, `ekancelaria-most-instytucje.service.d/`, `ekancelaria-alarm.service`,
  `ekancelaria-alarm.timer`, `ekancelaria-alarm-szybki.service`, `ekancelaria-alarm-szybki.timer`,
  `ekancelaria-generator-pdf.service`, `ekancelaria-retencja.{service,timer}`, `ekancelaria-gsc-kontrola.{service,timer}`,
  `ekancelaria-licznik-googlebota.{service,timer}`; staging w wariancie pośrednim: `ekancelaria-engine-staging.service` (+ `.d/90-przed-oknem-2026-10.conf`),
  `ekancelaria-lexarena-engine-staging.service`; oraz `/usr/local/sbin/ekancelaria-alarm.py`, `/usr/local/sbin/ekancelaria-retencja.py`.
  Pliki env wariantu pośredniego (`ekancelaria-engine*.env`, `ekancelaria-lexarena-engine*.env`) zostają do kroku „Po wydaniu”.
  Skasowanie kwarantanny — na polecenie właściciela, po tygodniu bez problemów.
* **Wdrożenie `danaco-config`**: wdrożyć zmiany z kroku „Zmiany w `danaco-config`" (zgodnie z procedurą repozytorium `danaco-server-config`, potem
  `danaco-code-cli zloz` dla miejsc e-kancelarii, `sudo danaco-secrets-index`).
* **Nowy release engine LexAI Pro** (nowy układ katalogów w release; stary release ma jeszcze `silnik/`, `wtyczka/`,
  `agenci/` i nie nadaje się do nowych jednostek):

  ```bash
  skrypty/release-danaco-core-lexai-pro.sh --staging         # testy, nowy release, staging, kontrola
  skrypty/release-danaco-core-lexai-pro.sh --check-analysis  # pełna analiza kontrolna na staging (do 30 min)
  skrypty/release-danaco-core-lexai-pro.sh --production      # po zatwierdzeniu właściciela; kontrola, samoczynny rollback
  ```

  Release z repozytorium ma `engine/server.py`; dotychczasowe release (produkcja: `silnik/serwer.py`, staging w wariancie pośrednim: `engine/serwer.py`)
  nie uruchomią się w nowych jednostkach, dlatego `ekancelaria-analysis-service(-staging)` i `ekancelaria-lexarena(-staging)` włącza
  dopiero ten krok (nowy release), nie krok „Instalacja konfiguracji repozytorium na serwer".
  Klucze zapisywane w `KONTROLA` zmieniły nazwy (`staging=`, `check_analysis=`), więc `--production` wymaga świeżej kontroli
  nowego release — nie da się przełączyć starego release (z kluczami `przedsionek=`, `analiza_kontrolna=`).
  Analogicznie `skrypty/release-danaco-core-lexarena.sh --staging` / `--production` dla engine LexArena (pierwsza instalacja).
* **Proxy i generator PDF** (po scaleniu jednostki wskazują na `repositories/aplikacja/infrastruktura/{analysis-proxy,przepisy-proxy,instytucje-proxy}`):

  ```bash
  sudo systemctl enable --now danaco-e-kancelaria-przepisy-proxy.service danaco-e-kancelaria-instytucje-proxy.service
  sudo systemctl enable --now danaco-e-kancelaria-pdf-generator.service      # port 3500 zwolniony w kroku „Zatrzymanie i wyłączenie starych jednostek" (ekancelaria-generator-pdf)
  sudo systemctl enable --now danaco-e-kancelaria-analysis-proxy.service     # kolejność jak w plan-zmiany-nazw.md, wydanie usługi e-kancelaria, krok 4
  curl -s http://127.0.0.1:3100/engine/stan ; curl -s http://127.0.0.1:3200/stan ; curl -s http://127.0.0.1:3500/stan
  # instytucje-proxy (3400): kontrola jak w jego testach
  ```
* **Wdrożenie Workera**: `skrypty/release-worker.sh --test-run`, potem `--wykonaj` (z zatwierdzonego commita). Od tej chwili Worker
  woła `/engine/*` z nagłówkiem `X-Engine-Secret`. Kontrola przez Caddy: `GET https://e-kancelaria.app/engine/stan` zwraca 200
  z `ok: true`.
* **Wdrożenie witryny**: `skrypty/release-website.sh --test-run <nazwa>`, `skrypty/release-website.sh --wykonaj <nazwa>`
  (nowe klucze `PROXY_URL`, `PROXY_SECRET`, `PRZEPISY_PROXY_URL`, `INSTYTUCJE_PROXY_URL`, `LEX_ENGINE_URL`, `LEX_ENGINE_SECRET`
  w `ekancelaria.env` muszą już być na serwerze — krok „Pliki env"). Kontrola po restarcie obejmuje `/engine/stan`.
* **Uruchomienie monitora**: `sudo systemctl enable --now danaco-e-kancelaria-monitor.timer danaco-e-kancelaria-monitor-fast.timer`
  (jeśli instalator ich nie włączył), `sudo python3 /usr/local/sbin/danaco-e-kancelaria-monitor.py --test-run` -> `uwag=0`.

### Weryfikacja

1. `systemctl is-active ekancelaria-analysis-service ekancelaria-analysis-service-staging ekancelaria-analysis-proxy ekancelaria-przepisy-proxy danaco-e-kancelaria-instytucje-proxy`
   (+ `ekancelaria-lexarena` po pierwszym release LexArena) — wszystkie `active`; `systemctl list-timers 'ekancelaria-monitor*'`.
2. `curl -s 127.0.0.1:8792/stan` -> `release`, `agents`, `configs` (wszystkie `ok: true`), `plugin` niepuste; `curl -s 127.0.0.1:8798/stan` (LexArena) -> `config.ok: true`.
3. `https://e-kancelaria.app/engine/stan` (przez Caddy) -> 200; `https://e-kancelaria.app/silnik/stan` -> 404 (po usunięciu aliasu).
4. Analiza kontrolna `--check-analysis` zaliczona przed `--production` (krok „Nowy release engine LexAI Pro"); jedna realna analiza testowa przez Workera
   (`wrangler tail`: brak 401/404 na wywołaniach do proxy).
5. `skrypty/rollback-points.sh lista` pokazuje nowy punkt utworzony przez `--production`.
6. Dziennik monitora: brak sprawy `konta-cli` ani `config-lexarena`; `journalctl -u danaco-e-kancelaria-monitor -n 20`.
7. `journalctl -u danaco-e-kancelaria-analysis-service -n 50 | grep -iE 'silnik|przedsion|karencj'` — pusto (poza starymi wierszami sprzed restartu).

### Powrót (odwrotna kolejność)

Powrót jest możliwy do końca kroku „Weryfikacja” bez utraty danych (dane przeniesione `mv`, stare pliki env i kopie jednostek zostały).

1. Worker: `skrypty/release-worker.sh --lista`, potem `--rollback <wersja>` do wersji sprzed wydania (czyta `SILNIK_URL`,
   `SILNIK_SEKRET` — dlatego sekret `SILNIK_SEKRET` jest usuwany dopiero w kroku „Po wydaniu”). Witryna: `skrypty/release-website.sh --przelacz
   releases/e-kancelaria/<poprzedni release>` (stary release ma stare klucze env: przywrócić `ekancelaria.env` sprzed zmiany z
   kopii zrobionej w kroku „Pliki env").
2. Zatrzymać nowe jednostki: `sudo systemctl disable --now danaco-e-kancelaria-analysis-proxy.service danaco-e-kancelaria-przepisy-proxy.service
   danaco-e-kancelaria-instytucje-proxy.service danaco-e-kancelaria-analysis-service.service danaco-e-kancelaria-analysis-service-staging.service
   danaco-e-kancelaria-lexarena.service danaco-e-kancelaria-lexarena-staging.service danaco-e-kancelaria-pdf-generator.service
   danaco-e-kancelaria-monitor.timer danaco-e-kancelaria-monitor-fast.timer danaco-e-kancelaria-retention.timer danaco-e-kancelaria-gsc-check.timer
   danaco-e-kancelaria-googlebot-counter.timer`.
3. Dane i konto z powrotem: `usermod -d .../data/silnik ekancelaria-silnik`,
   `mv data/engine data/silnik` (tylko production; staging zostaje na `data/engine`, bo stan wyjściowy stagingu to wariant pośredni),
   `mv data/analysis-proxy data/most`, `mv data/monitor data/alarm`,
   `mv .poprzednie-production .poprzednie-produkcja`, `mv logs/.../proxy logs/.../mosty` i pliki dzienników jak w kroku „Konto systemowe i dane".
4. Kod: kopia `main` z f274f02 (`git -C repositories/aplikacja revert -m 1 <scalenie>` albo wskazane przez właściciela
   przywrócenie f274f02) — jednostki proxy i monitora czytają skrypty z tego drzewa.
5. Konfiguracja z kopii zrobionej w kroku „Kopia starych jednostek i skryptów": `skrypty/instaluj-infrastrukture.sh --wykonaj` uruchomiony ze starego drzewa (`$TMPDIR/stare-f274f02`);
   jednostki, Caddy (`/silnik/*`) i `ekancelaria-alarm.py` wracają; kwarantanna z kroku „Stare pliki jednostek" -> `/etc/systemd/system/`; `daemon-reload`.
6. `danaco-config`: cofnąć commity z kroków „Zmiany w `danaco-config`" i „Wdrożenie `danaco-config`", `danaco-code-cli zloz`, `sudo danaco-secrets-index`.
7. Start (stan z 13.10: produkcja dawna, staging w wariancie pośrednim): `sudo systemctl enable --now ekancelaria-silnik.service ekancelaria-most.service
   ekancelaria-most-przepisy.service ekancelaria-most-instytucje.service ekancelaria-generator-pdf.service
   ekancelaria-alarm.timer ekancelaria-alarm-szybki.timer ekancelaria-retencja.timer ekancelaria-gsc-kontrola.timer
   ekancelaria-licznik-googlebota.timer`; staging w wariancie pośrednim: `sudo systemctl start ekancelaria-engine-staging.service
   ekancelaria-lexarena-engine-staging.service` (były disabled, ale aktywne); `curl 127.0.0.1:8792/stan`.
8. Engine LexAI Pro wraca na release sprzed zmiany starym skryptem: `skrypty/punkty-przywracania.sh przywroc <id punktu z kroku „Punkt przywracania starym skryptem"> --wykonaj`
   (stary release ma układ `silnik/`; nowy skrypt go nie przełączy).

### Po wydaniu (po tygodniu bez problemów, na polecenie właściciela)

* **Warunki wstępne (stan 13.10.2026 po wydaniu):** (1) miejsca Code CLI e-kancelarii złożone ponownie — spełnione 13.10
  (`danaco-code-cli zloz`, zero odwołań do `ekancelaria-engine.env`); (2) nikt nie woła już `/silnik/*`: 13.10 jedynym
  wołającym była diagnostyka (`User-Agent: danaco-diagnostic`, cel „e-kancelaria.app: proxy analiz” w
  `diagnostic-config/ustawienia-danaco-server.json` wydania danaco-diagnostic `de78201` na danaco-nexus). Kopia serwerowa
  (`danaco-server-config/diagnostic/server/ustawienia.json`, `/etc/danaco/secrets/danaco-diagnostic/settings.json`) wskazuje
  `/engine/stan` od 13.10 17:28 UTC i nexus przejął ten cel sąsiada (`data/strony-cele-sasiadow.json`). Diagnostyka
  danaco-server wołała `/silnik/stan` co minutę do 13.10 17:52:02 UTC; po restarcie `danaco-diagnostic.service`
  o 17:54:17 (wydanie `7f59f82`) czyta cel z `/etc/danaco/secrets/danaco-diagnostic/settings.json` i woła
  `/engine/stan`. Wbudowany `app/diagnostic-config/ustawienia-danaco-server.json` wydania nadal ma `/silnik/stan`, ale nie jest
  używany, póki istnieje plik w `/etc`. Przed krokiem „Po wydaniu” sprawdzić:
  `sudo journalctl -u danaco-e-kancelaria-analysis-proxy --since -24h -o cat | grep -c '/silnik/'` → 0.
* Sekret Workera `SILNIK_SEKRET` (`wrangler secret delete SILNIK_SEKRET`), alias `/silnik/*` w Caddy.
* Stare pliki env (`ekancelaria-silnik*.env`, `ekancelaria-most*.env`, `ekancelaria-lexarena*.env` ze starymi nazwami),
  kwarantanna jednostek, katalog `$TMPDIR/stare-f274f02`.

## 4. Co celowo zostaje po staremu (z uzasadnieniem)

| Nazwa | Dlaczego zostaje |
|---|---|
| `danaco-lex-most-ekancelaria.service`, `most-ekancelaria.env`, `venv-most`, `danaco-lex/most/most_lex.py` | usługa i katalogi projektu danaco-lex (most bazy LEX); zmiana wymaga decyzji tamtego projektu |
| `danaco-lex-silnik.service`, `LEX_SILNIK_LIMIT_CZASU`, `LEX_SILNIK_ROWNOLEGLE` | silnik projektu danaco-lex.pl (port 8793); my tylko go wołamy |
| `atrapa_api.py` (`danaco-code-cli-config/skills/scripts/`), `claude-produkcja`, `claude-przedsionek`, `DANACO_PROFILE`, katalog `miejsca/`, pola `miejsce`/`wersja: "produkcja"` w poleceniach | narzędzie wspólne serwera `danaco-code-cli` — jego polecenia, pola i pliki (`miejsce.json`) nie podlegają tej zmianie |
| pliki `WYDANIE` i `KONTROLA` w katalogach release, klucze `produkcja=`, `proba=`, `wydanie=` w `WYDANIE` i `PUNKT` | format zapisu istniejących release i punktów na dysku; czyta je stary i nowy kod (klucze `staging=` i `check_analysis=` w `KONTROLA` są nowe: krok „Nowy release engine LexAI Pro") |
| punkty przywracania sprzed zmiany: katalog `wydania/`, `rodzaj=silnik\|wtyczka`, klucze `silnik_*` w `PUNKT` (40 punktów aplikacji i 6 punktów engine na dysku) | przywraca je wyłącznie stary skrypt (`git show f274f02:skrypty/punkty-przywracania.sh`); nowy `rollback-points.sh lista` pokazuje dla nich puste kolumny, `przywroc` odmawia z odesłaniem do starego skryptu, a kopia `przywroc ID --do KATALOG` działa bez zmian; nowe punkty mają układ `releases/`, `rodzaj=engine\|plugin`, klucze `engine_*` |
| `"karencja"` w dzienniku zużycia kont (`zuzycie-kont.jsonl`) | nowy kod nadal odczytuje wpisy `karencja` obok `cooldown`, żeby trwające limity kont przeżyły restart |
| kolumny D1 `proba_cli`, `proba_id`; `RETENCJA_TRYB` (`proba`, `wykonaj`); `analizy_cli` | schemat bazy i wartości kontraktu (zmiana to migracja, nie zmiana nazwy); „próba” = ponowienie, nie test |
| `karencja` w znaczeniu okresu ochronnego abonamentu (`worker/src/lib/plan-konta.ts`, `routes/abonamenty.ts`, `routes/produkty.ts`, trzy testy Workera) | termin biznesowy płatności, nie nazwa składnika |
| `most_common` (Counter), `most argumentacyjny` i `waliduj_most_argumentacyjny` w pluginie Danaco Core CRS | słowo „most” w sensie prawniczym / biblioteka standardowa, nie przenośnia w nazwie składnika |
| teksty dla klientów: `dla-kancelarii`, `dla-mediow`, `o-nas`, `zgloszenie`, `lexarena`, `Footer`, porady, `aplikacja/README.md`, etykieta „Silnik analiz” i „limit silnika” w panelu administracji | decyzja zlecenia: klient nie widzi nazw technicznych; „silnik analizy” to opis produktu |
| prompty agentów (`agents/lexaipro/prompt-systemowy.md`, `dopisek.md`, `dopisek-pismo.md`) | treść poleceń dla modelu, kopia w `danaco-system-prompt-config`; „silnik analizy prawnej” to opis roli, nie identyfikator |
| `gsc-po-wdrozeniu.py`, `wdrozono`, `dni_od_wdrozenia`, `kontrola-*`, `*-kontrola`, nazwy `PROCEDURA-WDROZENIA.md` | „wdrożenie” i „kontrola” nie są przenośniami z § 14 pkt 9; do osobnej decyzji, jeśli właściciel chce `release`/`check` także tam |
| `alarm` jako nazwa zdarzenia (powiadomienie): `test_alarm_*`, `alarmuj`, `ALARM:` w treści poczty | pojęcie powiadomienia (alert), nie nazwa składnika; składnik nazywa się monitor |
| `miejsce` w sensie wolnego miejsca w puli (`konta.Miejsce`, `kolejka.miejsce`, `BrakMiejsca`) | slot puli kont, nie konfiguracja Code CLI |
| `CLAUDE.md`, `aplikacja/CLAUDE.md`, `aplikacja/AGENTS.md` | pliki instrukcji; „atrap” w regule „bez atrap” to zwykłe słowo, nie nazwa składnika |
| `aplikacja/design/`, `aplikacja/src/data/`, `aplikacja/public/`, `*CHANGELOG*`, `LICENCJA*` | księga marki, treści dla klientów i historia — poza zakresem zmiany |
| prosa w plugin (`README`, `INSTALACJA`, `LICENCJA`, `PACKAGE.json`: „silnik analizy prawnej”, `silnik.tar.gz`) | opis dostarczanego produktu Danaco Core CRS i nazwa artefaktu dystrybucji |
