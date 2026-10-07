---
name: danaco-tools
user-invocable: false
description: >
  Zasób wykonawczy etapu akta (M1) i finalizacji toku: rozpoznanie struktury PDF, ekstrakcja warstwy tekstowej i tabel, OCR skanów i obrazów, suma kontrolna SHA-256 (prowenancja), porównanie wersji oraz skład DOCX→PDF na wyjściu. Stosuje łagodną degradację przy braku składnika (OCR/skład) — nigdy nie zmyśla treści. Nie ustala faktów; dostarcza surowy materiał, z którego danaco-diagnostic buduje fakty. Bez własnej bramki — integralność egzekwowana pośrednio przez bramki 2 i 7.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-tools

> Plik referencyjny komponentu — konsumowany przez agenta etapu (`Read`), nie jest samodzielnym skillem. Kontrakt wywołania: [`contract.md`](contract.md).
> Kontrakt dualny agenta etapu: [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md).
> Etap: [`../../../stages/akta/SKILL.md`](../../../stages/akta/SKILL.md) · Moduł: [`../../../stages/akta/modules/danaco-mod-ocr.md`](../../../stages/akta/modules/danaco-mod-ocr.md).

---

## Identyfikator kanonalny

`danaco-tools`

## Rola

**Most między dokumentem-plikiem a analizą-faktem.** Komponent doprowadza surowy
materiał akt (natywne PDF, skany, obrazy, dokumenty) do postaci nadającej się do
analizy prawniczej, a na wyjściu toku składa gotowe pismo do formy do złożenia.

To **zasób wykonawczy**, nie autor ustaleń: `danaco-tools` nie twierdzi, że coś
jest faktem — wydobywa tekst, tabele i hash, a przekształcenie surowego materiału
w **fakt z przypisaniem dowodowym** należy do `danaco-diagnostic` (M3/M4) oraz
streszczenie per-dokument do `danaco-streszczenia` (M2). Granica jest twarda:
narzędzie, które samo „interpretuje" treść, wprowadza do rejestru fakty bez
kontroli pinpointu i rozsadza bramkę 2.

### Dlaczego to warstwa krytyczna mimo braku bramek (learning)

Analiza prawnicza pracuje na **faktach**, ale akta wpływają do systemu jako
**pliki**. Bez warstwy technicznej diagnostyka nie miałaby z czego wydobyć faktu,
a pismo procesowe nie przybrałoby formy końcowej. Pominięty skan na tym etapie nie
„znika" — staje się **pustą komórką w mapie dowodowej M6**, luką, która ujawni
się dopiero na rozprawie, gdy będzie za późno na wniosek dowodowy. Dlatego choć
komponent nie ma własnych bramek, jego rzetelność jest egzekwowana **pośrednio**:
przez próg P2 (≥30 dokumentów wczytanych) w bramce 2 i przez integralność hash w
bramce 7. Niedbałe wczytanie = niedająca się naprawić luka w całej sprawie.

## Etap i moduł

Etap: `danaco-akta` | Moduł: `danaco-mod-ocr` (M1 — wczytanie techniczne i ewidencja).
Wykorzystywany powtórnie **na wyjściu toku** przy finalizacji dokumentów (skład
DOCX→PDF + hash eksportu), wywoływany wówczas przez `danaco-redakcja`/`danaco-studio`.

## Warunek aktywacji

| Tor | Warunek | Zakres |
|---|---|---|
| **bazowy** (nowa sprawa) | ZAWSZE na początku etapu akta (M1) oraz przy finalizacji pisma | Pełne wczytanie wszystkich dokumentów |
| **delta** | WARUNKOWY — gdy zapalnik wnosi NOWE dokumenty do wczytania | Wyłącznie nowe dokumenty (OCR jeśli skan) |

## Wywołanie

Komponent narzędziowy — wywoływany przez agenta `danaco-agent-akta` (M1) i przy
finalizacji przez redakcję. Nie posiada własnego kontraktu progowego ani bramek
audytu; działa jak biblioteka narzędzi `danaco-tool-*` z kopertą zwrotną
`{ok, dane|blad{kod,opis}, wersja, ostrzezenia?}`. Braki składników sygnalizowane
przez `ostrzezenia` / `blad.kod` (łagodna degradacja, NIE symulacja treści).

## Wejście / Wyjście

