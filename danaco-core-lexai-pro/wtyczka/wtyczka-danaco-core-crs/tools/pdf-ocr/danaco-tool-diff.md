---
name: danaco-tool-diff
description: >-
  Kontrakt API narzędzia tools_diff (RO): porównuje treść tekstową dwóch wersji dokumentu (.txt/.md/.docx) metodą unified diff (difflib) — zwraca surowy tekst diff plus liczniki dodane/usuniete linii, NIE ustrukturyzowaną listę zmian. Diff jest ucinany do pierwszych 400 linii bez flagi ucięcia. PDF nie jest odrzucany — czytany jako bajty z podstawieniem błędnych znaków, co daje bezsensowny wynik bez błędu; ekstrahuj tekst przez pdf-tekst/ocr-pdf najpierw. Wejście: sciezka_a, sciezka_b.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-diff — specyfikacja API

---

## 1. Rola i cel

Narzędzie **różnicy tekstowej dwóch dokumentów** (`.txt` / `.md` / `.docx`) — pokazuje, co
zostało dodane, usunięte i zmienione między dwiema wersjami pliku. Operuje na treści
tekstowej (nie binarnej), więc odpowiada na pytanie „**co konkretnie się zmieniło**",
podczas gdy `danaco-tool-hash` odpowiada tylko „czy się zmieniło". To narzędzie wglądu w
ewolucję pisma, wykrywania podmian klauzul i porównania wersji draftu.

### Metodyka prawnicza

Porównanie wersji to codzienność procesu: dwie redakcje umowy (czy klauzula została cicho
zmieniona?), projekt pisma vs. wersja po korekcie, dokument w dwóch obiegach. W sporze
o treść czynności prawnej (art. 65 KC — wykładnia oświadczeń woli) różnica między wersjami
bywa **istotą sprawy**: która klauzula obowiązuje, co dodano po podpisaniu. W pętli redakcji
diff służy kontroli zmian draftu (czy korekta wprowadziła regresję, czy usunęła wymagany
element). W delcie (`danaco-delta`) diff materiałów pokazuje, co nowego wniesiono do akt —
zasilając twardy warunek powrotu (R6) i klasyfikację zapalnika.

---

## 2. Pozycja w pipeline

| Etap / komponent | Użycie |
|---|---|
| `redakcja` | kontrola zmian draftu między iteracjami |
| `delta` (`danaco-delta`) | porównanie nowego materiału ze stanem w aktach (R6) |
| `akta` | wykrycie podmiany klauzul między wersjami dokumentu |
| `sad` | porównanie wersji argumentacji między iteracjami PETL |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Opis |
|---|---|---|---|
| `sciezka_a` | string (path) | TAK | wersja A (np. starsza / projekt) |
| `sciezka_b` | string (path) | TAK | wersja B (np. nowsza / po korekcie) |

Format wejścia: **dwa path**. Walidacja istnienia/typu obu PRZED czytaniem; obsługiwane
`.txt/.md/.docx` (moduł czyta dowolny tekst + docx).

```json
{
  "sciezka_a": "/srv/danaco/sprawy/2026-0142/drafty/pismo_v1.docx",
  "sciezka_b": "/srv/danaco/sprawy/2026-0142/drafty/pismo_v2.docx"
}
```

## 4. Wyjście (koperta)

Pole `dane` — surowy tekst unified diff (format `difflib`, prefiksy `+`/`-`/`@@`) plus dwa
liczniki, BEZ ustrukturyzowanej listy zmian i BEZ pola `identyczne`:

```json
{
  "dodane": 6,
  "usuniete": 4,
  "diff": "--- pismo_v1.docx\n+++ pismo_v2.docx\n@@ -14,1 +14,1 @@\n-Strona zobowiązuje się…\n+Strona może zobowiązać się…"
}
```

`dane.diff` jest **ucięty do pierwszych 400 linii** (bez flagi/sygnału ucięcia — dla bardzo
długich dokumentów porównaj mniejsze fragmenty). Identyczność treści sprawdzasz sam:
`dodane == 0 and usuniete == 0` (pusty `diff`).

---

## 5. Błędy

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BRAK_PLIKU` | jeden z plików nie istnieje | przerwij, zgłoś braki |
| `BLAD_WEWNETRZNY` | `.docx` uszkodzony/nieczytelny dla `python-docx` (brak dedykowanego kodu) | sprawdź plik ręcznie, powtórz raz |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK**.
- Timeout: 60 000 ms.
- Retry: NIE.
- Efekty uboczne: brak (RO).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| DF-1 | Diff operuje na **treści tekstowej** — formatowanie/style DOCX nie są porównywane. |
| DF-2 | Dla PDF: narzędzie NIE odrzuca pliku, tylko czyta go jako tekst z podstawieniem błędnych znaków — wynik jest bezużyteczny. Zawsze najpierw `pdf-tekst`/`ocr-pdf`, potem diff na wyekstrahowanym tekście. |
| DF-3 | `dodane == 0 and usuniete == 0` mimo różnych hashy = ta sama treść, inny nośnik/format (oczekiwane) — narzędzie nie zwraca gotowej flagi identyczności. |
| DF-4 | Kolejność argumentów ma znaczenie: A=stara, B=nowa (kierunek `-`/`+` w wynikowym diffie). |

---

## 8. Zależności

- **Repo:** dwa pliki tekstowe/docx sprawy.
- **Engine:** `narzedzia.diff_dokumentow` (difflib + python-docx dla `.docx`).
- **Powiązane:** `danaco-tool-hash` (czy różne), `danaco-tool-sprawa-diff` (delta wersji vault — to inny, strukturalny diff).
- **LEX/Hub:** brak bezpośredniej.

---

## 9. Treść learningowa

**Wzorzec „hash mówi czy, diff mówi co":** dwustopniowa kontrola wersji. Najpierw tani hash
(czy w ogóle się różni), potem diff (co dokładnie) tylko gdy trzeba. Łączy szybkość z
precyzją.

**Wzorzec „diff klauzuli":** w sporze o treść umowy diff dwóch redakcji bywa dowodem
kluczowym — pokazuje, że klauzulę o karze umownej dodano *po* parafowaniu. Surowe zmiany
przekaż do oceny prawnej; diff dostarcza fakt, wykładnię (art. 65 KC) robi agent.

**Pułapka „diff na PDF":** to narzędzie nie jest przystosowane do PDF, ale też go nie
odrzuca — czyta plik binarny jako tekst z podstawieniem błędnych znaków i policzy „różnicę"
między dwoma ciągami śmieci, bez żadnego błędu w kopercie. Najpierw wyekstrahuj tekst
(`pdf-tekst`/`ocr-pdf`), zapisz, dopiero wtedy porównuj — i pamiętaj, że tekst z OCR jest
niepewny do czasu weryfikacji, więc diff na nim jest orientacyjny.

---

## 10. Powiązania

- `./danaco-tool-hash.md` — pierwszy stopień (czy różne).
- `./danaco-tool-pdf-tekst.md` / `./danaco-tool-ocr-pdf.md` — ekstrakcja przed diffem PDF.
- `../sprawa/danaco-tool-sprawa-diff.md` — strukturalny diff wersji vault (delta).
- `../../stages/delta/` — R6 (twardy warunek powrotu, filtr relacyjny).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
