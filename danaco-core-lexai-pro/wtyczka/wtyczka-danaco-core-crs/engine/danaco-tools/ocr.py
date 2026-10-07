#!/usr/bin/env python3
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

Wymagania:
    - tesseract-ocr-pol (systemowy model OCR) + pytesseract + Pillow (pip)
    - rasteryzacja PDF→obraz — JEDEN z backendów (łańcuch łagodnej degradacji):
        * pypdfium2 (pip)  — preferowany: PDFium wkompilowany w wheel, BEZ
                             zależności systemowych (Apache-2.0/BSD-3)
        * pdf2image (pip) + poppler — alternatywa
        * pdftoppm (poppler w PATH) — fallback CLI
"""

import sys
from pathlib import Path
from typing import Optional


class OcrError(ValueError):
    """Błąd OCR."""
    pass


# Znane lokalizacje binarki Tesseract poza PATH (typowa instalacja Windows).
# Nadpisanie: env TESSERACT_CMD.
_TESSERACT_KANDYDACI = (
    r"C:\Program Files\Tesseract-OCR\tesseract.exe",
    r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
)


def tesseract_bin() -> Optional[str]:
    """Ścieżka do binarki tesseract: env TESSERACT_CMD > PATH > znane lokalizacje."""
    import os
    import shutil
    env = os.environ.get("TESSERACT_CMD", "").strip()
    if env and Path(env).exists():
        return env
    w = shutil.which("tesseract")
    if w:
        return w
    for kandydat in _TESSERACT_KANDYDACI:
        if Path(kandydat).exists():
            return kandydat
    return None


def jezyki_tesseract() -> list:
    """Lista zainstalowanych modeli językowych Tesseract (best-effort; [] gdy
    nie da się ustalić). Pozwala `capabilities` wykryć brak modelu `pol`."""
    bin_ = tesseract_bin()
    if not bin_:
        return []
    import subprocess
    try:
        out = subprocess.run([bin_, "--list-langs"], capture_output=True,
                             text=True, timeout=10)
    except (OSError, subprocess.SubprocessError):
        return []
    linie = (out.stdout or "").splitlines()
    return [l.strip() for l in linie[1:] if l.strip()]   # 1. linia = nagłówek


def _wczytaj_pytesseract():
    try:
        import pytesseract
        from PIL import Image
    except ImportError as e:
        raise OcrError(
            f"Wymagane biblioteki: pytesseract + Pillow. "
            f"Zainstaluj: pip install pytesseract Pillow --break-system-packages. "
            f"Plus apt: tesseract-ocr-pol. Błąd: {e}"
        )
    # Binarka spoza PATH (typowo Windows): wskaż ją pytesseractowi jawnie —
    # bez tego wywołanie pada TesseractNotFoundError mimo zainstalowanego programu.
    bin_ = tesseract_bin()
    if bin_:
        pytesseract.pytesseract.tesseract_cmd = bin_
    return pytesseract, Image


def _preprocessuj(obraz):
    """
    Preprocessing skanu — grayscale + threshold.
    Poprawia OCR dla typowych skanów polskich akt.
    """
    from PIL import ImageEnhance, ImageFilter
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
    jezyk = _waliduj_jezyk(jezyk)
    pytesseract, Image = _wczytaj_pytesseract()

    sciezka = Path(sciezka)
    if not sciezka.exists():
        raise OcrError(f"Plik nie istnieje: {sciezka}")

    try:
        obraz = Image.open(sciezka)
        obraz.load()                       # wymuś dekodowanie tu (bomba → wyjątek teraz)
    except Image.DecompressionBombError as e:
        raise OcrError(f"Obraz odrzucony — możliwa bomba dekompresji: {e}")
    _sprawdz_rozmiar_obrazu(obraz)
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


# ── rasteryzacja PDF→obraz (łańcuch backendów) ─────────────────────────────────
# Limit obronny DPI: chroni RAM/CPU przy skanach o absurdalnej rozdzielczości
# (decompression bomb / wyczerpanie zasobów — por. przegląd kodu, H5).
_DPI_MIN, _DPI_MAKS = 72, 600


def _normalizuj_dpi(dpi) -> int:
    try:
        dpi = int(dpi)
    except (TypeError, ValueError):
        dpi = 300
    return max(_DPI_MIN, min(dpi, _DPI_MAKS))


# Limity obronne na NIEZAUFANYCH plikach (H5): pikseli/obraz (decompression bomb)
# i stron/PDF (zalewanie OCR). Bramkujemy PRZED kosztownym OCR/renderem.
_MAKS_PIKSELI = 64_000_000          # ~64 Mpx (zapas na duże skany A3/600 DPI)
_MAKS_STRON_OCR = 2000              # górny limit stron jednego PDF do OCR


def _waliduj_jezyk(jezyk: str) -> str:
    """Dozwolone wyłącznie kody Tesseract postaci 'pol' / 'pol+eng' (trzyliterowe
    kody łączone '+'). Blokuje przemyt opcji/ścieżek do argv tesseracta."""
    import re as _re
    j = (jezyk or "").strip()
    if not _re.fullmatch(r"[a-z]{3}(\+[a-z]{3})*", j):
        raise OcrError(
            f"Niedozwolony kod języka OCR: {jezyk!r}. Format Tesseract: "
            f"'pol' albo 'pol+eng' (trzyliterowe kody łączone '+').")
    return j


def _sprawdz_rozmiar_obrazu(obraz) -> None:
    """Odrzuca obraz przekraczający limit pikseli (decompression bomb, H5)."""
    w, h = getattr(obraz, "size", (0, 0))
    if w * h > _MAKS_PIKSELI:
        raise OcrError(
            f"Obraz {w}×{h} px przekracza limit {_MAKS_PIKSELI:,} px "
            f"(ochrona pamięci). Zmniejsz rozdzielczość skanu.")


def raster_backends() -> dict:
    """Dostępne backendy rasteryzacji PDF→obraz (kontrakt łagodnej degradacji).

    - pypdfium2: PDFium wkompilowany w wheel — BEZ zależności systemowych (preferowany);
    - pdf2image: wymaga systemowego poppler (pdfinfo/pdftoppm);
    - pdftoppm:  binarka poppler w PATH (fallback CLI).
    """
    import importlib.util
    import shutil
    return {
        "pypdfium2": importlib.util.find_spec("pypdfium2") is not None,
        "pdf2image": importlib.util.find_spec("pdf2image") is not None,
        "pdftoppm": shutil.which("pdftoppm") is not None,
    }


def raster_dostepny() -> bool:
    """Czy choć jeden backend rasteryzacji jest dostępny."""
    return any(raster_backends().values())


def _rasteryzuj_pdf(sciezka: Path, dpi: int, od_strony: int,
                    do_strony: Optional[int]):
    """PDF → (lista obrazów PIL, nazwa_backendu). Łańcuch wg przenośności:
    pypdfium2 (bez binariów) → pdf2image (poppler) → pdftoppm (CLI). Brak danego
    backendu nie przerywa — przechodzi do następnego; dopiero brak WSZYSTKICH
    rzuca OcrError z instrukcją instalacji (nigdy nie udaje pustego wyniku)."""
    # 1) pypdfium2 — preferowany: PDFium w wheel, zero zależności systemowych.
    try:
        import pypdfium2 as pdfium
    except ImportError:
        pdfium = None
    if pdfium is not None:
        doc = pdfium.PdfDocument(str(sciezka))
        try:
            n = len(doc)
            pierwsza = max(1, int(od_strony))
            ostatnia = n if do_strony is None else min(int(do_strony), n)
            ostatnia = min(ostatnia, pierwsza - 1 + _MAKS_STRON_OCR)  # H5: limit stron
            skala = dpi / 72.0
            obrazy = [doc[i].render(scale=skala).to_pil()
                      for i in range(pierwsza - 1, ostatnia)]
            return obrazy, "pypdfium2"
        finally:
            doc.close()
    # 2) pdf2image — wymaga poppler; ImportError albo brak binarki → następny backend.
    try:
        from pdf2image import convert_from_path
        return (convert_from_path(str(sciezka), dpi=dpi,
                                  first_page=od_strony, last_page=do_strony),
                "pdf2image")
    except ImportError:
        pass
    except Exception:
        # pdf2image jest, ale brak poppler (PDFInfoNotInstalledError itp.) — degraduj dalej
        pass
    # 3) pdftoppm — binarka poppler w PATH. Obrazy kopiujemy do RAM PRZED usunięciem
    #    katalogu tymczasowego (Image.open jest leniwy — bez .copy() padał po wyjściu).
    import shutil
    if shutil.which("pdftoppm"):
        import subprocess
        import tempfile
        from PIL import Image
        with tempfile.TemporaryDirectory() as tmp:
            cmd = ["pdftoppm", "-r", str(dpi), "-png", "-f", str(od_strony)]
            if do_strony:
                cmd += ["-l", str(do_strony)]
            cmd += [str(sciezka), f"{tmp}/strona"]
            try:
                subprocess.run(cmd, check=True, capture_output=True, timeout=600)
                pliki = sorted(Path(tmp).glob("strona-*.png"))
                return [Image.open(p).copy() for p in pliki], "pdftoppm"
            except (subprocess.CalledProcessError, FileNotFoundError,
                    subprocess.TimeoutExpired):
                pass
    raise OcrError(
        "Brak backendu rasteryzacji PDF→obraz. Zainstaluj JEDEN z:\n"
        "  * pip install pypdfium2   (zalecane — bez zależności systemowych)\n"
        "  * pip install pdf2image + poppler (apt install poppler-utils / poppler w PATH)\n"
        "  * poppler-utils (binarka pdftoppm w PATH)\n"
        "Kontrola dostępności: tools.capabilities (klucz raster_pdf)."
    )


def ocr_pdf_skanowany(sciezka, jezyk: str = 'pol', dpi: int = 300,
                       od_strony: int = 1, do_strony: Optional[int] = None) -> dict:
    """
    OCR skanowanego PDF.
    
    Strategia:
    1. Konwersja PDF → obrazy (per strona) — łańcuch backendów (pypdfium2 → pdf2image → pdftoppm)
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
    jezyk = _waliduj_jezyk(jezyk)
    sciezka = Path(sciezka)
    if not sciezka.exists():
        raise OcrError(f"PDF nie istnieje: {sciezka}")
    
    dpi = _normalizuj_dpi(dpi)
    obrazy, backend = _rasteryzuj_pdf(sciezka, dpi, od_strony, do_strony)
    if len(obrazy) > _MAKS_STRON_OCR:
        raise OcrError(
            f"PDF ma {len(obrazy)} stron do OCR — przekracza limit {_MAKS_STRON_OCR}. "
            f"Zaw zakres parametrami od_strony/do_strony.")

    pytesseract, _ = _wczytaj_pytesseract()
    strony = []
    lacznie_znakow = 0
    for i, obraz in enumerate(obrazy):
        numer = od_strony + i
        _sprawdz_rozmiar_obrazu(obraz)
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
        'backend_raster': backend,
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
                print("\n  Per strona:")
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
