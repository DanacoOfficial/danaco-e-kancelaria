<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# lexaipro — zestaw agenta Danaco LexAI Pro (płatna analiza sprawy)

## Cel
Prompt systemowy, dopiski systemowe i ustawienia CLI agenta płatnej analizy sprawy (bieg główny, drugi
przebieg, uzupełnienie, części biegu priorytetowego). Bieg: `/analiza` engine 8792, config Code CLI `e-kancelaria/lexaipro` (dawniej `analiza`), z plugin Danaco
Core CRS (`plugin/`) i serwerem MCP bazy prawa. Plugin jest osobnym składnikiem tego agenta i nie
trafia do żadnego innego.

## Kto korzysta
`engine/server.py`, `_bieg_cli()` i `wczytaj_prompt()`; właściciel przy redakcji promptu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-systemowy.md` | prompt systemowy (dawniej `engine/prompt-lexai-pro.md`, treść bez zmian; identyczny z `CLAUDE.md` repozytorium) | właściciel | tak |
| `dopisek.md` | dopisek systemowy pakietów bez pisma (dawniej `engine/prompt-systemowy.md`, treść bez zmian) | właściciel | tak |
| `dopisek-pismo.md` | dopisek systemowy pakietów z pismem (dawniej `engine/prompt-systemowy-pismo.md`, treść bez zmian) | właściciel | tak |

## Sprzątanie
Nic do sprzątania.
