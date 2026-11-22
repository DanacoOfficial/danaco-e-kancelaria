<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Strony tematów `/pomoc`

## Cel
Strony tematów spraw pod adresami `/pomoc/<temat>`, na które kierują kampanie Google Ads, kalendarz publikacji i materiały marketingu (`marketing/strategia-sprzedazy-20261008`, `marketing/specyfikacja-marketingu-20261008`), oraz strona zbiorcza `/pomoc`.

## Kto korzysta
Odwiedzający z reklam, poradników i stron miejskich; agenci marketingu i SEO (adresy docelowe kampanii).

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `page.tsx` | strona zbiorcza `/pomoc`: karty z nazwą i ikoną tematu oraz karta „Inna sprawa” | agent (08.10.2026) | tak |
| `[temat]/page.tsx` | strona tematu w układzie poradnika (nagłówek, pasek zaufania, treść z panelem bocznym, FAQ, końcowe wezwanie z ceną netto), statyczna (`generateStaticParams`), teksty z `src/data/landing-pomoc.ts`; ramka „Termin” tylko przy rzeczywistym terminie | agent (08.10.2026) | tak |
| `README.md` | ten opis | agent | tak |

## Sprzątanie
Nie dotyczy: kod w repozytorium. Zmiana listy tematów wyłącznie w `src/data/landing-pomoc.ts` (test `landing-pomoc.test.ts` pilnuje adresów, kreatora i mapy witryny).
