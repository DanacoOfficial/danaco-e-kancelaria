---
name: danaco-tool-pdf-analiza
description: >-
  Kontrakt API narzędzia tools_pdf_analiza (RO): rozpoznaje strukturę i metadane pliku PDF przed ekstrakcją treści — liczbę stron, czy dokument jest natywny (warstwa tekstowa) czy skan wymagający OCR, metadane, orientacyjną liczbę tabel. Wejście: sciezka, prog_pustej_strony. Wyjście: liczba_stron, tekst_natywny, ocr_potrzebny, metadane płaskie, liczba_tabel, rozmiar_kb. Wynik kieruje tor ekstrakcji (pdf-tekst albo ocr-pdf) i dostarcza metadane jako materiał do hipotezy niewiarygodności dokumentu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-pdf-analiza — specyfikacja API

---

## 1. Rola i cel

Narzędzie **rozpoznania struktury i metadanych pliku PDF** — pierwszy krok pracy z każdym
dokumentem wniesionym do sprawy (pozew przeciwnika, decyzja, umowa, faktura, protokół).
Zwraca obraz „co to za plik": liczbę stron, czy dokument jest **natywny** (z warstwą
tekstową) czy **skanem** (wymaga OCR), metadane (autor, data utworzenia, producent),
orientacyjną liczbę tabel. Ten jeden rzut decyduje, którym torem ekstrakcji pójść:
`danaco-tool-pdf-tekst` (natywny) czy `danaco-tool-ocr-pdf` (skan).

### Metodyka prawnicza

Materiał dowodowy zaczyna się od **identyfikacji nośnika**. Zanim agent etapu `akta`
zbuduje oś faktów (art. 227 KPC — przedmiot dowodu), musi wiedzieć, *czy* w ogóle ma
maszynowo czytelny tekst, czy obraz skanu. Pomyłka tu kaskaduje: ekstrakcja tekstu z
czystego skanu zwróci pustkę, a OCR natywnego PDF wprowadzi szum rozpoznawania tam, gdzie
istnieje wierna warstwa tekstowa. Metadane PDF (data utworzenia, producent) bywają też
samodzielnym faktem dowodowym — np. antydatowanie dokumentu wykrywalne z `CreationDate`
różnej od daty deklarowanej w treści. Narzędzie jest więc nie tylko technicznym
preprocesorem, lecz **wstępną oceną wiarygodności nośnika** (zasilenie P1 — hipotezy
obalające wiarygodność, gdy metadane przeczą treści).

---

## 2. Pozycja w pipeline

| Etap / komponent | Użycie |
|---|---|
| `akta` (intake materiału) | rozpoznanie typu pliku przed ekstrakcją — gate routingu tekst/OCR |
| `case` (wszczęcie) | wstępna selekcja wniesionych załączników |
| Hub (`hub_pisma_in_analiza`) | analiza pism przychodzących |
| P1 / `danaco-tool-korelacje` | metadane jako materiał na hipotezę niewiarygodności |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Opis |
|---|---|---|---|
| `sciezka` | string (path) | TAK | ścieżka do pliku `.pdf` w repo sprawy / katalogu wniesionych załączników |
| `prog_pustej_strony` | int | NIE (domyślnie 50) | minimalna liczba znaków, by uznać stronę za „z tekstem" — poniżej liczy się jako skan |

Format wejścia: **path** (string) + opcjonalny próg. Walidacja `waliduj_plik(sciezka, (".pdf",))`
PRZED ciałem narzędzia — istnienie + rozszerzenie sprawdzone zanim ruszy pdfplumber.

```json
{ "sciezka": "/srv/danaco/sprawy/2026-0142/wniesione/pozew_przeciwnika.pdf" }
```

## 4. Wyjście (koperta)

Wynik osadzony w standardowej kopercie serwera (`{ok, dane, ...}`). Pole `dane` (pola metadanych
są PŁASKIE, nie zagnieżdżone w osobnym obiekcie):

