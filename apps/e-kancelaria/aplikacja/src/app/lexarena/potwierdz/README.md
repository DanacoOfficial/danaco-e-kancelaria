<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Potwierdzenie zapisu na listę LexArena

## Cel
Strona z odsyłacza w wiadomości potwierdzającej zapis na listę oczekujących LexArena. Zapis z rabatem early-access potwierdza dopiero przycisk (POST do Workera `/lexarena/lista/potwierdz`); samo otwarcie strony, np. przez skaner poczty, niczego nie zmienia.

## Kto korzysta
Osoby zapisane formularzem na `/lexarena`; Worker (`routes/lexarena.ts`) wysyła odsyłacz `/lexarena/potwierdz?token=…`.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `page.tsx` | strona z przyciskiem potwierdzenia | zespół witryny | tak |
| `layout.tsx` | metadane (noindex) | zespół witryny | tak |
| `potwierdzenie.ts` | wywołanie POST potwierdzenia | zespół witryny | tak |
| `potwierdzenie.test.ts` | test wywołania | zespół witryny | tak |
| `README.md` | ten opis | zespół witryny | tak |

## Sprzątanie
Nic nie powstaje w trakcie działania; pliki usuwa się tylko razem z listą oczekujących LexArena.
