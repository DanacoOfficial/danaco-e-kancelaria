---
name: danaco-tool-pdf-tekst
description: >-
  Kontrakt API narzędzia tools_pdf_tekst (RO): ekstrahuje warstwę tekstową z natywnego PDF (pisma, umowy, decyzje, orzeczenia) strona po stronie i łączy wynik w jeden ciąg znaków z separatorem stron (domyślnie `--- STRONA {n} ---`, zmienny parametrem separator_stron). Wyjście: pełny tekst (string) z separatorami — nie obiekt z liczba_stron/znaki. Ekstrakcja natywna ma pierwszeństwo przed OCR, gdy pdf-analiza wskaże tekst_natywny=true; gwarantuje wierność 1:1 wymaganą przez bramkę 3 przy cytowaniu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-pdf-tekst — specyfikacja API

---

## 1. Rola i cel

Narzędzie **ekstrakcji warstwy tekstowej z PDF natywnego** — wydobywa maszynowo czytelny
tekst per strona z dokumentu, który posiada osadzoną warstwę tekstu (nie skan). To główny
kanał pozyskiwania treści pism, umów, decyzji i orzeczeń wniesionych do sprawy. Wynik
zasila etap `akta` (budowa osi faktów) oraz każde cytowanie fragmentu dokumentu strony.

### Metodyka prawnicza

Wierność cytatu jest fundamentem rzemiosła (bramka 3 — prowenancja). Tekst natywny PDF jest
**źródłem 1:1** — jego ekstrakcja nie wprowadza błędu rozpoznawania (w odróżnieniu od OCR).
Gdy agent cytuje fragment pozwu przeciwnika w piśmie procesowym (art. 207 KPC — replika),
musi przytoczyć go dosłownie; ekstrakcja natywna gwarantuje tę dosłowność. Numeracja per
strona pozwala budować **pinpointy** (np. „pozew, s. 4, akapit 2") wymagane przez standard
cytowania Danaco i przez silnik korelacji (P1). Ekstrakcja natywna ma pierwszeństwo przed
OCR zawsze, gdy `danaco-tool-pdf-analiza` zwróci `tekst_natywny=true`.

---

## 2. Pozycja w pipeline

| Etap / komponent | Użycie |
|---|---|
| `akta` | główny kanał wydobycia treści załączników natywnych |
| `case` | szybkie streszczenie wniesionego materiału |
| `redakcja` / `studio` | pozyskanie cytatu 1:1 z dokumentu strony |
| `danaco-tool-korelacje` (P1) | tekst + pinpoint strony jako wejście korelacji faktów |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Opis |
|---|---|---|---|
| `sciezka` | string (path) | TAK | ścieżka do pliku `.pdf` natywnego |
| `separator_stron` | string | NIE (domyślnie `"\n\n--- STRONA {n} ---\n\n"`) | wzorzec separatora wstawianego przed każdą stroną; `{n}` to numer strony |

Format wejścia: **path** + opcjonalny wzorzec separatora. Walidacja `(".pdf",)` przed ciałem.

```json
{ "sciezka": "/srv/danaco/sprawy/2026-0142/wniesione/umowa.pdf" }
```

## 4. Wyjście (koperta)

Pole `dane` jest **zwykłym ciągiem znaków** (string) — cały tekst dokumentu ze stronami
połączonymi separatorem, nie obiektem z osobnymi polami `liczba_stron`/`znaki`/`sciezka`:

```json
{
  "ok": true,
  "dane": "\n\n--- STRONA 1 ---\n\n…treść strony 1…\n\n--- STRONA 2 ---\n\n…treść strony 2…",
  "wersja": "1.0"
}
```

Separator `--- STRONA n ---` (lub własny wzorzec z `separator_stron`) umożliwia budowę
pinpointów — liczbę stron i długość tekstu agent wylicza z samego stringa, narzędzie ich
osobno nie zwraca.

---

## 5. Błędy

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BRAK_PLIKU` | ścieżka nie istnieje | przerwij, zgłoś braki |
| `ZLE_ROZSZERZENIE` | nie `.pdf` | dobierz właściwe narzędzie |
| — (brak kodu błędu) | PDF to skan bez warstwy tekstowej → `dane` to pusty string `""`, nie błąd | traktuj pusty wynik jako sygnał skanu, przekieruj na `danaco-tool-ocr-pdf` |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK**.
- Timeout: 60 000 ms (duże dokumenty).
- Retry: NIE.
- Efekty uboczne: brak (RO).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| PT-1 | Wywołuj PO `pdf-analiza` z `tekst_natywny=true` — nie zgaduj toru. |
| PT-2 | Pusty/szczątkowy wynik na deklarowanym natywnym PDF → traktuj jak skan, eskaluj na OCR. |
| PT-3 | Zachowaj separatory stron w zwróconym stringu — pinpoint bez numeru strony jest bezwartościowy dla bramki 3. |
| PT-4 | NIE „popraw" tekstu (literówek źródła) — cytat musi być wierny oryginałowi, łącznie z błędami strony. |

---

## 8. Zależności

- **Repo:** plik PDF w katalogu sprawy.
- **Engine:** `narzedzia.pdf_tekst` (pdfplumber / pypdfium2).
- **LEX/Hub:** brak bezpośredniej (tekst zasila dalej bramkę 3 i korelacje).

---

## 9. Treść learningowa

**Wzorzec „cytat 1:1":** tekst natywny jest świętością cytowania. Każda modyfikacja
(„poprawienie" interpunkcji, rozwinięcie skrótu) zatruwa prowenancję — przeciwnik na
rozprawie pokaże, że przytoczyłeś dokument niewiernie, co podważa Twoją rzetelność. Cytuj
dokładnie to, co zwróciło narzędzie.

**Pułapka „natywny ale pusty":** niektóre PDF mają warstwę tekstową złożoną z bzdur (np.
fonty bez mapowania Unicode → krzaki). Po ekstrakcji **sprawdź sensowność** pierwszych
zdań. Krzaki = de facto skan → OCR.

**Wzorzec pinpointu:** zawsze wiąż wydobyty fragment z numerem strony. „Strona twierdzi X
(umowa, s. 3)" jest weryfikowalne; „strona twierdzi X" — nie. Pinpoint to waluta
wiarygodności w pipeline Danaco.

---

## 10. Powiązania

- `./danaco-tool-pdf-analiza.md` — poprzedza (wybór toru).
- `./danaco-tool-ocr-pdf.md` — alternatywa dla skanu.
- `../lex/danaco-tool-lex-wiernosc.md` — weryfikacja wierności cytatu.
- `../specjalistyczne/danaco-tool-korelacje.md` — tekst + pinpoint → P1.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
