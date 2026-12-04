<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Danaco PDF — parser akt sądowych

Wersja 1.0 — komponent ekosystemu Danaco Core CRS.

Parser PDF z aktami sądowymi obsługujący ekstrakcję tekstu, metadanych, tabel
oraz detekcję czy PDF jest natywny czy potrzebuje OCR.

## API

```python
from danaco_pdf.pdf_parser import analizuj_pdf, ekstraktuj_tekst, ekstraktuj_strony, ekstraktuj_tabele

raport = analizuj_pdf('akta.pdf')
# → {liczba_stron, tekst_natywny, ocr_potrzebny, autor, ...}

tekst = ekstraktuj_tekst('akta.pdf')   # cały tekst z separatorami stron
strony = ekstraktuj_strony('akta.pdf', ze_strony=5, do_strony=10)
tabele = ekstraktuj_tabele('akta.pdf')
```

## CLI

```bash
python3 pdf_parser.py akta.pdf                       # pełna analiza
python3 pdf_parser.py akta.pdf --tekst               # cały tekst
python3 pdf_parser.py akta.pdf --strony 5-10         # tylko strony 5-10
python3 pdf_parser.py akta.pdf --tabele              # wszystkie tabele
python3 pdf_parser.py akta.pdf --json                # JSON output
```

## Wymagania

```bash
pip install pdfplumber --break-system-packages
```

## Integracja z DanacoCompas

Gdy DanacoCompas otrzyma PDF jako dokument, automatycznie wywoła `analizuj_pdf()` —
jeśli `ocr_potrzebny: True`, przekaże do DanacoOCR przed dalszą analizą.