**Wejście:**
```
Pliki akt z danaco-index (lokalizacja na VPS):
    PDF natywne / skany PDF (raster) / obrazy (JPG, PNG, TIFF) / DOCX (na wyjściu)
Raport dostępności składników (capabilities) — OCR, skład PDF
```

**Wyjście:**
```
Surowy materiał tekstowy + tabelaryczny → zasila danaco-diagnostic (M3/M4)
                                          i danaco-streszczenia (M2)
danaco-index.index_dokumentow[]: {id, nazwa, data, typ, hash, status: nowy|przetworzony}
Eksport finalny (DOCX→PDF) z sumą kontrolną; porównania wersji (diff)
```

**Zależności:** czyta `danaco-index` (katalog plików) i `vault.case` (strony,
sygnatura). Wynik konsumują: `danaco-streszczenia` (M2), `danaco-diagnostic`
(M3/M4), `danaco-proof` (M6 — przez mapę faktów). Zapis ewidencji: `danaco-index`
(katalog), `danaco-log` (dziennik czynności).

### Katalog narzędzi (danaco-tool-*)

| Narzędzie | Funkcja | Tryb |
|---|---|---|
| `danaco-tool-pdf-analiza` | Rozpoznanie struktury PDF (natywny / skan, strony, tabele) — **zawsze pierwszy krok na PDF** | READ |
| `danaco-tool-pdf-tekst` | Ekstrakcja warstwy tekstowej z PDF natywnego | READ |
| `danaco-tool-pdf-tabele` | Ekstrakcja tabel (dane strukturalne — faktury, salda, harmonogramy) | READ |
| `danaco-tool-ocr-pdf` | OCR skanu PDF bez warstwy tekstowej (model polski) | READ |
| `danaco-tool-ocr-obraz` | OCR obrazu / fotokopii (JPG, PNG, TIFF) | READ |
| `danaco-tool-hash` | Suma kontrolna SHA-256 (prowenancja źródeł i eksportów) | weryfikacja |
| `danaco-tool-diff` | Porównanie wersji dokumentu (draft vs. po korekcie) | READ |
| `danaco-tool-docx-na-pdf` | Skład DOCX→PDF z wiernością układu (finalizacja) | WRITE |
| `danaco-tool-capabilities` | Raport dostępności składników środowiska | READ |

## Zasady specyficzne

### 1. Reguła obróbki PDF (twarda kolejność)

```
KROK 1  danaco-tool-pdf-analiza  →  klasa nośnika + metadane (ZAWSZE pierwszy)
KROK 2  dobór ekstrakcji wg wyniku:
            warstwa tekstowa obecna  → danaco-tool-pdf-tekst
            skan bez warstwy         → danaco-tool-ocr-pdf
            obraz / fotokopia        → danaco-tool-ocr-obraz
            tabele istotne dowodowo  → danaco-tool-pdf-tabele (równolegle)
KROK 3  danaco-tool-hash  →  SHA-256 z BAJTÓW pliku (nie z wyekstrahowanego tekstu)
KROK 4  zasilenie diagnostyki / streszczeń (NIE zapis faktu wprost)
```

