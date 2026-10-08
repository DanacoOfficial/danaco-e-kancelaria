# lexarena-ocena — zestaw agenta oceny LexArena

## Cel
Prompt systemowy i ustawienia CLI kroku oceny sesji symulatora rozprawy LexArena (raport). Bieg:
`/asystent` silnika 8792, tryb `lexarena-ocena`, bez narzędzi.

## Kto korzysta
`silnik/serwer.py`, `uruchom_lexarena()`; właściciel przy redakcji promptu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-systemowy.md` | prompt systemowy (dawniej `silnik/prompt-lexarena-ocena.md`, treść bez zmian) | właściciel | tak |
| `ustawienia.json` | ustawienia Claude Code biegu (`--settings`) | admin | tak |

## Sprzątanie
Nic do sprzątania.
