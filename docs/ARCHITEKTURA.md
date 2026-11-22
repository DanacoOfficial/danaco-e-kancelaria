---
name: ekancelaria-analysis-service-cli-architektura
description: >-
  Architektura równoległego engine analizy e-kancelaria.app opartego na Claude Code CLI
  i koncie support@danaco-core.pl. Opisuje topologię, kontrakt wyniku, tryby pracy,
  zachowanie przy limitach konta oraz granice bezpieczeństwa. Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.1.0
date: 01.09.2026
mark: Danaco Core CRS
---
<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->

> **Stan 07.10.2026 — ma pierwszeństwo przed opisem poniżej (historycznym).** Wszystko działa na danaco-kvm-gra2
> (bez WireGuard, danaco-web, danaco-system, nginx): Caddy → aplikacja 3000 i proxy `/engine/*` 3100 → engine
> `ekancelaria-analysis-service` 127.0.0.1:8792 (kod: składnik `services/e-kancelaria/analysis/` tego repozytorium, wydawany przez staging 8797 na produkcję; opis w `services/e-kancelaria/analysis/README.md`). API Anthropic jest nieaktywne:
> Worker ma `ENGINE_TRYB="wylacznie"` (ponowienia CLI, bez przejścia na API), a czat avatara i omówienia idą do
> engine `/asystent`. Konta CLI: profile `/var/lib/ekancelaria-analysis-service/profil-*`. Aktualny układ usług, portów
> i dzienników: `/srv/projects/danaco-e-kancelaria/README.md`.


# Architektura engine równoległego

## 0. Stan wdrożenia — 02.09.2026

Ten dokument powstał, gdy engine był ścieżką równoległą. **Dziś jest ścieżką podstawową produkcji.** Trzy rzeczy zmieniły się względem opisu poniżej i mają pierwszeństwo przed nim:

1. **Tryb `pierwszy` jest włączony** (`ENGINE_TRYB="pierwszy"` w `wrangler.toml`). Etapy z § 7 są zamknięte — etap `cien` pominięto, bo pomiar na sprawach kontrolnych rozstrzygnął porównanie.
2. **Model: `claude-opus-5`, wysiłek `medium`, dla wszystkich pakietów** (decyzja Operatora). `claude-sonnet-5` został wyłącznie jako model zapasowy przy niedostępności opusa. Zmienna `ENGINE_WYSILEK` pozwala zmienić wysiłek bez ruszania kodu.
3. **Worker NIE czeka na wynik.** Cloudflare zrywa subżądanie Workera po około 100 s, a analiza trwa 96–112 s dla pakietu `basic` i do dziesięciu minut dla pisma procesowego. Przepływ jest więc odwrócony:

```
Worker  → POST {proxy}/engine/zlec        → proxy odpowiada 202 i liczy w tle
proxy    → engine CLI (10.66.0.1:8792)    → analiza
proxy    → POST {Worker}/wynik-cli/<sprawa> z nagłówkiem X-Worker-Secret
Worker  → zapis wyniku do D1 albo, przy błędzie engine, ścieżka API
```

Zabezpieczenie na wypadek zgubionego oddzwonienia: wyzwalacz `*/15 * * * *` w Workerze podejmuje sprawę wiszącą w stanie `analyzing` dłużej niż 35 minut (w trybie `wylacznie` ponownym biegiem CLI, po trzech nieudanych biegach błędem sprawy). Przed uznaniem braku oddzwonienia za nieudany bieg Worker pyta proxy `POST /engine/sprawa` (podpis HMAC jak przy zleceniu): proxy trzyma wpis każdego zlecenia od odpowiedzi 202 do oddzwonienia, więc sprawa czekająca w kolejce engine albo licząca się długo nie dostaje drugiego zlecenia. Potwierdzenie przesuwa `cases.updated_at`; proxy nieznający trasy (starsza wersja) albo niedostępny daje dotychczasowe zachowanie. Czas biegu razem z kolejką zapisuje kolumna `analizy_cli.czas_calkowity_ms` (czas proxy), a `czas_ms` to sam bieg engine.

Trwały błąd sprawy (status `error`, funkcja `zakonczNiepowodzeniem` w `apps/e-kancelaria/worker/src/routes/analyze.ts`) wysyła klientowi wiadomość `analiza-nieudana` (ponowna analiza bez opłat albo pełny zwrot, reklamacja według § 12 Regulaminu) i alert operatora na `OPERATOR_EMAIL`. Stan wiadomości trzyma pole `powiadomienie` w `cases.result` (`oczekuje` → `w_toku` → `wyslane` | `nieudane` | `brak_adresu`); próbę zajmuje warunkowy UPDATE, więc zbieg monitor, oddzwonienia i crona nie daje drugiej wiadomości. Nieudaną wysyłkę ponawia wyzwalacz `*/15` (najwyżej 5 prób, próba przerwana wraca po 30 minutach); po ostatniej operator dostaje alert „Klient nie został powiadomiony o nieudanej analizie”. Wysyłki są w `poczta_dziennik`, zdarzenia w dzienniku pod `wynik.niepowodzenie` i `powiadomienie.niepowodzenie`.

