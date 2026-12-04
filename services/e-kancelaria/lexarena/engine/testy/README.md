<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# testy — dane próbne testów engine LexArena

## Cel
Dane, na których opierają się testy `engine/test_*.py` i mock polecenia `danaco-code-cli` (`engine/mock_code_cli.py`).

## Kto korzysta
`engine/mock_code_cli.py` (instaluje migawki w magazynie próbnym), `engine/test_server.py`, `engine/test_sandbox.py`,
`engine/test_izolacja_agentow.py`, `engine/test_code_cli_config.py`.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `polecenia-config/` | migawka wiersza polecenia config `e-kancelaria/lexarena`; opis: `polecenia-config/README.md` | admin | tak |

## Sprzątanie
Nic do sprzątania.
