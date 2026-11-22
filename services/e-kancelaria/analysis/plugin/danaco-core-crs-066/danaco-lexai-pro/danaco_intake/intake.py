# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoIntake — automatyczna obróbka akt sądowych przed DanacoCompas.

Funkcje:
    wykryj_rodzaj(plik) → 'pdf_natywny' | 'pdf_skanowany' | 'obraz' | 'tekst' | 'inny'
    przygotuj_dokument(plik, ...) → dict — gotowy rekord dla DanacoCompas
    przygotuj_inwentarz(katalog, ...) → list[dict] — rekordy dla wszystkich plików

Strategie:
    - PDF natywny → DanacoPDF.ekstraktuj_tekst (pdfplumber)
    - PDF skanowany → DanacoOCR (Tesseract+pol) per strona
    - Obraz (PNG/JPG) → DanacoOCR
    - Tekst → bezpośredni odczyt
    - Inny → pomijany z ostrzeżeniem

Brak silnych zależności — gdy DanacoOCR/DanacoPDF nie są zainstalowane,
funkcje zwracają rekord ze statusem 'wymaga_recznej_obrobki' bez crash.
"""

from __future__ import annotations
from pathlib import Path
from typing import Optional
import zlib
import datetime as _dt
import re as _re


class IntakeError(Exception):
    """Błąd modułu DanacoIntake."""


# ───────────────────────────────────────────────────────────────────────────
# Detekcja rodzaju pliku
# ───────────────────────────────────────────────────────────────────────────

ROZSZERZENIA_OBRAZOW = {'.png', '.jpg', '.jpeg', '.tiff', '.tif', '.bmp', '.webp'}
ROZSZERZENIA_TEKSTU = {'.txt', '.md', '.rtf'}


def wykryj_rodzaj(plik: str | Path) -> str:
    """
    Wykrywa rodzaj pliku na podstawie rozszerzenia i (dla PDF) zawartości.
    
    Zwraca:
        'pdf_natywny'   - PDF z warstwą tekstową (pdfplumber wyciąga tekst)
        'pdf_skanowany' - PDF bez warstwy tekstowej (wymaga OCR)
        'obraz'         - PNG/JPG/TIFF (wymaga OCR)
        'tekst'         - TXT/MD/RTF (bezpośredni odczyt)
        'inny'          - nierozpoznany format
    """
    p = Path(plik)
    if not p.exists():
        raise IntakeError(f"Plik nie istnieje: {plik}")
    
    ext = p.suffix.lower()
    
    if ext == '.pdf':
        # Wymaga sprawdzenia czy ma warstwę tekstową
        try:
            # Lazy import — DanacoPDF używa pdfplumber który może nie być zainstalowany
            import sys
            tools_root = p.parent
            for _ in range(6):  # szukamy katalogu danaco-tools
                if (tools_root / 'danaco-tools').exists():
                    sys.path.insert(0, str(tools_root / 'danaco-tools' / 'danaco-pdf'))
                    break
                tools_root = tools_root.parent
            
            from pdf_parser import analizuj_pdf
            analiza = analizuj_pdf(str(p))
            if analiza.get('ocr_potrzebny'):
                return 'pdf_skanowany'
            return 'pdf_natywny'
        except (ImportError, Exception):
            # Bez DanacoPDF zakładamy natywny i zostawiamy decyzję operatorowi
            return 'pdf_natywny'
    
    if ext in ROZSZERZENIA_OBRAZOW:
        return 'obraz'
    
    if ext in ROZSZERZENIA_TEKSTU:
        return 'tekst'
    
    return 'inny'


# ───────────────────────────────────────────────────────────────────────────
# Ekstrakcja tekstu — zależnie od rodzaju
# ───────────────────────────────────────────────────────────────────────────

def _ekstraktuj_tekst_pdf_natywny(plik: Path) -> str:
    """Wyciąga tekst z PDF natywnego przez pdfplumber."""
    try:
        import sys
        tools_root = plik.parent
        for _ in range(6):
            kand = tools_root / 'danaco-tools' / 'danaco-pdf'
            if kand.exists():
                sys.path.insert(0, str(kand))
                break
            tools_root = tools_root.parent
        
        from pdf_parser import ekstraktuj_tekst
        return ekstraktuj_tekst(str(plik))
    except ImportError:
        raise IntakeError(
            "DanacoPDF nie jest dostępny (brak pdfplumber). "
            "Zainstaluj: pip install pdfplumber"
        )


def _ekstraktuj_tekst_pdf_skanowany(plik: Path) -> str:
    """Wyciąga tekst ze skanowanego PDF przez OCR per strona."""
    try:
        import sys
        tools_root = plik.parent
        for _ in range(6):
            kand_ocr = tools_root / 'danaco-tools' / 'danaco-ocr'
            if kand_ocr.exists():
                sys.path.insert(0, str(kand_ocr))
                break
            tools_root = tools_root.parent
        
        from ocr import ocr_pdf_skanowany
        wynik = ocr_pdf_skanowany(str(plik), jezyk='pol')
        return wynik.get('tekst', '')
    except ImportError:
        raise IntakeError(
            "DanacoOCR nie jest dostępny (brak pytesseract/Pillow/pdf2image). "
            "Zainstaluj: pip install pytesseract Pillow pdf2image + apt: tesseract-ocr-pol"
        )


def _ekstraktuj_tekst_obraz(plik: Path) -> str:
    """Wyciąga tekst z obrazu przez OCR."""
    try:
        import sys
        tools_root = plik.parent
        for _ in range(6):
            kand_ocr = tools_root / 'danaco-tools' / 'danaco-ocr'
            if kand_ocr.exists():
                sys.path.insert(0, str(kand_ocr))
                break
            tools_root = tools_root.parent
        
        from ocr import ocr_obraz
        wynik = ocr_obraz(str(plik), jezyk='pol', ocen_ufnosc=False)
        return wynik.get('tekst', '')
    except ImportError:
        raise IntakeError(
            "DanacoOCR nie jest dostępny. "
            "Zainstaluj: pip install pytesseract Pillow + apt: tesseract-ocr-pol"
        )


def _ekstraktuj_tekst_plain(plik: Path) -> str:
    """Bezpośredni odczyt pliku tekstowego."""
    try:
        return plik.read_text(encoding='utf-8')
    except UnicodeDecodeError:
        return plik.read_text(encoding='latin-2', errors='replace')


# ───────────────────────────────────────────────────────────────────────────
# Heurystyki wyciągania kluczowych pól z tekstu
# ───────────────────────────────────────────────────────────────────────────

_RE_SYGNATURA = _re.compile(r'(?:[IVX]+\s+)?[A-ZŻŚĆ]{1,4}\s*[a-zżśń]{0,3}\s*\d+/\d{2,4}')
_RE_DATA = _re.compile(r'\b(\d{1,2})[\s./-](\d{1,2}|[a-ząćęłńóśźż]+)[\s./-](\d{4})\b')
_RE_ART = _re.compile(r'\bart\.?\s*\d+[a-z]?(?:\s*§\s*\d+[a-z]?)?(?:\s*pkt\s*\d+)?(?:\s*lit\.?\s*[a-z])?', _re.IGNORECASE)


def _heurystyka_streszczenia(tekst: str, max_chars: int = 500) -> str:
    """Pierwszy spójny fragment tekstu jako streszczenie."""
    czysty = ' '.join(tekst.split())
    if len(czysty) <= max_chars:
        return czysty
    return czysty[:max_chars].rsplit(' ', 1)[0] + '...'


def _heurystyka_kluczowych_faktow(tekst: str, max_faktow: int = 5) -> list[str]:
    """
    Wyciąga kluczowe fakty heurystycznie:
    - Zdania zawierające sygnaturę
    - Zdania zawierające datę
    - Zdania zawierające 'art. XX'
    """
    fakty = []
    zdania = _re.split(r'(?<=[.!?])\s+', tekst)
    
    for zdanie in zdania[:200]:  # ogranicz analizę
        zdanie = ' '.join(zdanie.split())
        if len(zdanie) < 30 or len(zdanie) > 400:
            continue
        if (_RE_SYGNATURA.search(zdanie) or 
            _RE_DATA.search(zdanie) or 
            _RE_ART.search(zdanie)):
            fakty.append(zdanie)
            if len(fakty) >= max_faktow:
                break
    
    if not fakty:
        # Fallback: pierwsze sensowne zdanie
        for zdanie in zdania:
            zdanie = ' '.join(zdanie.split())
            if 50 <= len(zdanie) <= 400:
                fakty.append(zdanie)
                break
    
    return fakty


# ───────────────────────────────────────────────────────────────────────────
# Główne API
# ───────────────────────────────────────────────────────────────────────────

def przygotuj_dokument(
    plik: str | Path,
    doc_id: Optional[str] = None,
    nazwa: Optional[str] = None,
    rola: str = 'TŁO',
    potencjal_procesowy: str = 'średni',
    auto_streszczenie: bool = True,
) -> dict:
    """
    Przygotowuje rekord dokumentu dla DanacoCompas.
    
    Argumenty:
        plik:                ścieżka do pliku (PDF, obraz, tekst)
        doc_id:              identyfikator (np. 'D-01'); auto-generowany gdy None
        nazwa:               nazwa wyświetlana; auto z nazwy pliku gdy None
        rola:                'RDZEŃ' | 'TŁO' | 'POMOCNICZE'
        potencjal_procesowy: 'wysoki' | 'średni' | 'niski'
        auto_streszczenie:   czy wyciągnąć kluczowe fakty heurystycznie
    
    Zwraca rekord:
        {
            'doc_id': 'D-01',
            'nazwa': '...',
            'data': '2024-12-15',           # YYYY-MM-DD lub None
            'strona': 1,
            'rola': 'TŁO',
            'kluczowe_fakty': [...],
            'potencjal_procesowy': 'średni',
            '_intake': {
                'plik': '/path',
                'rodzaj': 'pdf_natywny',
                'rozmiar_tekstu': 12345,
                'wymaga_recznej_weryfikacji': True
            }
        }
    
    Pole '_intake' to metadane techniczne — operator może je usunąć po weryfikacji.
    """
    p = Path(plik)
    rodzaj = wykryj_rodzaj(p)
    
    # Ekstrakcja tekstu
    tekst = ''
    blad_ekstrakcji = None
    try:
        if rodzaj == 'pdf_natywny':
            tekst = _ekstraktuj_tekst_pdf_natywny(p)
        elif rodzaj == 'pdf_skanowany':
            tekst = _ekstraktuj_tekst_pdf_skanowany(p)
        elif rodzaj == 'obraz':
            tekst = _ekstraktuj_tekst_obraz(p)
        elif rodzaj == 'tekst':
            tekst = _ekstraktuj_tekst_plain(p)
        else:
            blad_ekstrakcji = f"Nieobsługiwany rodzaj pliku: {rodzaj} (rozszerzenie {p.suffix})"
    except IntakeError as e:
        blad_ekstrakcji = str(e)
    except Exception as e:
        blad_ekstrakcji = f"Nieoczekiwany błąd ekstrakcji: {type(e).__name__}: {e}"
    
    # Heurystyki na ekstraktowanym tekście
    kluczowe_fakty = []
    if auto_streszczenie and tekst and tekst.strip():
        kluczowe_fakty = _heurystyka_kluczowych_faktow(tekst)
    fakty_wyekstrahowane = bool(kluczowe_fakty)

    if not kluczowe_fakty:
        kluczowe_fakty = [
            f"Dokument {p.name} ({rodzaj}). Operator zobowiązany uzupełnić "
            f"kluczowe fakty po weryfikacji treści."
        ]
    
    # Próba wyciągnięcia daty
    data_dokumentu = None
    if tekst:
        m = _RE_DATA.search(tekst[:2000])
        if m:
            try:
                dzien, miesiac, rok = m.groups()
                miesiace = {
                    'stycznia': 1, 'lutego': 2, 'marca': 3, 'kwietnia': 4,
                    'maja': 5, 'czerwca': 6, 'lipca': 7, 'sierpnia': 8,
                    'września': 9, 'października': 10, 'listopada': 11, 'grudnia': 12,
                }
                if miesiac.isdigit():
                    miesiac_n = int(miesiac)
                else:
                    miesiac_n = miesiace.get(miesiac.lower())
                if miesiac_n:
                    data_dokumentu = f"{int(rok):04d}-{miesiac_n:02d}-{int(dzien):02d}"
            except (ValueError, AttributeError):
                pass
    
    rekord = {
        'doc_id': doc_id or f'D-{zlib.crc32(str(p).encode("utf-8")) % 100:02d}',
        'nazwa': nazwa or p.stem,
        'data': data_dokumentu,
        'strona': 1,
        'rola': rola,
        'kluczowe_fakty': kluczowe_fakty,
        'potencjal_procesowy': potencjal_procesowy,
        '_intake': {
            'plik': str(p),
            'rodzaj': rodzaj,
            'rozmiar_tekstu': len(tekst) if tekst else 0,
            'wymaga_recznej_weryfikacji': bool(blad_ekstrakcji or not fakty_wyekstrahowane
                                               or not (tekst or '').strip()),
            'fakty_wyekstrahowane': fakty_wyekstrahowane,
            'blad_ekstrakcji': blad_ekstrakcji,
            'data_intake': _dt.datetime.now().isoformat(timespec='seconds'),
        },
    }
    
    return rekord


def przygotuj_inwentarz(
    katalog: str | Path,
    rekursywnie: bool = False,
    sortuj: bool = True,
) -> list[dict]:
    """
    Skanuje katalog i przygotowuje rekordy dla wszystkich obsługiwanych plików.
    
    Argumenty:
        katalog:     ścieżka do katalogu z aktami
        rekursywnie: czy przeszukiwać podkatalogi
        sortuj:      czy sortować po nazwie pliku
    
    Zwraca:
        Lista rekordów dokumentów z auto-przypisanym doc_id 'D-01', 'D-02', ...
        
        Pierwszy plik dostaje rolę 'RDZEŃ', pozostałe 'TŁO' (operator
        powinien przejrzeć i poprawić ręcznie).
    """
    k = Path(katalog)
    if not k.is_dir():
        raise IntakeError(f"Katalog nie istnieje: {katalog}")
    
    obslugiwane = {'.pdf'} | ROZSZERZENIA_OBRAZOW | ROZSZERZENIA_TEKSTU
    pattern = '**/*' if rekursywnie else '*'
    pliki = [p for p in k.glob(pattern) if p.is_file() and p.suffix.lower() in obslugiwane]
    
    if sortuj:
        pliki.sort(key=lambda p: p.name)
    
    rekordy = []
    for i, plik in enumerate(pliki, start=1):
        rola = 'RDZEŃ' if i == 1 else 'TŁO'
        try:
            rekord = przygotuj_dokument(
                plik=plik,
                doc_id=f'D-{i:02d}',
                rola=rola,
            )
            rekordy.append(rekord)
        except Exception as e:
            # Nie crashujemy całego inwentarza przez jeden problematyczny plik
            rekordy.append({
                'doc_id': f'D-{i:02d}',
                'nazwa': plik.stem,
                'data': None,
                'strona': 1,
                'rola': rola,
                'kluczowe_fakty': [f"BŁĄD INTAKE: {type(e).__name__}: {e}"],
                'potencjal_procesowy': 'średni',
                '_intake': {
                    'plik': str(plik),
                    'rodzaj': 'inny',
                    'wymaga_recznej_weryfikacji': True,
                    'blad_ekstrakcji': f"{type(e).__name__}: {e}",
                },
            })
    
    return rekordy


# ───────────────────────────────────────────────────────────────────────────
# CLI
# ───────────────────────────────────────────────────────────────────────────

def _cli():
    import argparse
    import json
    import sys
    
    p = argparse.ArgumentParser(
        description="DanacoIntake — auto-przygotowanie dokumentów dla DanacoCompas"
    )
    sub = p.add_subparsers(dest='cmd', required=True)
    
    p1 = sub.add_parser('plik', help='Przetwórz pojedynczy plik')
    p1.add_argument('plik')
    p1.add_argument('--doc-id', help="Identyfikator dokumentu (np. D-01)")
    p1.add_argument('--rola', default='TŁO', choices=['RDZEŃ', 'TŁO', 'POMOCNICZE'])
    p1.add_argument('--potencjal', default='średni', dest='potencjal_procesowy')
    
    p2 = sub.add_parser('katalog', help='Przeskanuj katalog')
    p2.add_argument('katalog')
    p2.add_argument('--rekursywnie', action='store_true')
    p2.add_argument('--output', '-o', help='Zapisz wynik do JSON')
    
    p3 = sub.add_parser('rodzaj', help='Wykryj rodzaj pliku (bez ekstrakcji)')
    p3.add_argument('plik')
    
    args = p.parse_args()
    
    try:
        if args.cmd == 'plik':
            wynik = przygotuj_dokument(
                args.plik,
                doc_id=args.doc_id,
                rola=args.rola,
                potencjal_procesowy=args.potencjal_procesowy,
            )
            print(json.dumps(wynik, ensure_ascii=False, indent=2))
        
        elif args.cmd == 'katalog':
            rekordy = przygotuj_inwentarz(args.katalog, rekursywnie=args.rekursywnie)
            output = json.dumps(rekordy, ensure_ascii=False, indent=2)
            if args.output:
                Path(args.output).write_text(output, encoding='utf-8')
                print(f"✓ Zapisano {len(rekordy)} rekordów do {args.output}")
            else:
                print(output)
        
        elif args.cmd == 'rodzaj':
            print(wykryj_rodzaj(args.plik))
    
    except IntakeError as e:
        print(f"✗ DanacoIntake: {e}", file=sys.stderr)
        sys.exit(2)


if __name__ == '__main__':
    _cli()
