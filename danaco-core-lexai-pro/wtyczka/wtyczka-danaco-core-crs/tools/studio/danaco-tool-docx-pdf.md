---
name: danaco-tool-docx-pdf
description: >-
  Kontrakt API narzędzia tools_docx_na_pdf (RW), wyłącznie etap redakcja. Konwertuje DOCX na PDF 1:1, próbując kolejno LibreOffice headless (preferowany) i docx2pdf/MS Word — dopiero brak obu kończy się błędem. Wejście: sciezka_docx, opcjonalny katalog_wyj. Wyjście: sama ścieżka PDF jako string (nie obiekt {pdf: ...}) — pole "pdf" pojawia się dopiero w kopercie wywołań przez studio, nie tu. Brak obu silników blokuje eksport PDF bez symulacji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-docx-pdf — specyfikacja API

---

## 1. Rola i cel

Narzędzie **konwersji DOCX → PDF 1:1** — próbuje kolejno **LibreOffice headless**
(preferowany, skład wierny) i **docx2pdf / MS Word** (fallback, gdy LibreOffice
niedostępne); dopiero brak obu kończy się błędem. Finalny krok materializacji
pisma/artefaktu na PDF. Bierze złożony, zwalidowany dokument DOCX (wynik studia: artefakt
Danaco, Draft pisma, analiza, memorandum lub Pismo procesowe operatora) i renderuje go do PDF
z wiernym zachowaniem układu, czcionek i elementów papeterii. **Konwerter zachowuje
branding/szablon dokumentu źródłowego — nie nadaje własnego:** DOCX na brandingu **Danaco Core
CRS** (TYPE 1–5, w tym Draft pisma z watermarkiem) wychodzi jako PDF Danaco; DOCX na **wizualnym
DOCX operatora** (TYPE 6, Pismo procesowe) wychodzi jako PDF na papierze operatora. To **ostatnia
brama formy** przed KANAŁEM 1 (eksport PDF dla operatora / sądu / klienta).

> **Branding pochodzi z DOCX, nie z konwertera.** docx-pdf nie wybiera papeterii — wierność 1:1
> konwersji oznacza, że PDF dziedziczy strumień źródła: Danaco dla TYPE 1–5 (w tym Draft pisma),
> wizualny DOCX operatora dla TYPE 6 (Pismo procesowe). Wybór szablonu dokonał się wcześniej w
> `danaco-tool-studio-artefakt` (per typ). Uwaga: „1:1" odnosi się tu wyłącznie do wierności
> konwersji DOCX→PDF — relacja Draft pisma (TYPE 5) → Pismo procesowe (TYPE 6) NIE jest 1:1 (pismo
> jest napisane/rozwinięte z draftu).

### Metodyka prawnicza

Pismo procesowe i artefakt zewnętrzny muszą mieć **nienaganną formę** — błąd składu, ucięta
tabela, rozjechany nagłówek podważają profesjonalizm i bywają odczytane jako niedbałość
strony. PDF jest formatem finalnym, bo jest niemodyfikowalny w obiegu (w odróżnieniu od DOCX)
i wiernie odwzorowuje papier — to wymóg składania pism (forma pisemna/elektroniczna, art.
125 KPC) oraz spójności wizualnej marki. Konwersja 1:1 gwarantuje, że to, co zatwierdzono w
DOCX, jest dokładnie tym, co trafia do sądu — domyka **test integralności** (hash PDF wpięty
do `danaco-log` przez orchestratora). Brak LibreOffice degraduje pipeline: bez konwersji
artefakt zostaje w DOCX/`.md` z adnotacją, ale eksport PDF jest zablokowany.

---

## 2. Pozycja w pipeline

| Etap / komponent | Użycie |
|---|---|
| `redakcja` | finalny render pisma/artefaktu na papier brandowy |
| `studio` | materializacja DOCX → PDF po walidacji formy |
| orchestrator (eksport) | PDF jako KANAŁ 1; hash PDF → `danaco-log` (integralność) |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Domyślnie | Opis |
|---|---|---|---|---|
| `sciezka_docx` | string (path) | TAK | — | ścieżka do `.docx` (zwalidowany dokument) |
| `katalog_wyj` | string (path) | NIE | `""` (obok DOCX) | katalog docelowy PDF |

Format wejścia: **path + opcjonalny path**. Walidacja `(".docx",)` — istnienie + typ PRZED
uruchomieniem LibreOffice (H6).

```json
{ "sciezka_docx": "/srv/danaco/sprawy/2026-0142/danaco-canvas/pismo.docx", "katalog_wyj": "" }
```

## 4. Wyjście (koperta)

