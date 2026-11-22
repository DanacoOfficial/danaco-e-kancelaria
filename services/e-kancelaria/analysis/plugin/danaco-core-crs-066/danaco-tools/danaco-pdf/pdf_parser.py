#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoPDF — parser PDF z aktami sądowymi.

Obsługuje:
- ekstrakcję tekstu z PDF natywnych (pdfplumber)
- ekstrakcję metadanych (autor, data, liczba stron)
- detekcję czy PDF jest skanowany czy natywny (potrzebny OCR)
- ekstrakcję tabel z dokumentów (np. tabela rozliczeń, lista załączników)
- coverage report — które strony mają tekst, które są skanami

API:
    from danaco_pdf.pdf_parser import analizuj_pdf, ekstraktuj_tekst, ekstraktuj_strony
    
    # Pełna analiza
    raport = analizuj_pdf('akta.pdf')
    # → {liczba_stron: 45, tekst_natywny: True, ocr_potrzebny: False,
    #    autor: '...', data_utworzenia: '2026-01-15', tabele: 3}
    
    # Tylko tekst
    tekst = ekstraktuj_tekst('akta.pdf')
    
    # Per strona z metadanymi
    strony = ekstraktuj_strony('akta.pdf')
    # → [{numer: 1, tekst: '...', tabele: [], ma_tekst: True}, ...]
