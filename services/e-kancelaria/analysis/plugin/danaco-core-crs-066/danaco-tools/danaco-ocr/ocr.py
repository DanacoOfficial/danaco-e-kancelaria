#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoOCR — OCR dla skanowanych akt sądowych (Tesseract + pol).

Przetwarza:
- pojedyncze obrazy (JPG/PNG/TIFF)
- skanowane PDF (per strona)
- całe foldery skanów

Używa Tesseract z modelem `pol` (polski). Obsługuje preprocessing
(grayscale, threshold) dla typowych skanów akt.

API:
    from danaco_ocr.ocr import ocr_obraz, ocr_pdf_skanowany
    
    # Pojedynczy obraz
    tekst = ocr_obraz('skan.jpg', jezyk='pol')
    
    # Skanowany PDF (rozdziela na strony, OCR per strona)
    wynik = ocr_pdf_skanowany('akta_skan.pdf')
    # → {liczba_stron: 45, strony: [{numer, tekst, ufnosc}, ...]}

Wymagania (już zainstalowane w środowisku Anthropic):
    - tesseract-ocr-pol (apt)
    - pytesseract (pip)
    - Pillow (pip)
    - pdf2image (pip) lub pdftoppm (apt) - do PDF
"""

import sys
from pathlib import Path
from typing import Optional


class OcrError(ValueError):
    """Błąd OCR."""
    pass


def _wczytaj_pytesseract():
    try:
        import pytesseract
        from PIL import Image
        return pytesseract, Image
    except ImportError as e:
        raise OcrError(
            f"Wymagane biblioteki: pytesseract + Pillow. "
            f"Zainstaluj: pip install pytesseract Pillow --break-system-packages. "
            f"Plus apt: tesseract-ocr-pol. Błąd: {e}"
        )


def _preprocessuj(obraz):
    """
    Preprocessing skanu — grayscale + threshold.
    Poprawia OCR dla typowych skanów polskich akt.
    """
    from PIL import Image, ImageEnhance, ImageFilter
    # Grayscale
    if obraz.mode != 'L':
        obraz = obraz.convert('L')
    # Lekkie wyostrzenie
    obraz = obraz.filter(ImageFilter.SHARPEN)
    # Zwiększenie kontrastu
    enh = ImageEnhance.Contrast(obraz)
    obraz = enh.enhance(1.5)
    return obraz


def ocr_obraz(sciezka, jezyk: str = 'pol', preprocessuj: bool = True,
               ocen_ufnosc: bool = False) -> dict:
    """
    OCR jednego obrazu.
    
    Args:
        sciezka: Ścieżka do pliku JPG/PNG/TIFF
        jezyk: Kod języka Tesseract (default 'pol')
        preprocessuj: Czy zastosować preprocessing (grayscale, sharpen, contrast)
        ocen_ufnosc: Czy obliczyć średnią ufność (wolniejsze)
    
    Returns:
        dict: {tekst, dlugosc, jezyk, sciezka, ufnosc?}
    """
    pytesseract, Image = _wczytaj_pytesseract()
    
    sciezka = Path(sciezka)
    if not sciezka.exists():
        raise OcrError(f"Plik nie istnieje: {sciezka}")
    
    obraz = Image.open(sciezka)
    if preprocessuj:
        obraz = _preprocessuj(obraz)
    
    tekst = pytesseract.image_to_string(obraz, lang=jezyk)
    
    wynik = {
        'sciezka': str(sciezka),
        'jezyk': jezyk,
        'tekst': tekst,
        'dlugosc': len(tekst.strip()),
        'preprocessing': preprocessuj,
    }
    
    if ocen_ufnosc:
        # Tesseract zwraca per-słowo confidence
        try:
            dane = pytesseract.image_to_data(obraz, lang=jezyk,
                                              output_type=pytesseract.Output.DICT)
            ufnosci = [c for c in dane.get('conf', []) if isinstance(c, (int, float)) and c >= 0]
            if ufnosci:
                wynik['ufnosc'] = round(sum(ufnosci) / len(ufnosci), 1)
                wynik['liczba_slow'] = len(ufnosci)
        except Exception:
            pass
    
    return wynik


def ocr_pdf_skanowany(sciezka, jezyk: str = 'pol', dpi: int = 300,
                       od_strony: int = 1, do_strony: Optional[int] = None) -> dict:
    """
    OCR skanowanego PDF.
    
    Strategia:
    1. Konwersja PDF → obrazy (per strona) przez pdf2image lub pdftoppm
    2. Preprocessing każdej strony
    3. OCR Tesseract dla każdej strony osobno
    
    Args:
        sciezka: Ścieżka do PDF
        jezyk: Tesseract language code
        dpi: Rozdzielczość konwersji (300 = standard akt)
        od_strony / do_strony: Zakres stron (1-indexed, do_strony None = ostatnia)
    
    Returns:
        dict: {liczba_stron, strony: [{numer, tekst, dlugosc}], lacznie_znakow}
    """
    sciezka = Path(sciezka)
    if not sciezka.exists():
        raise OcrError(f"PDF nie istnieje: {sciezka}")
    
    # Próba pdf2image, fallback do pdftoppm
    obrazy = []
    try:
        from pdf2image import convert_from_path
        obrazy = convert_from_path(str(sciezka), dpi=dpi,
                                     first_page=od_strony, last_page=do_strony)
    except ImportError:
        # Fallback: pdftoppm + Pillow
        import subprocess
        import tempfile
        from PIL import Image
        with tempfile.TemporaryDirectory() as tmp:
            cmd = ['pdftoppm', '-r', str(dpi), '-png',
                   '-f', str(od_strony)]
            if do_strony:
                cmd.extend(['-l', str(do_strony)])
            cmd.extend([str(sciezka), f'{tmp}/strona'])
            try:
                subprocess.run(cmd, check=True, capture_output=True)
                pliki = sorted(Path(tmp).glob('strona-*.png'))
                obrazy = [Image.open(p) for p in pliki]
            except (subprocess.CalledProcessError, FileNotFoundError):
                raise OcrError(
                    "Brak pdf2image ani pdftoppm. "
                    "Zainstaluj: pip install pdf2image --break-system-packages, "
                    "lub apt install poppler-utils"
                )
    
    pytesseract, _ = _wczytaj_pytesseract()
    strony = []
    lacznie_znakow = 0
    for i, obraz in enumerate(obrazy):
        numer = od_strony + i
        obraz_pp = _preprocessuj(obraz)
        tekst = pytesseract.image_to_string(obraz_pp, lang=jezyk)
        strony.append({
            'numer': numer,
            'tekst': tekst,
            'dlugosc': len(tekst.strip()),
        })
        lacznie_znakow += len(tekst.strip())
    
    return {
        'sciezka': str(sciezka),
        'jezyk': jezyk,
        'dpi': dpi,
        'liczba_stron': len(strony),
        'strony': strony,
        'lacznie_znakow': lacznie_znakow,
        'srednio_znakow_na_stronie': round(lacznie_znakow / len(strony)) if strony else 0,
    }


def ocr_folder(folder, wzorzec: str = '*.jpg', jezyk: str = 'pol') -> list[dict]:
    """
    Batch OCR — wszystkie obrazy z folderu.
    
    Args:
        folder: Ścieżka do folderu ze skanami
        wzorzec: Wzorzec glob (np. '*.jpg', '*.png', '*')
        jezyk: Język Tesseract
    
    Returns:
        Lista wyników ocr_obraz dla każdego pliku
    """
    folder = Path(folder)
    if not folder.is_dir():
        raise OcrError(f"Folder nie istnieje: {folder}")
    
    pliki = sorted(folder.glob(wzorzec))
    return [ocr_obraz(p, jezyk=jezyk) for p in pliki]


def cli():
    import argparse
    import json
    ap = argparse.ArgumentParser(
        description='DanacoOCR — OCR skanów polskich akt',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Przykłady:
  # OCR pojedynczego skanu
  python3 ocr.py --obraz skan.jpg
  
  # OCR skanowanego PDF (300 DPI)
  python3 ocr.py --pdf akta_skan.pdf
  
  # OCR PDF, tylko strony 5-10
  python3 ocr.py --pdf akta.pdf --od-strony 5 --do-strony 10
  
  # OCR z oceną ufności
  python3 ocr.py --obraz skan.jpg --ufnosc
  
  # Batch OCR folderu skanów
  python3 ocr.py --folder akta/ --wzorzec '*.png'
"""
    )
    ap.add_argument('--obraz', help='Plik obrazu (JPG/PNG/TIFF)')
    ap.add_argument('--pdf', help='Skanowany PDF')
    ap.add_argument('--folder', help='Folder ze skanami')
    ap.add_argument('--wzorzec', default='*.jpg', help='Wzorzec glob (folder)')
    ap.add_argument('--jezyk', default='pol', help='Język Tesseract (default pol)')
    ap.add_argument('--dpi', type=int, default=300, help='DPI konwersji PDF→obraz')
    ap.add_argument('--od-strony', type=int, default=1, dest='od_strony')
    ap.add_argument('--do-strony', type=int, default=None, dest='do_strony')
    ap.add_argument('--bez-preprocess', action='store_true', dest='bez_preprocess')
    ap.add_argument('--ufnosc', action='store_true', help='Obliczaj średnią ufność OCR')
    ap.add_argument('--tylko-tekst', action='store_true', help='Wypisz tylko sam tekst')
    ap.add_argument('--json', action='store_true')
    args = ap.parse_args()
    
    try:
        if args.obraz:
            wynik = ocr_obraz(args.obraz, jezyk=args.jezyk,
                               preprocessuj=not args.bez_preprocess,
                               ocen_ufnosc=args.ufnosc)
            if args.tylko_tekst:
                print(wynik['tekst'])
            elif args.json:
                print(json.dumps(wynik, ensure_ascii=False, indent=2))
            else:
                print(f"\n  Plik:        {wynik['sciezka']}")
                print(f"  Język:       {wynik['jezyk']}")
                print(f"  Długość:     {wynik['dlugosc']} znaków")
                if 'ufnosc' in wynik:
                    print(f"  Ufność:      {wynik['ufnosc']}% (na {wynik['liczba_slow']} słów)")
                print(f"\n--- TEKST ---\n{wynik['tekst'][:1000]}")
                if len(wynik['tekst']) > 1000:
                    print(f"... [{len(wynik['tekst']) - 1000} więcej znaków]")
            return 0
        
        if args.pdf:
            wynik = ocr_pdf_skanowany(args.pdf, jezyk=args.jezyk, dpi=args.dpi,
                                        od_strony=args.od_strony, do_strony=args.do_strony)
            if args.tylko_tekst:
                for s in wynik['strony']:
                    print(f"\n--- STRONA {s['numer']} ---\n{s['tekst']}")
            elif args.json:
                print(json.dumps(wynik, ensure_ascii=False, indent=2))
            else:
                print(f"\n  PDF:                 {wynik['sciezka']}")
                print(f"  Stron OCR:           {wynik['liczba_stron']}")
                print(f"  Łącznie znaków:      {wynik['lacznie_znakow']:,}")
                print(f"  Średnio na stronie:  {wynik['srednio_znakow_na_stronie']}")
                print(f"  DPI:                 {wynik['dpi']}")
                print(f"\n  Per strona:")
                for s in wynik['strony']:
                    print(f"    Strona {s['numer']:>3}: {s['dlugosc']:>5} znaków")
            return 0
        
        if args.folder:
            wyniki = ocr_folder(args.folder, wzorzec=args.wzorzec, jezyk=args.jezyk)
            print(f"\n  Folder:        {args.folder}")
            print(f"  Plików OCR:    {len(wyniki)}")
            print(f"  Łącznie znaków: {sum(w['dlugosc'] for w in wyniki):,}")
            for w in wyniki:
                print(f"    {Path(w['sciezka']).name}: {w['dlugosc']} znaków")
            return 0
        
        ap.print_help()
        return 1
    except OcrError as e:
        print(f"\n✗ {e}\n", file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(cli())
