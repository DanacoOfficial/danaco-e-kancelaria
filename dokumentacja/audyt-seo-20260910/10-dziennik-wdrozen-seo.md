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

### W-1 — dokończenie prac (przygotowane, przed wydaniem)

| Pole | Treść |
|---|---|
| Identyfikator | wykaz Operatora z 10.09.2026, pozycje 1–9; plan `11-plan-dokonczenia-prac.md` (N-1…N-11) |
| Data i godzina | _uzupełnić przy wydaniu_ |
| Commit / wydanie | gałąź `zmiana/dokonczenie-prac-20260910`; _SHA i katalog wydania z pliku `WYDANIE`_ |
| Zmiana | twierdzenia bez pokrycia usunięte; próg alimentacyjny; strefa przepisów ze źródłami; 7 hubów tematów; 105 stron miasto×temat przepisanych; linkowanie; canonical, schema, robots, CSP, fonty, daty zmian; dziennik z hostem i retencją 120 dni; licznik Googlebota |
| Przewidywany wpływ SEO | wzrost popytu na pobieranie stron strefy przepisów i stron miasto×temat (więcej linków wewnętrznych, treść źródłowa, wiarygodne daty); ustąpienie statusu „zeskanowana – niezindeksowana” dla 5 stron miasto×temat po ponownym obchodzie; brak obietnic liczbowych |
| Miernik | pobrania zweryfikowanego Googlebota na grupach `przepisy-artykul`, `przepisy-kodeks`, `miasto-temat`, `huby-tematow` (`logi/googlebot-dobowo.tsv`); liczby w kubełkach GSC; wejścia z wyszukiwarek |
| Stan wyjściowy | 0 pobrań artykułów przepisów w 02–10.09; ≈ 36 żądań Googlebota na dobę; 75 „wykryta”, 7 „zeskanowana”; ≈ 6 wejść organicznych na dobę |
| Kontrola | +7, +14, +28 dni od wydania |
| Wycofanie | `skrypty/wdroz-witryne.sh --wycofaj` |
| Wynik | _uzupełniany przy kontrolach_ |
