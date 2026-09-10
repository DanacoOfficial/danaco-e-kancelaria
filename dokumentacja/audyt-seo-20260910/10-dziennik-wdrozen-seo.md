# Dziennik wdrożeń SEO e-kancelaria.app

Prowadzony od chwili akceptacji roadmapy (`08-roadmapa-wdrozeniowa.md`). Do dnia 10.09.2026
**żadne wdrożenie nie zostało wykonane** — audyt był wyłącznie odczytem.

## Zasady wpisu

Każde wdrożenie = jeden wpis, dopisywany w dniu wdrożenia, przed kontrolą powdrożeniową.

| Pole | Treść |
|---|---|
| Identyfikator | zadanie z roadmapy (`R-x.yy`) i problem (`P-xx`) |
| Data i godzina | czas UTC wydania |
| Commit / wydanie | SHA w repozytorium głównym, nazwa katalogu w `serwis/releases/` |
| Zmiana | co zmieniono (pliki, konfiguracja) |
| Przewidywany wpływ SEO | mechanizm i spodziewany kierunek, bez obietnic liczbowych |
| Miernik | np. żądania zweryfikowanego Googlebota do strefy, liczba w kubełku GSC, pozycja frazy |
| Stan wyjściowy | wartość miernika w dniu wdrożenia |
| Kontrola | terminy odczytu: +7, +14, +28 dni; źródło (GSC, `googlebot-zweryfikowany`, obserwator indeksacji) |
| Wycofanie | polecenie przywracające poprzedni stan |
| Wynik | uzupełniany przy każdej kontroli |

## Stan wyjściowy (10.09.2026)

| Miernik | Wartość | Źródło |
|---|---|---|
| GSC „wykryta – obecnie niezindeksowana” | 75 | zrzut Operatora, aktualizacja 04.09.2026 |
| GSC „zeskanowana – niezindeksowana” | 7 | zrzut Operatora |
| GSC zindeksowane | 156 (28.08.2026) | PRZEKAZANIE-SESJI.md |
| Zweryfikowany Googlebot, żądania / dobę | ≈36 (03–10.09) | `surowe/googlebot-zweryfikowany-podsumowanie.txt` |
| Pobrania stron artykułów `/przepisy/*/art-*` przez Googlebota | 0 | j.w. |
| Adresy w mapie witryny | 243 (5 segmentów), wszystkie 200 | `surowe/pelny-crawl/strony.tsv` |

## Wpisy

_Brak — czeka na akceptację._