Uwaga praktyczna: proxy wysyła oddzwonienie z własnym nagłówkiem `User-Agent`, bo Cloudflare blokuje domyślną sygnaturę `Python-urllib` błędem 1010.

## 1. Po co drugi engine

Analiza prawna na e-kancelaria.app działa dziś jedną ścieżką: Cloudflare Worker wywołuje API Anthropic kluczem `ANTHROPIC_API_KEY`. Ta ścieżka zostaje bez zmian. Obok niej staje druga: Claude Code CLI uruchamiany na `danaco-system` na koncie abonamentowym **support@danaco-core.pl**. Dwa engine dają porównanie jakości na tych samych sprawach, niezależność od jednego dostawcy rozliczenia oraz drogę do wpięcia bazy prawa LEX.

Rozdział kosztów jest istotą tego rozwiązania: ścieżka API płaci za tokeny, ścieżka CLI korzysta z abonamentu i ma **limity sesyjne**. Dlatego CLI nigdy nie jest jedyną drogą — odpadnięcie engine CLI zawsze kończy się przejściem na API.

## 2. Topologia

```
klient (przeglądarka)
  -> e-kancelaria.app = danaco-web 137.74.41.149, nginx
       -> Next.js 127.0.0.1:3000                     [witryna, bez zmian]
       -> /engine/ -> proxy 127.0.0.1:3100            [nowe]
  -> api.e-kancelaria.app = Cloudflare Worker
       ścieżka API: api.anthropic.com                [bez zmian]
       ścieżka CLI: POST https://e-kancelaria.app/engine/analiza, podpis HMAC

proxy 127.0.0.1:3100
  -> tunel WireGuard -> engine 10.66.0.1:8792 na danaco-system
       claude -p, model Opus 5, profil ~/.claude = support@danaco-core.pl
       -> etap 3: baza prawa LEX na danaco-data 10.66.0.2, dedykowany MCP
```

Engine nasłuchuje **wyłącznie na adresie tunelu** `10.66.0.1:8792`, a `ufw` wpuszcza tylko `10.66.0.3`. Token konta oraz prompt systemowy nie opuszczają `danaco-system`. Publiczna jest jedynie ścieżka `/engine/` na witrynie, chroniona podpisem HMAC.

## 3. Kontrakt

Żądanie do `POST /engine/analiza`:

```json
{
  "sprawa_id": "uuid sprawy",
  "kategoria": "windykacja",
  "podtyp": "wezwanie-do-zaplaty",
  "plan": "basic",
  "dodatki": [],
  "odpowiedzi": { "opis": "...", "kwota": "...", "termin": "..." },
  "kontekst_prawny": "opcjonalny materiał źródłowy do cytowania"
}
```

Odpowiedź przy wyniku poprawnym:

```json
{
  "ok": true,
  "wynik": { "findings": [], "action": {}, "layers": [], "rulings": [], "pismo": null, "_meta": {} },
  "czas_ms": 42000,
  "model": "claude-opus-5",
  "sprawa_id": "uuid sprawy"
}
```

Pole `wynik` ma **dokładnie tę strukturę, którą zapisuje ścieżka API** do kolumny `cases.result`, więc strona `/wynik/<id>` renderuje oba źródła bez zmian. Kontrakt jest wymuszony przełącznikiem `--json-schema`, a nie samą treścią promptu.

Odpowiedź niepowodzenia: `{"ok": false, "kod": "<kod>"}` z kodami `limit_konta` (HTTP 429), `brak_autoryzacji`, `przekroczony_czas`, `blad_cli`, `brak_json`, `zla_koperta`, `blad_engine`, `proxy_nieosiagalny`.

## 4. Tryby pracy

| Tryb | Co dostaje klient | Zastosowanie |
|---|---|---|
| `wylaczony` | wynik API | stan wyjściowy, także po wycofaniu |
| `cien` | wynik API | engine CLI liczy tę samą sprawę w tle, wynik ląduje w tabeli `analizy_cli` do porównania |
| `pierwszy` | wynik CLI, a przy odpadnięciu wynik API | po zamknięciu porównania |

Tryb ustawia zmienna `ENGINE_TRYB` w Workerze. Przełączenie nie wymaga zmian w witrynie ani restartu engine.

## 5. Zachowanie przy limicie konta

Konto abonamentowe zwraca komunikat o wyczerpaniu sesji. Engine rozpoznaje go po treści i oddaje `{"ok": false, "kod": "limit_konta"}` z kodem 429. W trybie `cien` zapisywany jest sam kod odmowy. W trybie `pierwszy` Worker natychmiast przechodzi na ścieżkę API — klient nie widzi różnicy i nie czeka dłużej.

Stan konta sprawdza `GET /stan` engine (licznik `limit_konta`).

## 6. Granice bezpieczeństwa

