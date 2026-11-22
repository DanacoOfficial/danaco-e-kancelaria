<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# zapisz-lex

## Cel
Trasa `POST /api/konto/zapisz-lex`: serwer pobiera przepis albo orzeczenie z bazy LEX i zapisuje je w przestrzeni konta (notatka albo PDF) przez Workera.

## Kto korzysta
Komponent `ZapiszWPrzestrzeni`.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | agent | tak |
| `route.ts` | obsługa trasy | agent | tak |

## Sprzątanie
Plik usuwa się commitem razem z funkcją, której dotyczy.
