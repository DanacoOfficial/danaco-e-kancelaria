<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# konto

## Cel
Komponenty interfejsu konta klienta: zakładki panelu (Moje sprawy, Moje pliki, Uruchom analizę, DanacoLex, Mój profil), plan konta, przestrzeń na pliki, wyszukiwarka AI bazy LEX z limitem, zakup planów i kredytów, zapis treści z bazy LEX.

## Kto korzysta
Strony `app/panel/*`, kreator zlecenia w panelu (`app/zgloszenie/Kreator.tsx`), wyszukiwarka (`app/przepisy/szukaj`), strony repozytorium i orzeczeń.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | agent | tak |
| `PanelNawigacja.tsx` | zakładki interfejsu konta | agent | tak |
| `UkladPanelu.tsx` | układ stron panelu i kontrola sesji (przekierowanie do logowania) | agent | tak |
| `PlanKontaKarta.tsx` | podsumowanie planu, przestrzeni i zapytań AI | agent | tak |
| `PlanyKonta.tsx` | plany konta, pakiety kredytów, rezygnacja z planu | agent | tak |
| `MojePliki.tsx` | przestrzeń konta: pliki, notatki, eksporty LEX, zachowane analizy | agent | tak |
| `SprawaWPrzestrzeni.tsx` | zachowanie i zwolnienie analizy w przestrzeni konta | agent | tak |
| `WyborPlikowKonta.tsx` | wybór plików z przestrzeni do zlecenia analizy | agent | tak |
| `ZapiszWPrzestrzeni.tsx` | zapis przepisu lub orzeczenia jako notatki albo PDF | agent | tak |
| `LimitAi.tsx` | stan zapytań wyszukiwarki AI (limit, zapytania jednorazowe, kredyty) | agent | tak |
| `ZamowienieEksportu.tsx` | formularz zamówienia odpłatnego eksportu danych konta (zakładka „Mój profil”) | agent | tak |

## Sprzątanie
Plik usuwa się commitem razem z funkcją, której dotyczy.