- **Narzędzia engine (stan od 03.09.2026):** `--tools ""` w CLI 2.1.207 NIE blokuje narzędzi wbudowanych — sprawdzone. Engine dostaje jawną białą listę `--allowed-tools` (Bash, Read, Write, Edit, Glob, Grep, TodoWrite, NotebookEdit, Skill, Task oraz sześć `lex_*` z jednego serwera MCP przy `--strict-mcp-config`) i `--disallowed-tools WebSearch WebFetch` — decyzja Operatora z 03.09, żeby model miał niemal pełne narzędzia środowiska. Granica jest po stronie systemu: konto usługowe `ekancelaria-analysis-service`, `ProtectHome`, `ProtectSystem=strict`, brak `.ssh`, zapis tylko do własnego katalogu. Audyt 04.09 wskazuje powłokę przy dokumentach od anonimów jako otwarte ryzyko (wstrzyknięcie przez PDF) — do decyzji Operatora.
- Katalog pracy jest pusty i opisany własnym `CLAUDE.md`; nie ma tam repozytorium ani akt.
- Prompt systemowy traktuje treść zgłoszenia jako dane, nie jako polecenie; przypadek testowy `test-wstrzykniecie` sprawdza tę granicę przy każdym biegu testów.
- Sesje nie są utrwalane (`--no-session-persistence`) — treść spraw nie zostaje na dysku poza katalogiem wyników, który podlega tej samej retencji co reszta danych sprawy.
- Proxy i engine mają **osobne sekrety**: przechwycenie sekretu proxy nie daje dostępu do engine w tunelu.

## 7. Etapy (zamknięte — zob. § 0)

1. **Etap 1 — engine i proxy.** Instalacja, weryfikacja, testy kontraktu. Witryna i ścieżka API nietknięte.
2. **Etap 2 — tryb `cien`.** Worker liczy równolegle, wyniki trafiają do `analizy_cli`. Porównanie na próbie spraw.
3. **Etap 3 — baza prawa LEX.** Dedykowany MCP (proxy Pana Paragrafa, sama baza prawa, bez akt) wpięty przez `ENGINE_MCP`. Cytaty orzeczeń przestają zależeć od indeksu Vectorize.
4. **Etap 4 — tryb `pierwszy`.** Engine CLI staje się źródłem wyniku, ścieżka API pozostaje zabezpieczeniem.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE), Dariusz Naharnowicz*

## 8. Zmiany z 04.09.2026 (protokół: `dokumentacja/prace-20260904.md`)

- **Oddzwonienie proxy naprawione.** `analysis_proxy.py` od 03.09 11:40 miał w funkcji oddzwaniającej niezdefiniowaną nazwę (`NameError` łapany przez `except`), więc żaden wynik z engine nie docierał do Workera, a sprawy dopychał monitor tańszą ścieżką API. Limit oddzwonienia to teraz `ODDZWON_LIMIT_S` (`PROXY_ODDZWON_LIMIT`, domyślnie 30 s). Potwierdzone sprawą kontrolną: `oddzwonienie dostarczone kod=200`, wiersz w `analizy_cli` z `ok=1`.
- **Wgrywanie plików wymaga tokenu sprawy.** Witryna wysyła `accessToken` w `POST /files`; Worker sprawdza go, gdy `PLIKI_WYMAGAJA_TOKENU="1"` (`[vars]` w `wrangler.toml`). Zmiana kontraktu szła w dwóch krokach: najpierw witryna, potem przełącznik.
- **Dziennik poczty.** Każda wysyłka przez `wyslijPoczte()` trafia do tabeli `poczta_dziennik` (rodzaj, adres, ok, błąd; retencja 90 dni w cronie); zaplecze `/administracja` pokazuje wysłane i nieudane. Po zakończeniu analizy (obie ścieżki) klient dostaje wiadomość z odsyłaczem do wyniku (`powiadomOWyniku`).
- **Demo wycofane** — Worker odrzuca `plan=demo` (400). Ceny pakietów: 149/299/399/449/549/1000, liczone po stronie serwera.
- **Zaplecze** liczy analizy zakończone bez orzecznictwa (`engine.bezOrzecznictwa`) — sygnał, że baza LEX padła w trakcie biegu (04.09: OOM na danaco-data zabił proxy LEX w połowie analizy).
- **danaco-data:** `OOMScoreAdjust=-800` dla `danaco-lex-api` i `danaco-lex-mcp-ekancelaria` (drop-iny), monitor `alarm_ekancelaria.sh` restartuje `danaco-lex-api` przy ≥900 deskryptorach (wyciek połączeń SQLite w `api_lex.py` nadal nienaprawiony u źródła).
- **Monitor Workera** (`*/15 * * * *`) dopycha ścieżką API sprawy wiszące w `analyzing` dłużej niż **35 min** — próg celowo powyżej limitu engine (1800 s), bo niższy próg uruchamiał drugą, słabszą analizę równolegle z jeszcze liczącym się biegiem CLI.
