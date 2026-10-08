# analiza — zestaw agenta Danaco LexAI Pro (płatna analiza sprawy)

## Cel
Prompt systemowy, dopiski systemowe i ustawienia CLI agenta płatnej analizy sprawy (bieg główny, drugi
przebieg, uzupełnienie, części biegu priorytetowego). Bieg: `/analiza` silnika 8792, z wtyczką Danaco
Core CRS (`wtyczka/`) i serwerem MCP bazy prawa. Wtyczka jest osobnym składnikiem tego agenta i nie
trafia do żadnego innego.

## Kto korzysta
`silnik/serwer.py`, `_bieg_cli()` i `wczytaj_prompt()`; właściciel przy redakcji promptu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-systemowy.md` | prompt systemowy (dawniej `silnik/prompt-lexai-pro.md`, treść bez zmian; identyczny z `CLAUDE.md` repozytorium) | właściciel | tak |
| `dopisek.md` | dopisek systemowy pakietów bez pisma (dawniej `silnik/prompt-systemowy.md`, treść bez zmian) | właściciel | tak |
| `dopisek-pismo.md` | dopisek systemowy pakietów z pismem (dawniej `silnik/prompt-systemowy-pismo.md`, treść bez zmian) | właściciel | tak |
| `ustawienia.json` | ustawienia Claude Code biegu (`--settings`) | admin | tak |

## Sprzątanie
Nic do sprzątania.
