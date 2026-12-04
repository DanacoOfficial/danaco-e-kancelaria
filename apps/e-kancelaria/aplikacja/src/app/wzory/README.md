<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Strony `/wzory`

## Cel
Katalog wzorów pism z instrukcją, jak przygotować je samodzielnie (kroki, terminy, opłaty, przykładowy wzór z objaśnieniami pól). Treść i źródła prawne: `src/data/tresci/`.

## Kto korzysta
Odwiedzający z wyszukiwarki („wzór …”), z poradników `/porady/*`, ze stron `/pomoc/*` i stron miejskich.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `page.tsx` | strona zbiorcza `/wzory`: grupy pism i odsyłacze | agenci | tak |
| `[pismo]/page.tsx` | strona jednego pisma: karta, kroki, wzór z objaśnieniami, błędy, podstawa prawna, FAQ; dane strukturalne Article, FAQPage, BreadcrumbList; statyczna (`generateStaticParams`) | agenci | tak |
| `README.md` | ten opis | agenci | tak |

## Sprzątanie
Nie dotyczy: kod w repozytorium. Nowy wzór dopisuje się w `src/data/tresci/` (wraz ze źródłami), nie tutaj.
