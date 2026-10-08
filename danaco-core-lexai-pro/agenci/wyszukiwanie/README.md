# wyszukiwanie — zestaw agenta omówienia wyników Danaco LEX

## Cel
Prompt systemowy i ustawienia CLI asystenta, który omawia trafienia wyszukiwarki bazy prawa na
`/przepisy/szukaj` i w panelu konta. Bieg: `/asystent` silnika 8792, tryb `wyszukiwanie`, bez narzędzi.

## Kto korzysta
`silnik/serwer.py`, `uruchom_asystenta()`; właściciel przy redakcji promptu.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten plik | admin | tak |
| `prompt-systemowy.md` | prompt systemowy agenta (dawniej `silnik/prompt-asystent-szukaj.md`, treść bez zmian) | właściciel | tak |
| `ustawienia.json` | ustawienia Claude Code biegu (`--settings`) | admin | tak |

## Sprzątanie
Nic do sprzątania.
