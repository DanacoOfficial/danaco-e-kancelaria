<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Danaco OCR — OCR skanów polskich akt

Wersja 1.0 — komponent ekosystemu Danaco Core CRS.

OCR dla skanowanych akt sądowych. Tesseract z modelem `pol` (polski),
preprocessing dla typowych skanów akt (grayscale, sharpen, contrast).

## API

```python
from danaco_ocr.ocr import ocr_obraz, ocr_pdf_skanowany, ocr_folder

# Pojedynczy skan
wynik = ocr_obraz('skan.jpg', jezyk='pol', ocen_ufnosc=True)
# → {tekst, dlugosc, ufnosc: 85.8, liczba_slow: 67}

# Skanowany PDF
wynik = ocr_pdf_skanowany('akta_skan.pdf', dpi=300)
# → {liczba_stron, strony: [{numer, tekst, dlugosc}], lacznie_znakow}

# Batch folder
wyniki = ocr_folder('akta/', wzorzec='*.png')
```

## CLI

```bash
python3 ocr.py --obraz skan.jpg --ufnosc                  # OCR + ocena ufności
python3 ocr.py --pdf akta.pdf --dpi 300                   # cały PDF
python3 ocr.py --pdf akta.pdf --od-strony 5 --do-strony 10
python3 ocr.py --folder akta/ --wzorzec '*.jpg'          # batch
python3 ocr.py --obraz skan.jpg --tylko-tekst             # bez metadanych
```

## Wymagania

System (apt):
```bash
apt-get install tesseract-ocr tesseract-ocr-pol poppler-utils
```

Python (pip):
```bash
pip install pytesseract Pillow pdf2image --break-system-packages
```

## Preprocessing

Domyślnie zastosowane przed OCR:
1. Grayscale (jeśli kolorowy)
2. Sharpen (filtr wyostrzający)
3. Contrast enhance ×1.5

Wyłączenie: `preprocessuj=False` lub flag `--bez-preprocess`.

## Integracja

DanacoPDF przy `analizuj_pdf()` wykrywa `ocr_potrzebny: True`. DanacoCompas
może wtedy wywołać DanacoOCR, otrzymać tekst per strona i traktować jako
dokument tekstowy w mapowaniu COVERAGE.
