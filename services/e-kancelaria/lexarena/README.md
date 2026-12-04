<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# services/e-kancelaria/lexarena — Danaco Core LexArena: engine symulatora rozprawy e-kancelaria.app (program wydań `lexarena`)

## Cel
Składnik Danaco Core LexArena: osobny engine symulatora rozprawy (usługa HTTP `ekancelaria-lexarena` uruchamiająca Claude Code CLI
z config `e-kancelaria/lexarena`), wydzielony z Danaco Core LexAI Pro (decyzja właściciela z 12.10.2026, rejestr decyzji § 14.2).
Engine jest bezstanowy: Worker przysyła przy każdym kroku cały opis sprawy, źródła z Danaco LEX i pełny transkrypt sesji, a źródłem
prawdy o sesji zostaje baza D1. Składnik ma własną wersję (`WERSJA`), testy i cykl wydań, niezależny od LexAI Pro i od witryny.

## Kto korzysta
Proxy `ekancelaria-analysis-proxy` (trasy `/engine/lexarena/{zrodla,runda,ocena,skrypt}` i `GET /engine/lexarena/stan`), Worker (`lexarena.ts`
przez `wywolajLexArene`), silnik wydań (`deploy/lexarena/`), monitor `danaco-e-kancelaria-monitor` (`GET /stan`),
właściciel i agenci prowadzący prace nad symulatorem.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `WERSJA` | wersja składnika (`1.0.0`); podnoszona przy każdym wydaniu zmieniającym działanie | admin | tak |
| `agents/` | zestawy kroków `runda`, `ocena`, `skrypt` (prompt systemowy każdego kroku); opis: `agents/README.md` | właściciel | tak |
| `engine/` | serwer HTTP, pamięć sesji, źródła z LEX, walidacja sygnatur, kopie modułów wspólnych, testy; opis: `engine/README.md` | admin | tak |

## Środowiska
| Środowisko | Usługa | Port | Kod | Dane |
|---|---|---|---|---|
| staging | `danaco-e-kancelaria-lexarena-staging` | 8799 (`LEXARENA_ENGINE_PORT`, `LEXARENA_ENGINE_ETAP=staging`) | `environments/staging/lexarena/current` → wydanie | `environments/staging/data/lexarena` |
| produkcja | `danaco-e-kancelaria-lexarena` | 8798 | `environments/production/lexarena/current` → wydanie | `environments/production/data/lexarena` |

Jednostki, przepis wydania i wzór konfiguracji usług leżą w `deploy/lexarena/` (silnik `danaco-managed-deploy --program lexarena`;
do P11.7 `infrastruktura/` i `skrypty/release-danaco-core-lexarena.sh`); ten katalog zawiera wyłącznie kod i prompty engine.

## Cykl pracy
1. Prace nad engine i promptami wyłącznie w tym katalogu. Testy (z katalogu `engine/`, bez zapisu `__pycache__`):
   `python3 -B -m unittest discover -s . -p 'test_*.py'`. Pełny zestaw uruchamiają kontrole wydania.
2. Commit, podniesienie `WERSJA` przy zmianie działania, wydanie przez staging (kontrola `/stan` i próbna runda), po zatwierdzeniu produkcja.
3. Prompty kroków mają identyczną kopię w `danaco-config` (`danaco-system-prompt-config/e-kancelaria/lexarena/`); zmiana promptu = zmiana w obu miejscach.

## Sprzątanie
Nic do sprzątania w repozytorium. Pliki `__pycache__` powstałe po uruchomieniu testów bez `-B` usuwa się (`rm`, kosz).
