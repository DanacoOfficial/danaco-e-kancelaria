<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# DanacoIntake — instrukcja użycia

## Po co to

DanacoIntake to **helper do auto-przygotowania dokumentów** przed DanacoCompas. Wykrywa rodzaj pliku (PDF natywny / skan / obraz / tekst), wybiera odpowiednią metodę ekstrakcji (pdfplumber / Tesseract OCR), wyciąga heurystycznie kluczowe fakty (zdania z sygnaturami, datami, artykułami) i zwraca rekord gotowy dla DanacoCompas.

## Kiedy używać

- Masz akta sprawy w katalogu (PDF-y, skany, obrazy)
- Potrzebujesz szybko przygotować rekordy dokumentów dla DanacoCompas
- Nie chcesz ręcznie przepisywać `doc_id`, `nazwa`, `data`, `kluczowe_fakty` z każdego pliku

## Kiedy NIE używać

- Akta są małe (1–3 dokumenty) — szybciej przygotować ręcznie
- Plik ma specyficzną strukturę (np. tabela kosztorysu) — Intake wyciągnie tekst, ale heurystyki kluczowych faktów nie zrozumieją kontekstu

## Workflow zalecany

```
PDF/skany w katalogu /akta/
       ↓
DanacoIntake.przygotuj_inwentarz('/akta/')
       ↓
operator weryfikuje rekordy (uzupełnia rola/potencjal_procesowy)
       ↓
DanacoCompas (przyjmuje listę rekordów)
       ↓
DanacoRatio → DanacoDraft → DanacoAudit
```

## API

### `przygotuj_dokument(plik, ...)`

Pojedynczy plik → rekord.

```python
from danaco_intake import przygotuj_dokument

rekord = przygotuj_dokument(
    plik='/akta/wyrok_SO_Bielsko_2024.pdf',
    doc_id='D-01',
    rola='RDZEŃ',
    potencjal_procesowy='wysoki',
)
```

Wynik:

```json
{
  "doc_id": "D-01",
  "nazwa": "wyrok_SO_Bielsko_2024",
  "data": "2024-11-30",
  "strona": 1,
  "rola": "RDZEŃ",
  "kluczowe_fakty": [
    "Sąd Okręgowy w Bielsku-Białej w wyroku z dnia 30 listopada 2024 r., sygn. akt II K 1329/24, uznał oskarżonego za winnego czynu z art. 286 § 1 k.k.",
    "..."
  ],
  "potencjal_procesowy": "wysoki",
  "_intake": {
    "plik": "/akta/wyrok_SO_Bielsko_2024.pdf",
    "rodzaj": "pdf_natywny",
    "rozmiar_tekstu": 18450,
    "wymaga_recznej_weryfikacji": true,
    "data_intake": "2026-05-01T08:42:15"
  }
}
```

### `przygotuj_inwentarz(katalog, ...)`

Cały katalog → lista rekordów.

```python
from danaco_intake import przygotuj_inwentarz
import json

rekordy = przygotuj_inwentarz('/akta/', rekursywnie=False)

# Zapis do JSON dla DanacoCompas
with open('/tmp/dokumenty.json', 'w', encoding='utf-8') as f:
    json.dump(rekordy, f, ensure_ascii=False, indent=2)
```

Pierwszy plik dostaje rolę `RDZEŃ`, pozostałe `TŁO` — **operator powinien przejrzeć i poprawić** przed przekazaniem do Compas.

### `wykryj_rodzaj(plik)`

Bez ekstrakcji — tylko klasyfikacja.

```python
from danaco_intake import wykryj_rodzaj

wykryj_rodzaj('/akta/skan.pdf')   # → 'pdf_skanowany'
wykryj_rodzaj('/akta/wyrok.pdf')  # → 'pdf_natywny'
wykryj_rodzaj('/akta/zdjecie.jpg')  # → 'obraz'
wykryj_rodzaj('/akta/notatka.txt')  # → 'tekst'
```

## CLI

```bash
# Pojedynczy plik
python3 danaco_intake/intake.py plik /akta/wyrok.pdf --doc-id D-01 --rola RDZEŃ

# Cały katalog → JSON dla Compas
python3 danaco_intake/intake.py katalog /akta/ -o /tmp/dokumenty.json

# Tylko detekcja rodzaju
python3 danaco_intake/intake.py rodzaj /akta/skan.pdf
```

## Pełen pipeline z Intake

```bash
# 1. Brief
python3 danaco_brief/brief.py --root /vault --sygnatura "II K 1329/24" \
    --rezim karny --rola oskarzony \
    --cel "uchylenie wyroku z umorzeniem" --tryb BOOTSTRAP

# 2. Intake — auto-przygotowanie z katalogu akt
python3 danaco_intake/intake.py katalog /akta/II-K-1329-24/ -o /tmp/dokumenty.json

# 2.5. Operator weryfikuje /tmp/dokumenty.json (rola, potencjał)

# 3. Compas
python3 danaco_compas/compas.py --root /vault --sygnatura "II K 1329/24" \
    --dokumenty-json /tmp/dokumenty.json

# 4-6. Ratio → Draft → Audit
```

## Zależności

- **pdfplumber** (>=0.11.0) — dla PDF natywnych
- **pytesseract** (>=0.3.10), **Pillow**, **pdf2image** — dla OCR
- **tesseract-ocr-pol** (apt) — model języka polskiego

Bez tych zależności Intake działa w trybie ograniczonym:
- Tekstowe pliki czyta zawsze
- PDF natywny odczyta jeśli jest pdfplumber
- Skany / obrazy → rekord z `wymaga_recznej_weryfikacji: true` i pustymi kluczowymi faktami

## Heurystyki kluczowych faktów

Intake wyciąga maks. 5 zdań spełniających **któryś** z warunków:
- Zawierają sygnaturę (regex `[A-Z]+ \d+/\d+`)
- Zawierają datę (`DD.MM.YYYY` lub `DD miesiąca YYYY`)
- Zawierają artykuł (`art. NN [§ N pkt N lit. a]`)

Zdania długości 30–400 znaków, max 200 zdań skanowanych. Brak dopasowania → fallback do pierwszego sensownego zdania.

**Ważne:** te heurystyki to **starter** — operator zawsze powinien przejrzeć i uzupełnić merytorycznie. Pole `_intake.wymaga_recznej_weryfikacji: true` to przypomnienie.

## Limity

1. **Zdjęcia akt z telefonu** — niska rozdzielczość obniża skuteczność OCR (94% dla 300 DPI, ~70% dla 72 DPI)
2. **Skany kolorowe** — preprocessing OCR robi grayscale automatycznie
3. **Pisma odręczne** — Tesseract nie obsługuje
4. **Tabele w PDF** — pdfplumber wyciągnie tekst, ale struktura tabeli zostanie spłaszczona
5. **Język inny niż polski** — Intake używa modelu `pol` Tesseract; dla angielskich załączników rozważ ręczne wywołanie `ocr_obraz(plik, jezyk='eng')`
