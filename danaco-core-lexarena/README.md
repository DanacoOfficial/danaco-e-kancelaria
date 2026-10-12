# danaco-core-lexarena — silnik symulatora rozprawy LexArena e-kancelaria.app

## Cel
Składnik Danaco Core LexArena: osobny silnik symulatora rozprawy (usługa HTTP `ekancelaria-lexarena` uruchamiająca Claude Code CLI
z miejsca `e-kancelaria/lexarena`), wydzielony z Danaco Core LexAI Pro (decyzja właściciela z 12.10.2026, rejestr decyzji § 14.2).
Silnik jest bezstanowy: Worker przysyła przy każdym kroku cały opis sprawy, źródła z Danaco LEX i pełny transkrypt sesji, a źródłem
prawdy o sesji zostaje baza D1. Składnik ma własną wersję (`WERSJA`), testy i cykl wydań, niezależny od LexAI Pro i od witryny.

## Kto korzysta
Most `ekancelaria-most` (trasy `/silnik/lexarena/{zrodla,runda,ocena,skrypt}` i `GET /silnik/lexarena/stan`), Worker (`lexarena.ts`
przez `wywolajLexArene`), skrypt wydań `skrypty/wydanie-danaco-core-lexarena.sh`, strażnik `ekancelaria-alarm` (`GET /stan`),
właściciel i agenci prowadzący prace nad symulatorem.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `WERSJA` | wersja składnika (`1.0.0`); podnoszona przy każdym wydaniu zmieniającym działanie | admin | tak |
| `agenci/` | zestawy kroków `runda`, `ocena`, `skrypt` (prompt systemowy każdego kroku); opis: `agenci/README.md` | właściciel | tak |
| `silnik/` | serwer HTTP, pamięć sesji, źródła z LEX, walidacja sygnatur, kopie modułów wspólnych, testy; opis: `silnik/README.md` | admin | tak |

## Środowiska
| Środowisko | Usługa | Port | Kod | Dane |
|---|---|---|---|---|
| przedsionek | `ekancelaria-lexarena-przedsionek` | 8799 (`LEXARENA_PORT`, `LEXARENA_ETAP=przedsionek`) | `environments/staging/danaco-core-lexarena` → wydanie | `environments/staging/data/lexarena` |
| produkcja | `ekancelaria-lexarena` | 8798 | `environments/production/danaco-core-lexarena` → wydanie | `environments/production/data/lexarena` |

Jednostki, skrypt wydań i konfiguracja usług należą do paczki P1b (`infrastruktura/systemd`, `infrastruktura/lexarena`,
`skrypty/wydanie-danaco-core-lexarena.sh`); ten katalog zawiera wyłącznie kod i prompty silnika.

## Cykl pracy
1. Prace nad silnikiem i promptami wyłącznie w tym katalogu. Testy (z katalogu `silnik/`, bez zapisu `__pycache__`):
   `python3 -B -m unittest discover -s . -p 'test_*.py'`. Pełny zestaw uruchamiają bramki wydania.
2. Commit, podniesienie `WERSJA` przy zmianie działania, wydanie przez przedsionek (kontrola `/stan` i próbna runda), po zatwierdzeniu produkcja.
3. Prompty kroków mają identyczną kopię w `danaco-config` (`danaco-system-prompt-config/e-kancelaria/lexarena/`); zmiana promptu = zmiana w obu miejscach.

## Sprzątanie
Nic do sprzątania w repozytorium. Pliki `__pycache__` powstałe po uruchomieniu testów bez `-B` usuwa się (`rm`, kosz).