**Pułapka producenta OCR:** PDF skanowany z błędną warstwą tekstową producenta
(„krzaki", brak polskich znaków) bywa zakwalifikowany przez `pdf-analiza` jako
natywny. Kontrola jakości tekstu → ponowny OCR. **Pułapka tabel:** tabela rozbita
na dwie strony — `pdf-tabele` scala wg nagłówków; weryfikuj sumy kontrolne danych
finansowych.

### 2. Hash = prowenancja (nienegocjowalna)

Każdy wczytany dokument i każdy eksport otrzymuje SHA-256. To **kotwica
integralności**: gdy przeciwnik na rozprawie zakwestionuje treść dokumentu, hash
dowodzi, że analizowano dokładnie tę wersję, którą złożono do akt. Bez hasha nie
ma prowenancji — dokument bez hasha jest dla systemu „nieuwierzytelniony".

### 3. Łagodna degradacja — jawna, nigdy symulowana

Składniki OCR i skład PDF są opcjonalne. Przed użyciem sprawdź `capabilities`.
Gdy składnik niedostępny:
- **brak OCR** → dokument oznaczony „nierozpoznany — wymaga OCR"; diagnostyka
  zaznacza lukę. **Nie zmyślaj treści** dokumentu, którego nie odczytano.
- **brak składu PDF** → finalizacja torem alternatywnym (`danaco-studio`), z adnotacją.

Degradacja jest **jawna i odnotowana** — to przekłada się na regułę POMINIĘTA
bramek (NIE symuluje PASS).

### 4. Granica kompetencji (zakaz przekroczenia roli)

`danaco-tools` dostarcza materiał; **nie ustala faktów i nie zapisuje sekcji
merytorycznych** do `danaco-vault`. Współtworzy jedynie techniczno-prowenancyjną
warstwę `danaco-index` (nazwa, data, typ, hash, status). Streszczenia tworzy
`danaco-streszczenia`, fakty — `danaco-diagnostic`.

## Reguły jakościowe (obowiązkowe)

- Na PDF **zawsze** najpierw `danaco-tool-pdf-analiza`; dobór ekstrakcji wg jej wyniku.
- Każdy dokument i eksport zahashuj — bez hasha nie ma prowenancji.
- Braku składnika nie ukrywaj — degradacja jawna, dokument oznaczony.
- Nie interpretuj treści dokumentu — to zadanie diagnostyki; dostarczasz surowy materiał.

## Zakazy bezwzględne

- Udawanie treści dokumentu, którego nie zdołano odczytać (brak OCR).
- Wprowadzanie „faktów" do rejestru z pominięciem `danaco-diagnostic`.
- Eksport dokumentu bez sumy kontrolnej.
- Zapis sekcji merytorycznej do `danaco-vault` (komponent narzędziowy nie eksportuje).

## Warunki techniczne i prawne

- **Techniczne:** narzędzia `danaco-tool-*` serwera `danaco-core`; obowiązkowa
  analiza struktury PDF przed ekstrakcją; hash dla prowenancji; łagodna degradacja.
- **Prawne:** komponent nie tworzy treści prawnej; zapewnia **integralność i
  identyfikowalność** materiału dowodowego (hash) — fundament późniejszego
  dowodzenia (art. 245 KPC — dokument prywatny; art. 129 KPC — obowiązek złożenia
  oryginału na żądanie) i audytu.

## Metodyka (learning) — jak myśleć o materiale przed analizą

> Pytanie nie brzmi „co zawiera dokument", lecz **„czy to, co wydobyto, jest wiernym
> odbiciem oryginału i czy wiadomo, skąd pochodzi"**. Diagnostyka zbuduje fakt
> wyłącznie z tego, co `tools` rzetelnie wydobyło — luka na tym etapie nie znika,
> staje się pustą komórką w mapie dowodowej, ujawnioną dopiero na rozprawie, gdy
> będzie za późno na wniosek dowodowy.

Wzorzec przetwarzania (krok po kroku):

```
KROK 1  Rozpoznaj nośnik      → danaco-tool-pdf-analiza (ZAWSZE pierwszy, nigdy nie zgaduj)
KROK 2  Dobierz ekstrakcję    → tekst natywny / OCR skanu / OCR obrazu / tabele równolegle
KROK 3  Zahashuj z BAJTÓW     → SHA-256 pliku, NIE wyekstrahowanego tekstu (prowenancja)
KROK 4  Przekaż dalej         → diagnostyka/streszczenia budują fakt — Ty go NIE zapisujesz
```

Kontrprzykład: PDF skanowany z błędną warstwą tekstową producenta („krzaki", brak
polskich znaków) zakwalifikowany przez `pdf-analiza` jako natywny, bez kontroli
jakości wyekstrahowanego tekstu — błąd wejdzie w fakty diagnostyki niezauważony,
bo `tools` „odczytał" bezsensowny tekst zamiast zgłosić potrzebę OCR. Analogicznie:
tabela finansowa rozbita na dwie strony wymaga scalenia wg nagłówków i weryfikacji
sum kontrolnych — mechaniczne wklejenie dwóch fragmentów osobno fałszuje dane.

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md)
- Moduł etapu: [`../../../stages/akta/modules/danaco-mod-ocr.md`](../../../stages/akta/modules/danaco-mod-ocr.md)
- Konsumenci materiału: [`../danaco-streszczenia/SKILL.md`](../danaco-streszczenia/SKILL.md) · [`../danaco-diagnostic/SKILL.md`](../danaco-diagnostic/SKILL.md)
- Współpraca (COVERAGE): [`../danaco-compas/SKILL.md`](../danaco-compas/SKILL.md)
- Kontrakt etapu (dualny): [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
