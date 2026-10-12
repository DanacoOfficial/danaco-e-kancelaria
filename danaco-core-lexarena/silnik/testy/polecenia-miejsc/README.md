# polecenia-miejsc — migawka polecenia miejsca Code CLI LexAreny

## Cel
Wiersz polecenia miejsca `e-kancelaria/lexarena` złożonego przez prawdziwe `danaco-code-cli zloz` na danaco-server, z podstawionymi
znacznikami `{PROGRAM}` (program Claude Code) i `{KATALOG}` (katalog konfiguracji miejsca). Atrapa `silnik/atrapa_code_cli.py` zwraca go
w odpowiedzi na `danaco-code-cli polecenie e-kancelaria/lexarena`, więc testy działają na realnym kształcie konfiguracji (model, narzędzia, zmienne, `RuntimeMaxSec`).

## Kto korzysta
`silnik/atrapa_code_cli.py` i testy, które ją instalują.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `lexarena.json` | migawka polecenia miejsca `e-kancelaria/lexarena` (kopia z LexAI Pro 43f310d; sekcja `jednostka` odzwierciedla stan miejsca w chwili migawki) | admin | tak |

Odświeżanie po zmianie miejsca w `danaco-config`: `danaco-code-cli polecenie e-kancelaria/lexarena`, podmiana ścieżki programu na `{PROGRAM}`
i katalogu konfiguracji na `{KATALOG}`. Testy zakładają `limity.czas_s` = 54 s (`RuntimeMaxSec=84` minus zapas 30 s) i model `claude-opus-5-5`.

## Sprzątanie
Nic do sprzątania.