```json
{
  "sciezka": "/srv/danaco/sprawy/2026-0142/wniesione/pozew_przeciwnika.pdf",
  "rozmiar_kb": 242.3,
  "liczba_stron": 14,
  "strony_z_tekstem": [1, 2, 3, "..."],
  "liczba_stron_z_tekstem": 14,
  "strony_bez_tekstu": [],
  "liczba_stron_bez_tekstu": 0,
  "tekst_natywny": true,
  "ocr_potrzebny": false,
  "liczba_tabel": 2,
  "tytul": "Pozew",
  "autor": "Kancelaria X",
  "producent": "Microsoft® Word 2021",
  "tworca": "Microsoft® Word 2021",
  "data_utworzenia": "2026-03-11T09:14:00",
  "data_modyfikacji": "2026-03-11T09:14:00"
}
```

`tekst_natywny == true` (>50% stron ma tekst) → kieruj na `danaco-tool-pdf-tekst`.
`ocr_potrzebny == true` (>50% stron bez tekstu) → kieruj na `danaco-tool-ocr-pdf`.

---

## 5. Błędy

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BRAK_PLIKU` | ścieżka nie istnieje | przerwij, zgłoś braki materiału do orchestratora |
| `ZLE_ROZSZERZENIE` | plik nie jest `.pdf` | dobierz właściwe narzędzie (`ocr-obraz`, `diff`) |
| `BLAD_WEWNETRZNY` | PDF nieczytelny/uszkodzony (pdfplumber rzuca wyjątek — brak dedykowanego kodu) | oznacz dokument jako nieczytelny, powtórz raz, eskaluj |

Błędy żyją wyłącznie w `danaco-log`/kopercie — nigdy w PDF artefaktu (czystość brandowa).

---

## 6. Kontrakt I/O

- Idempotentność: **TAK** (czysty odczyt, brak efektów ubocznych).
- Timeout: 30 000 ms.
- Retry: NIE (deterministyczny odczyt).
- Efekty uboczne: brak (RO).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| PA-1 | Narzędzie NIE ekstrahuje treści — wyłącznie strukturę/metadane (rozdział odpowiedzialności). |
| PA-2 | `liczba_tabel` jest orientacyjna (detekcja siatki) — nie zastępuje `danaco-tool-pdf-tabele`. |
| PA-3 | Dokument hybrydowy (część stron natywna, część skan) → `tekst_natywny=true` dopiero przy >50% stron z tekstem (próg większościowy, nie „choć jedna strona"); agent musi sprawdzić `strony_bez_tekstu` i uzupełnić OCR dla brakującego zakresu. |
| PA-4 | Metadane PDF są niezaufane jako dowód bez korelacji — sygnalizuj rozbieżność, nie przesądzaj. |

---

## 8. Zależności

- **Repo:** plik w katalogu sprawy (dostęp odczytu).
- **Engine:** `narzedzia.pdf_analiza` (pypdfium2 / pdfplumber).
- **LEX/Hub:** brak bezpośredniej.

---

## 9. Treść learningowa

**Wzorzec „rozpoznaj nim przeczytasz":** zawsze `pdf-analiza` przed ekstrakcją. Ślepe
wywołanie `pdf-tekst` na skanie zwróci pustkę interpretowaną mylnie jako „brak treści" —
fałszywy fakt w aktach. Triada na wejściu (analiza → wybór toru → ekstrakcja) eliminuje tę
pułapkę.

**Wzorzec „metadane jako trop":** `data_utworzenia` rozbieżna z datą w treści dokumentu to
klasyczny sygnał antydatowania. Nie jest dowodem sam w sobie, ale **karmi silnik P1** —
hipotezę obalającą wiarygodność dokumentu przeciwnika. Przekaż surowe metadane do
`danaco-tool-korelacje`, nie wyciągaj wniosku w tym narzędziu.

**Kontrprzykład:** dokument zeskanowany i ponownie „wydrukowany do PDF" bywa technicznie
natywny, choć jego warstwa tekstowa nie odzwierciedla wiernie treści — `tekst_natywny=true`
nie gwarantuje jakości warstwy tekstowej. Po ekstrakcji sprawdź sensowność tekstu, nie tylko flagę.

---

## 10. Powiązania

- `./danaco-tool-pdf-tekst.md` — tor natywny.
- `./danaco-tool-ocr-pdf.md` — tor skanu.
- `./danaco-tool-pdf-tabele.md` — ekstrakcja tabel.
- `../specjalistyczne/danaco-tool-korelacje.md` — metadane → P1.
- `../../stages/akta/` — etap intake materiału.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