"""

import sys
from pathlib import Path
from typing import Optional


class PdfError(ValueError):
    """Błąd parsowania PDF."""
    pass


def _wczytaj_pdf(sciezka):
    """Lazy import pdfplumber tylko gdy potrzebne."""
    try:
        import pdfplumber
    except ImportError:
        raise PdfError(
            "Wymagana biblioteka pdfplumber. "
            "Zainstaluj: pip install pdfplumber --break-system-packages"
        )
    
    sciezka = Path(sciezka)
    if not sciezka.exists():
        raise PdfError(f"Plik PDF nie istnieje: {sciezka}")
    if not sciezka.suffix.lower() == '.pdf':
        raise PdfError(f"Plik nie jest PDF: {sciezka}")
    
    return pdfplumber.open(sciezka), sciezka


def analizuj_pdf(sciezka, prog_pustej_strony: int = 50) -> dict:
    """
    Pełna analiza PDF — metadane + coverage tekstu.
    
    Args:
        sciezka: Ścieżka do PDF
        prog_pustej_strony: Minimalna liczba znaków żeby uznać stronę
                            za "ma tekst" (nie skan)
    
    Returns:
        dict: {liczba_stron, tekst_natywny, ocr_potrzebny, strony_z_tekstem,
               strony_bez_tekstu, autor, data_utworzenia, producent, tytul,
               liczba_tabel}
    """
    pdf, p = _wczytaj_pdf(sciezka)
    try:
        n = len(pdf.pages)
        meta = pdf.metadata or {}
        
        strony_z_tekstem = []
        strony_bez_tekstu = []
        liczba_tabel = 0
        
        for i, strona in enumerate(pdf.pages, 1):
            try:
                tekst = strona.extract_text() or ''
                tabele = strona.extract_tables() or []
                liczba_tabel += len(tabele)
                if len(tekst.strip()) >= prog_pustej_strony:
                    strony_z_tekstem.append(i)
                else:
                    strony_bez_tekstu.append(i)
            except Exception:
                strony_bez_tekstu.append(i)
        
        ocr_potrzebny = len(strony_bez_tekstu) > n * 0.5  # >50% bez tekstu = skan
        
        return {
            'sciezka': str(p),
            'rozmiar_kb': round(p.stat().st_size / 1024, 1),
            'liczba_stron': n,
            'strony_z_tekstem': strony_z_tekstem,
            'liczba_stron_z_tekstem': len(strony_z_tekstem),
            'strony_bez_tekstu': strony_bez_tekstu,
            'liczba_stron_bez_tekstu': len(strony_bez_tekstu),
            'tekst_natywny': len(strony_z_tekstem) > n * 0.5,
            'ocr_potrzebny': ocr_potrzebny,
            'liczba_tabel': liczba_tabel,
            'tytul': meta.get('Title', ''),
            'autor': meta.get('Author', ''),
            'producent': meta.get('Producer', ''),
            'tworca': meta.get('Creator', ''),
            'data_utworzenia': str(meta.get('CreationDate', ''))[:30],
            'data_modyfikacji': str(meta.get('ModDate', ''))[:30],
        }
    finally:
        pdf.close()


def ekstraktuj_tekst(sciezka, separator_stron: str = '\n\n--- STRONA {n} ---\n\n') -> str:
    """
    Wyciąga cały tekst z PDF z separatorami stron.
    
    Args:
        sciezka: Ścieżka do PDF
        separator_stron: Format separatora (placeholder {n} = numer strony)
    
    Returns:
        Pełny tekst z PDF
    """
    pdf, _ = _wczytaj_pdf(sciezka)
    try:
        czesci = []
        for i, strona in enumerate(pdf.pages, 1):
            tekst = strona.extract_text() or ''
            if tekst.strip():
                czesci.append(separator_stron.format(n=i) + tekst)
        return ''.join(czesci)
    finally:
        pdf.close()


def ekstraktuj_strony(sciezka, ze_strony: int = 1, do_strony: Optional[int] = None) -> list[dict]:
    """
    Per-strona ekstrakcja z metadanymi.
    
    Args:
        sciezka: Ścieżka do PDF
        ze_strony: Pierwsza strona (1-indexed)
        do_strony: Ostatnia strona (None = ostatnia w PDF)
    
    Returns:
        Lista dictów: {numer, tekst, ma_tekst, dlugosc_tekstu, tabele, liczba_tabel}
    """
    pdf, _ = _wczytaj_pdf(sciezka)
    try:
        strony = pdf.pages[ze_strony - 1: do_strony]
        wynik = []
        for offset, strona in enumerate(strony):
            numer = ze_strony + offset
            tekst = strona.extract_text() or ''
            tabele = strona.extract_tables() or []
            wynik.append({
                'numer': numer,
                'tekst': tekst,
                'dlugosc_tekstu': len(tekst.strip()),
                'ma_tekst': len(tekst.strip()) >= 50,
                'tabele': tabele,
                'liczba_tabel': len(tabele),
            })
        return wynik
    finally:
        pdf.close()


def ekstraktuj_tabele(sciezka) -> list[dict]:
    """
    Wyciąga wszystkie tabele z PDF.
    
    Returns:
        Lista dictów: {strona, indeks_tabeli, wiersze, kolumn}
    """
    pdf, _ = _wczytaj_pdf(sciezka)
    try:
        wszystkie = []
        for i, strona in enumerate(pdf.pages, 1):
            tabele = strona.extract_tables() or []
            for j, tabela in enumerate(tabele, 1):
                if not tabela:
                    continue
                wszystkie.append({
                    'strona': i,
                    'indeks_tabeli': j,
                    'wiersze': tabela,
                    'liczba_wierszy': len(tabela),
                    'liczba_kolumn': len(tabela[0]) if tabela else 0,
                })
        return wszystkie
    finally:
        pdf.close()


def cli():
    import argparse
    import json
    ap = argparse.ArgumentParser(description='DanacoPDF — parser akt sądowych')
    ap.add_argument('plik', help='Plik PDF do analizy')
    ap.add_argument('--analiza', action='store_true', help='Pełna analiza (default)')
    ap.add_argument('--tekst', action='store_true', help='Wyciągnij cały tekst')
    ap.add_argument('--strony', help='Zakres stron, np. "1-5" lub "3"')
    ap.add_argument('--tabele', action='store_true', help='Wyciągnij tabele')
    ap.add_argument('--json', action='store_true', help='JSON output')
    args = ap.parse_args()
    
    try:
        if args.tekst:
            print(ekstraktuj_tekst(args.plik))
            return 0
        
        if args.strony:
            if '-' in args.strony:
                ze, do = args.strony.split('-')
                ze, do = int(ze), int(do)
            else:
                ze = do = int(args.strony)
            wynik = ekstraktuj_strony(args.plik, ze, do)
            if args.json:
                print(json.dumps(wynik, ensure_ascii=False, indent=2))
            else:
                for s in wynik:
                    print(f"\n=== STRONA {s['numer']} ({s['dlugosc_tekstu']} znaków) ===")
                    print(s['tekst'][:500])
            return 0
        
        if args.tabele:
            tabele = ekstraktuj_tabele(args.plik)
            if args.json:
                print(json.dumps(tabele, ensure_ascii=False, indent=2))
            else:
                print(f"\nZnaleziono {len(tabele)} tabel:")
                for t in tabele:
                    print(f"  Strona {t['strona']}: {t['liczba_wierszy']} wierszy × {t['liczba_kolumn']} kolumn")
            return 0
        
        # Default: analiza
        wynik = analizuj_pdf(args.plik)
        if args.json:
            print(json.dumps(wynik, ensure_ascii=False, indent=2, default=str))
        else:
            print(f"\n  Plik:               {wynik['sciezka']}")
            print(f"  Rozmiar:            {wynik['rozmiar_kb']} KB")
            print(f"  Liczba stron:       {wynik['liczba_stron']}")
            print(f"  Stron z tekstem:    {wynik['liczba_stron_z_tekstem']} / {wynik['liczba_stron']}")
            print(f"  Stron bez tekstu:   {wynik['liczba_stron_bez_tekstu']}")
            print(f"  Tekst natywny:      {'Tak' if wynik['tekst_natywny'] else 'Nie'}")
            print(f"  OCR potrzebny:      {'Tak (>50% stron to skany)' if wynik['ocr_potrzebny'] else 'Nie'}")
            print(f"  Tabele:             {wynik['liczba_tabel']}")
            if wynik.get('autor'):
                print(f"  Autor:              {wynik['autor']}")
            if wynik.get('tytul'):
                print(f"  Tytuł:              {wynik['tytul']}")
            if wynik.get('data_utworzenia'):
                print(f"  Utworzono:          {wynik['data_utworzenia']}")
            print()
        return 0
    except PdfError as e:
        print(f"\n✗ {e}\n", file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(cli())
