# components/wzory — wzory pism i bloki „jak przygotować pismo” w poradnikach

## Cel
Komponenty ścieżki poradnik → instrukcja → wzór (architektura z 12.10.2026): tekst wzoru z polami do uzupełnienia, panel „co wzór zrobi, a czego nie zrobi” ze ścieżką do usługi i bloki B i C poradnika.

## Kto korzysta
Strony `/wzory`, `/wzory/[pismo]` oraz poradniki `/porady/*` (przez `PismoWPoradniku`).

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | agenci | tak |
| `WzorTekst.tsx` | tekst wzoru z wyróżnionymi, ponumerowanymi polami do uzupełnienia (zapis w danych: numer i etykieta w klamrach) | agenci | tak |
| `PanelUslugi.tsx` | panel „czego wzór nie zrobi” i przyciski do kreatora; ceny netto ze stałych, bez nakładek (R2, R20) | agenci | tak |
| `PismoWPoradniku.tsx` | części B (kroki) i C (wzór) poradnika sprawy | agenci | tak |

## Sprzątanie
Nie dotyczy: kod w repozytorium.
