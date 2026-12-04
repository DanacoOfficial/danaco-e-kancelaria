<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# services/e-kancelaria/analysis — Danaco Core LexAI Pro: engine analiz i plugin e-kancelaria.app (program wydań `analysis`)

## Cel
Składnik Danaco Core LexAI Pro: engine analiz (`engine/`, usługa HTTP uruchamiająca Claude Code CLI) i plugin
Danaco Core CRS 0.6.6 (`plugin/`). Ma własną wersję, testy i cykl wydań, niezależny od wydań witryny:
zmiana engine albo plugin przechodzi przez staging i dopiero po zatwierdzeniu właściciela trafia na produkcję.
Od wersji 1.2.0 engine obsługuje wyłącznie analizy (agent `lexaipro`) oraz czat i wyszukiwarkę awatara Pan Paragraf
(agent `pan-paragraf`); symulator rozprawy LexArena działa w osobnym składniku `danaco-core-lexarena`.

## Kto korzysta
Aplikacja (czat `/asystent`), proxy `ekancelaria-analysis-proxy` (analizy `/analiza` zlecane przez Worker), właściciel i agenci
prowadzący prace nad engine i plugin.

## Wykaz
| Plik/katalog | Rola |
|---|---|
| `WERSJA` | wersja składnika (obecnie `1.2.0`); podnoszona przy każdym wydaniu zmieniającym działanie |
| `engine/` | serwer `server.py` (`/analiza`, `/asystent`, `/poczta`, `/stan`), testy, context check agentów; opis: `engine/README.md` |
| `agents/` | zestawy agentów AI: `lexaipro/` (analiza: prompt systemowy i dopiski) i `pan-paragraf/` (czat i wyszukiwarka: `prompt-czat.md`, `prompt-wyszukiwanie.md`) — każdy agent ładuje wyłącznie swój; opis: `agents/README.md` |
| `engine/staging.py` | etap instancji (`ENGINE_ETAP`) i chwilowe podłączenie staging do aplikacji |
| `plugin/danaco-core-crs-066/` | plugin Danaco Core CRS 0.6.6 (skill `danaco-core-crs-066:danaco-core-crs`); bez szablonów DOCX pism — plik pisma (PDF) tworzy wyłącznie generator PDF (`services/e-kancelaria/pdf-generator`), wywoływany przez witrynę i Workera |
| `konfiguracja/praca-CLAUDE.md` | zasady katalogu pracy biegu; `deploy/analysis/steps/activate` instaluje je w katalogu pracy środowiska |
| `konfiguracja/staging.env` | nakładka konfiguracji staging (port 8797, osobne dane biegów) |
| `konfiguracja/check-analysis.json` | zlecenie analizy próbnej staging (sprawa fikcyjna, nakaz zapłaty) |

## Środowiska
| Środowisko | Usługa | Port | Kod | Dane biegów |
|---|---|---|---|---|
| staging | `danaco-e-kancelaria-analysis-service-staging` | 8797 | `environments/staging/analysis/current` → wydanie | `environments/staging/data/engine` |
| produkcja | `danaco-e-kancelaria-analysis-service` | 8792 | `environments/production/analysis/current` → wydanie | `environments/production/data/engine` |

Wydania (tylko do odczytu, silnik `danaco-managed-deploy --program analysis`, przepis `deploy/analysis/`):
`/srv/projects/danaco-e-kancelaria/releases/analysis/<RRRR-MM-DD>-<commit>/services/e-kancelaria/analysis/`
z plikiem `WYDANIE` (wersja, commit, data); rejestr wydań i cofnięcia: `releases/analysis/rollback/releases.tsv`.
Wyniki analiz kontrolnych: `build/analysis-kontrole/<wydanie>`. Wydania sprzed P11.7 (`releases/danaco-core-lexai-pro/`) i katalog
cofnięcia z wariantem plugin 2.0.0 (`build/rollback-points-analysis/`, `tools/e-kancelaria/skrypty/rollback-points.sh --engine lista`) zostają do wglądu.
Obie instancje korzystają z tych samych kont Claude Code, MCP bazy prawa i sekretu (`/etc/danaco/secrets/e-kancelaria-app/ekancelaria-analysis-service.env`);
staging ma osobny port, katalogi wyników, przebiegów i spraw CRS oraz własne liczniki zużycia kont.
`/stan` każdej instancji podaje `etap`, `release` (wersja, commit) i katalog plugin.

## Cykl pracy
1. Prace nad engine i plugin wyłącznie w tym katalogu; testy: `cd engine && python3 -m unittest discover -s . -p 'test_*.py' && python3 -m unittest discover -s testy`.
2. Commit (i podniesienie `WERSJA`, jeśli zmienia się działanie), potem
   `sudo danaco-managed-deploy --project /srv/projects/danaco-e-kancelaria --program analysis --stage staging` —
   wydanie z `main`, testy, staging na nowym wydaniu, kontrola (`/stan` zgodny z commitem, odpowiedź czatu przez Claude Code CLI).
3. Sprawdzenie na staging (`tools/e-kancelaria/skrypty/analysis-staging.sh`):
   - `--check-analysis` — pełny bieg plugin na sprawie próbnej (do 30 min), wynik w `build/analysis-kontrole/<wydanie>`;
   - `--podlacz [MINUTY]` — chwilowe podłączenie staging do działającej aplikacji (domyślnie 30 min, najwyżej 240):
     zlecenia `/analiza` i `/asystent` produkcji liczy staging, odpowiedź ma pole `staging`; po czasie albo
     po `--odlacz` aplikację znów obsługuje produkcja, bez restartu. W tym czasie przez staging idą także zlecenia klientów.
4. Po zatwierdzeniu przez właściciela: `… --program analysis --stage production --release <wydanie>` — produkcja przechodzi
   na wydanie z staging (tylko z zaliczoną albo świadomie pominiętą analizą kontrolną; restart tylko przy braku analiz w toku),
   kontrola produkcji, przy niepowodzeniu silnik wraca do poprzedniego wydania. Ręczne wycofanie: `--stage production --rollback`.
5. Stan obu środowisk: `analysis-staging.sh` bez argumentów; zgodność z rejestrem: `--check`.
6. Awaria produkcji (np. 07.10.2026 22:29–22:53 UTC: zmiana ścieżki `/usr/local/bin/claude` zasłonięta w sandbox):
   poprawkę wydaje się jako osobną wersję łatkową (np. 1.0.1) wyłącznie z naprawą, przez staging (`DANACO_WYMUS=1` pomija
   kontrolę bezczynności) i produkcję (`analysis-staging.sh --pomin-kontrole POWÓD`); właściciel dostaje raport po fakcie.
   Większe zmiany czekają na zatwierdzenie. Monitor `danaco-e-kancelaria-monitor` sprawdza co godzinę pełny bieg czatu
   (`kontrola_biegu_engine`), nie tylko `/stan`.
