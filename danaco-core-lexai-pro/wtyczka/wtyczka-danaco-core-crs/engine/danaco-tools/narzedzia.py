#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoTools — fasada narzedzi wykonawczych (Danaco Core CRS)
==============================================================

Cienka, jednolita warstwa nad modulami OCR / PDF / DOCX + narzedzia wlasne
(hash, diff, sklad DOCX->PDF). Serwer MCP wola te funkcje jako narzedzia tools_*.
Kazde narzedzie ma odrebny plik INSTRUKCJA_<narzedzie>.md.
"""
from __future__ import annotations

import difflib
import hashlib
import subprocess
import sys
from pathlib import Path

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU))


class ToolsError(Exception):
    pass


# ── PDF (natywny) ──
def pdf_analiza(sciezka: str, prog_pustej_strony: int = 50) -> dict:
    """Analiza PDF: liczba stron, czy natywny/skan, metadane, liczba tabel."""
    import pdf_parser
    return pdf_parser.analizuj_pdf(sciezka, prog_pustej_strony=prog_pustej_strony)


def pdf_tekst(sciezka: str, separator_stron: str = "\n\n--- STRONA {n} ---\n\n") -> str:
    """Ekstrakcja tekstu z PDF natywnego (per strona, z separatorami)."""
    import pdf_parser
    return pdf_parser.ekstraktuj_tekst(sciezka, separator_stron=separator_stron)


def pdf_tabele(sciezka: str) -> list:
    """Ekstrakcja tabel z PDF (np. wykaz rozliczen, lista zalacznikow)."""
    import pdf_parser
    return pdf_parser.ekstraktuj_tabele(sciezka)


# ── OCR (skan) ──
def ocr_pdf(sciezka: str, jezyk: str = "pol", dpi: int = 300,
            od_strony: int = 1, do_strony: int | None = None) -> dict:
    """OCR skanowanego PDF (per strona) modelem `pol`."""
    import ocr
    return ocr.ocr_pdf_skanowany(sciezka, jezyk=jezyk, dpi=dpi,
                                  od_strony=od_strony, do_strony=do_strony)


def ocr_obraz(sciezka: str, jezyk: str = "pol", preprocessuj: bool = True,
              ocen_ufnosc: bool = False) -> dict:
    """OCR pojedynczego obrazu (JPG/PNG/TIFF). Zwraca {tekst, dlugosc, jezyk, sciezka, ...}."""
    import ocr
    return ocr.ocr_obraz(sciezka, jezyk=jezyk, preprocessuj=preprocessuj,
                          ocen_ufnosc=ocen_ufnosc)


# ── DOCX -> PDF (lancuch silnikow: LibreOffice 1:1 -> docx2pdf -> blad degradacji) ──
def docx_na_pdf(sciezka_docx: str, katalog_wyj: str | None = None) -> str:
    """Sklada DOCX -> PDF. Lancuch silnikow wg wiernosci i przenosnosci:
    LibreOffice headless (sklad 1:1 — preferowany) -> docx2pdf (MS Word, gdy obecny)
    -> jawny blad degradacji. Zwraca sciezke PDF.

    Wejscie musi byc .docx (obrona w glebi — por. walidacja serwera, H6)."""
    docx = Path(sciezka_docx)
    if not docx.exists():
        raise ToolsError(f"Brak pliku DOCX: {docx}")
    if docx.suffix.lower() != ".docx":
        raise ToolsError(f"Wejscie nie jest plikiem .docx: {docx.name}")
    # Katalog wyjsciowy: domyslnie katalog DOCX. Gdy podany — musi byc katalogiem
    # (nie istniejacym plikiem) i bez bajtu NUL; PDF powstaje wylacznie jako
    # <stem>.pdf w tym katalogu, bez nadpisywania dowolnej sciezki (H6).
    if katalog_wyj:
        if "\x00" in str(katalog_wyj):
            raise ToolsError("Niedozwolony katalog wyjsciowy (znak NUL).")
        out = Path(katalog_wyj)
        if out.exists() and not out.is_dir():
            raise ToolsError(f"Katalog wyjsciowy nie jest katalogiem: {out}")
    else:
        out = docx.parent
    out.mkdir(parents=True, exist_ok=True)
    pdf = out / (docx.stem + ".pdf")

    # 1) LibreOffice — sklad 1:1. Izolowany profil per render: rownolegle rendery
    #    nie walcza o jeden katalog profilu (bez tego drugi soffice cicho nie startuje).
    soffice = soffice_bin()
    if soffice:
        import tempfile
        try:
            with tempfile.TemporaryDirectory(prefix="danaco_lo_") as profil:
                subprocess.run(
                    [soffice, f"-env:UserInstallation={Path(profil).as_uri()}",
                     "--headless", "--convert-to", "pdf",
                     "--outdir", str(out), str(docx)],
                    check=True, capture_output=True, timeout=180)
        except (subprocess.TimeoutExpired, subprocess.CalledProcessError):
            pass
        # soffice przekroczyl czas, zwrocil kod bledu lub nie wyprodukowal PDF
        # — sprobuj fallbacku zamiast twardego bledu
        if pdf.exists():
            return str(pdf)

    # 2) docx2pdf — wymaga zainstalowanego MS Word (Windows/macOS). Licencja MIT.
    try:
        from docx2pdf import convert as _docx2pdf
    except ImportError:
        _docx2pdf = None
    if _docx2pdf is not None:
        try:
            _docx2pdf(str(docx), str(pdf))
            if pdf.exists():
                return str(pdf)
        except Exception:
            pass

    raise ToolsError(
        "Sklad DOCX->PDF niedostepny w tym srodowisku. Zainstaluj JEDEN z:\n"
        "  * LibreOffice (zalecane — sklad 1:1; ustaw SOFFICE_CMD jesli poza PATH),\n"
        "  * MS Word + pip install docx2pdf (Windows/macOS).\n"
        "Kontrola dostepnosci: tools.capabilities (klucz docx_pdf).")


# Znane lokalizacje LibreOffice poza PATH (typowe instalacje Windows/macOS/Linux).
# Na Windows soffice domyslnie NIE trafia do PATH — sama kontrola shutil.which
# dawala falszywie czerwony status mimo zainstalowanego pakietu (przyczyna
# libreoffice:false w capabilities). Nadpisanie: env SOFFICE_CMD / LIBREOFFICE_CMD.
_SOFFICE_KANDYDACI = (
    r"C:\Program Files\LibreOffice\program\soffice.exe",
    r"C:\Program Files (x86)\LibreOffice\program\soffice.exe",
    "/Applications/LibreOffice.app/Contents/MacOS/soffice",
    "/usr/bin/soffice",
    "/usr/bin/libreoffice",
    "/usr/lib/libreoffice/program/soffice",
    "/snap/bin/libreoffice",
)


def soffice_bin() -> str | None:
    """Sciezka do binarki LibreOffice: env SOFFICE_CMD/LIBREOFFICE_CMD > PATH >
    znane lokalizacje (Windows/macOS/Linux). Wzorzec spojny z ocr.tesseract_bin()."""
    import os
    import shutil
    for zmienna in ("SOFFICE_CMD", "LIBREOFFICE_CMD"):
        env = os.environ.get(zmienna, "").strip()
        if env and Path(env).exists():
            return env
    w = shutil.which("soffice") or shutil.which("libreoffice")
    if w:
        return w
    for kandydat in _SOFFICE_KANDYDACI:
        if Path(kandydat).exists():
            return kandydat
    return None


def _soffice() -> str | None:
    """Alias zgodnosci wstecznej — patrz soffice_bin()."""
    return soffice_bin()


# ── narzedzia wlasne ──
def hash_pliku(sciezka: str) -> dict:
    """SHA-256 pliku (prowenancja zrodel)."""
    p = Path(sciezka)
    if not p.exists():
        raise ToolsError(f"Brak pliku: {p}")
    return {"sciezka": str(p), "sha256": hashlib.sha256(p.read_bytes()).hexdigest(),
            "bajty": p.stat().st_size}


def diff_dokumentow(sciezka_a: str, sciezka_b: str) -> dict:
    """Roznica tekstowa dwoch dokumentow/pism (.txt/.md/.docx).
    Dla .docx ekstrahuje tekst akapitow."""
    ta = _tekst_dokumentu(sciezka_a)
    tb = _tekst_dokumentu(sciezka_b)
    diff = list(difflib.unified_diff(ta.splitlines(), tb.splitlines(),
                                     fromfile=Path(sciezka_a).name,
                                     tofile=Path(sciezka_b).name, lineterm=""))
    dodane = sum(1 for l in diff if l.startswith("+") and not l.startswith("+++"))
    usuniete = sum(1 for l in diff if l.startswith("-") and not l.startswith("---"))
    return {"dodane": dodane, "usuniete": usuniete, "diff": "\n".join(diff[:400])}


def _tekst_dokumentu(sciezka: str) -> str:
    p = Path(sciezka)
    if p.suffix.lower() == ".docx":
        from docx import Document
        return "\n".join(par.text for par in Document(str(p)).paragraphs)
    return p.read_text(encoding="utf-8", errors="replace")