Pole `dane` jest **wprost ścieżką PDF jako string** — NIE obiektem `{"pdf": ...}`:

```json
"/srv/danaco/sprawy/2026-0142/danaco-canvas/pismo.pdf"
```

(Hash PDF liczy `danaco-tool-hash` na potrzeby `danaco-log` — to osobne wywołanie, ten
kontrakt go nie zwraca.)

---

## 5. Błędy

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BRAK_PLIKU` | DOCX nie istnieje | przerwij, wygeneruj DOCX wpierw |
| `ZLE_ROZSZERZENIE` | nie `.docx` | dobierz właściwe źródło |
| `BRAK_UPRAWNIEN_ZAPISU` | wywołanie spoza scope zapisu (token RO) | wymagany scope `danaco.write` |
| `BLAD_WEWNETRZNY` | LibreOffice i docx2pdf/MS Word oba niedostępne lub oba zawiodły — brak dedykowanego kodu, jeden komunikat opisowy w logu serwera | sprawdź `capabilities` (klucz `docx_pdf`), zainstaluj jeden z dwóch silników, ponów raz |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK** (ta sama treść DOCX → równoważny PDF; nadpisanie pliku wyjściowego).
- Timeout: 120 000 ms (LibreOffice headless bywa wolny przy starcie).
- Retry: TAK — max 1, bez backoffu (przy `KONWERSJA_NIEUDANA`, gdy DOCX integralny).
- Efekty uboczne: zapis pliku PDF do `katalog_wyj`/obok DOCX.

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| DP-1 | Walidacja `.docx` (istnienie+typ) PRZED próbą konwersji (H6) — bez kosztownego startu na złym wejściu. |
| DP-2 | Konwertuj **dopiero po** walidacji formy (styl bramka 6) i renderze audytorium — PDF to finał, nie brudnopis. |
| DP-3 | Brak LibreOffice **i** docx2pdf/MS Word = brak PDF → `BLAD_WEWNETRZNY`, eksport KANAŁ 1 zablokowany (NIE symuluj PDF). Wystarczy jeden z dwóch silników, by konwersja się powiodła. |
| DP-4 | Po konwersji policz hash PDF (`danaco-tool-hash`) → `hash_integ` w `danaco-log` (integralność). |
| DP-5 | RW — token RO dostaje `BRAK_UPRAWNIEN_ZAPISU`. |

---

## 8. Zależności

- **Engine:** `narzedzia.docx_na_pdf` (LibreOffice headless → docx2pdf/MS Word jako fallback).
- **Środowisko:** LibreOffice (soffice) LUB MS Word + `docx2pdf` — stan w `capabilities` (klucz `docx_pdf`).
- **Repo:** zapis PDF do `danaco-canvas/` / `katalog_wyj`.
- **Powiązane:** `danaco-tool-hash` (integralność PDF), `danaco-tool-studio-render` (poprzedza dla artefaktów zewnętrznych).
- **Orchestrator:** PDF → KANAŁ 1; hash → `danaco-log`.

---

## 9. Treść learningowa

**Wzorzec „PDF to finał, nie etap roboczy":** konwertuj dopiero, gdy DOCX jest w pełni
zwalidowany (styl, most, prowenancja) i przeszedł render audytorium. PDF wygenerowany z
niedokończonego DOCX to zmarnowana praca i ryzyko wysłania brudnopisu.

**Pułapka „brak silnika konwersji — wyślijmy DOCX jako PDF":** zakaz symulacji. Dopiero brak
ORAZ LibreOffice, ORAZ docx2pdf/MS Word blokuje PDF (`BLAD_WEWNETRZNY`); artefakt zostaje
DOCX z adnotacją, KANAŁ 1 (PDF) jest zablokowany. Lepiej brak PDF niż PDF pozorny lub plik
podszywający się pod format.

**Wzorzec „hash po konwersji":** PDF jest tym, co trafia do sądu — jego hash domyka łańcuch
integralności. Policz go natychmiast po konwersji i wepnij do `danaco-log`. To dowód, że
wysłany PDF == zatwierdzony DOCX.

---

## 10. Powiązania

- `./danaco-tool-studio-artefakt.md` / `./danaco-tool-studio-analiza.md` — źródła DOCX.
- `./danaco-tool-studio-render.md` — render audytorium przed konwersją (artefakty zewnętrzne).
- `../pdf-ocr/danaco-tool-hash.md` — hash PDF (integralność, `danaco-log`).
- `../../orchestrator/` — KANAŁ 1 (eksport PDF), `hash_integ`.
- `../../stages/redakcja/` — etap finalnego renderu.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
