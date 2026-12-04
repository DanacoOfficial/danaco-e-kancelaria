<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# polecenia-config — migawka polecenia config Code CLI LexAreny

## Cel
Wiersz polecenia config `e-kancelaria/lexarena` złożonego przez prawdziwe `danaco-code-cli render` na danaco-kvm-gra2, z podstawionymi
znacznikami `{PROGRAM}` (program Claude Code) i `{KATALOG}` (katalog konfiguracji config). Mock `engine/mock_code_cli.py` zwraca go
w odpowiedzi na `danaco-code-cli command e-kancelaria/lexarena`, więc testy działają na realnym kształcie konfiguracji (model, narzędzia, zmienne, `RuntimeMaxSec`).

## Kto korzysta
`engine/mock_code_cli.py` i testy, które ją instalują.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `lexarena.json` | migawka polecenia config `e-kancelaria/lexarena` (kopia z LexAI Pro 43f310d; sekcja `jednostka` odzwierciedla stan config w chwili migawki) | admin | tak |

Odświeżanie po zmianie config w `danaco-config`: `danaco-code-cli command e-kancelaria/lexarena`, podmiana ścieżki programu na `{PROGRAM}`
i katalogu konfiguracji na `{KATALOG}`. Testy zakładają `limity.czas_s` = 54 s (`RuntimeMaxSec=84` minus zapas 30 s) i model `claude-opus-5-5`.

## Sprzątanie
Nic do sprzątania.
