# danaco-core-lexai-pro — silnik analiz i wtyczka e-kancelaria.app

## Cel
Składnik Danaco Core LexAI Pro: silnik analiz (`silnik/`, usługa HTTP uruchamiająca Claude Code CLI) i wtyczka
Danaco Core CRS 0.6.6 (`wtyczka/`). Ma własną wersję, testy i cykl wydań, niezależny od wydań witryny:
zmiana silnika albo wtyczki przechodzi przez przedsionek i dopiero po zatwierdzeniu właściciela trafia na produkcję.
Od wersji 1.2.0 silnik obsługuje wyłącznie analizy (agent `lexaipro`) oraz czat i wyszukiwarkę awatara Pan Paragraf
(agent `pan-paragraf`); symulator rozprawy LexArena działa w osobnym składniku `danaco-core-lexarena`.

## Kto korzysta
Aplikacja (czat `/asystent`), most `ekancelaria-most` (analizy `/analiza` zlecane przez Worker), właściciel i agenci
prowadzący prace nad silnikiem i wtyczką.

## Wykaz
| Plik/katalog | Rola |
|---|---|
| `WERSJA` | wersja składnika (obecnie `1.2.0`); podnoszona przy każdym wydaniu zmieniającym działanie |
| `silnik/` | serwer `serwer.py` (`/analiza`, `/asystent`, `/poczta`, `/stan`), testy, próba kontekstu agentów; opis: `silnik/README.md` |
| `agenci/` | zestawy agentów AI: `lexaipro/` (analiza: prompt systemowy i dopiski) i `pan-paragraf/` (czat i wyszukiwarka: `prompt-czat.md`, `prompt-wyszukiwanie.md`) — każdy agent ładuje wyłącznie swój; opis: `agenci/README.md` |
| `silnik/przedsionek.py` | etap instancji (`SILNIK_ETAP`) i chwilowe podłączenie przedsionka do aplikacji |
| `wtyczka/danaco-core-crs-066/` | wtyczka Danaco Core CRS 0.6.6 (skill `danaco-core-crs-066:danaco-core-crs`); bez szablonów DOCX pism — plik pisma (PDF) tworzy wyłącznie generator PDF (`infrastruktura/generator-pdf`), wywoływany przez witrynę i Workera |
| `konfiguracja/praca-CLAUDE.md` | zasady katalogu pracy biegu; skrypt wydań instaluje je w katalogu pracy środowiska |
| `konfiguracja/przedsionek.env` | nakładka konfiguracji przedsionka (port 8797, osobne dane biegów) |
| `konfiguracja/analiza-kontrolna.json` | zlecenie analizy próbnej przedsionka (sprawa fikcyjna, nakaz zapłaty) |

## Środowiska
| Środowisko | Usługa | Port | Kod | Dane biegów |
|---|---|---|---|---|
| przedsionek | `ekancelaria-silnik-przedsionek` | 8797 | `environments/staging/danaco-core-lexai-pro` → wydanie | `/var/lib/ekancelaria-silnik/przedsionek/` |
| produkcja | `ekancelaria-silnik` | 8792 | `environments/production/danaco-core-lexai-pro` → wydanie | `/var/lib/ekancelaria-silnik/` |

Wydania (tylko do odczytu): `/danaco-server/danaco-projects/e-kancelaria-app/releases/danaco-core-lexai-pro/<RRRR-MM-DD>-v<WERSJA>-<commit>/`
z plikami `WYDANIE` (wersja, commit, data) i `KONTROLA` (wyniki kontroli przedsionka i data wejścia na produkcję).
Katalog cofnięcia: `/danaco-server/danaco-projects/e-kancelaria-app/releases/danaco-core-lexai-pro/rollback/` — `--produkcja` odkłada tam
zastępowane wydanie produkcji, `--wycofaj` wydanie wycofane (kopia bazowa i przyrosty na twardych dowiązaniach, co najmniej
90 punktów; `skrypty/punkty-przywracania.sh --silnik lista`). Tam też jest usunięty z repozytorium wariant wtyczki 2.0.0.
Obie instancje korzystają z tych samych kont Claude Code, MCP bazy prawa i sekretu (`/etc/danaco/secrets/e-kancelaria-app/ekancelaria-silnik.env`);
przedsionek ma osobny port, katalogi wyników, przebiegów i spraw CRS oraz własne liczniki zużycia kont.
`/stan` każdej instancji podaje `etap`, `wydanie` (wersja, commit) i katalog wtyczki.

## Cykl pracy
1. Prace nad silnikiem i wtyczką wyłącznie w tym katalogu; testy: `cd silnik && python3 -m unittest discover -s . -p 'test_*.py' && python3 -m unittest discover -s testy`.
2. Commit (i podniesienie `WERSJA`, jeśli zmienia się działanie), potem:
   `skrypty/wydanie-danaco-core-lexai-pro.sh --przedsionek` — wydanie z HEAD, testy, przedsionek na nowym wydaniu,
   kontrola (`/stan` zgodny z commitem, odpowiedź czatu przez Claude Code CLI).
3. Sprawdzenie na przedsionku:
   - `--analiza-kontrolna` — pełny bieg wtyczki na sprawie próbnej (do 30 min);
   - `--podlacz [MINUTY]` — chwilowe podłączenie przedsionka do działającej aplikacji (domyślnie 30 min, najwyżej 240):
     zlecenia `/analiza` i `/asystent` produkcji liczy przedsionek, odpowiedź ma pole `przedsionek`; po czasie albo
     po `--odlacz` aplikację znów obsługuje produkcja, bez restartu. W tym czasie przez przedsionek idą także zlecenia klientów.
4. Po zatwierdzeniu przez właściciela: `--produkcja` — produkcja przechodzi na wydanie z przedsionka (restart tylko przy
   braku analiz w toku), kontrola produkcji, przy niepowodzeniu samoczynne wycofanie. Ręczne wycofanie: `--wycofaj`.
5. Stan obu środowisk: skrypt bez argumentów; wydania: `--lista`.
6. Awaria produkcji (np. 07.10.2026 22:29–22:53 UTC: zmiana ścieżki `/usr/local/bin/claude` zasłonięta w piaskownicy):
   poprawkę wydaje się jako osobną wersję łatkową (np. 1.0.1) wyłącznie z naprawą, przez przedsionek (`WYMUS=1` przerywa
   trwający tam bieg próbny) i `--produkcja`; właściciel dostaje raport po fakcie. Większe zmiany czekają na zatwierdzenie.
   Strażnik `ekancelaria-alarm` sprawdza co godzinę pełny bieg czatu (`kontrola_biegu_silnika`), nie tylko `/stan`.
