# lexarena-runda — zestaw agenta rundy LexArena

## Cel
Prompt systemowy i ustawienia CLI rundy symulatora rozprawy LexArena (pytania sędziego i zarzuty
pełnomocnika przeciwnika). Bieg: `/asystent` silnika 8792, tryb `lexarena-runda`, bez narzędzi.

## Kto korzysta
`silnik/serwer.py`, `uruchom_lexarena()`; właściciel przy redakcji promptu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-systemowy.md` | prompt systemowy (dawniej `silnik/prompt-lexarena-runda.md`, treść bez zmian) | właściciel | tak |
| `ustawienia.json` | ustawienia Claude Code biegu (`--settings`) | admin | tak |

## Sprzątanie
Nic do sprzątania.
