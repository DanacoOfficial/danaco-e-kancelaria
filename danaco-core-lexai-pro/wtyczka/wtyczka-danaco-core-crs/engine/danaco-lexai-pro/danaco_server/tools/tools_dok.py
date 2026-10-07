# -*- coding: utf-8 -*-
"""DanacoTools — narzędzia wykonawcze (tools_*) + capabilities (katalog kontraktów).

Walidacja wejścia (danaco_wspolne/walidacja_we) sygnalizuje błąd wyjątkiem
DanacoError — koperta odpowiedzi niesie kod (BRAK_PLIKU/ZLE_ROZSZERZENIE)
zanim ciało narzędzia ruszy (zamiast surowego wyjątku z głębi pdfplumber/OCR)."""
from __future__ import annotations

from danaco_wspolne.walidacja_we import waliduj_plik

from ..core.envelope import _DOSTEP_RW, DanacoError, narzedzie


def _tools():
    import narzedzia
    return narzedzia


def _wymagaj_pliku(sciezka: str, rozszerzenia: tuple = ()) -> None:
    powod, opis = waliduj_plik(sciezka, rozszerzenia)
    if powod:
        raise DanacoError(powod, opis, {"sciezka": sciezka})


def register(mcp, ctx) -> None:
    def narz(**kw):
        return narzedzie(mcp, ctx, **kw)

    @narz(tryb="RO")
    def capabilities() -> dict:
        """Dostepnosc zaleznosci srodowiska (docx/pdf/ocr/libreoffice/lex.db) oraz
        katalog kontraktow narzedzi serwera {nazwa, wersja, tryb, rodzina} —
        JEDYNE zrodlo prawdy o liczbie narzedzi. Kazdy wpis katalogu niesie
        `dostepne_w_biezacym_scope` (E-13: narzedzie RW jest niedostepne tokenowi
        RO — deny-on-call; tu widocznosc jest jawna). `awarie_rejestracji`
        (E-07) eksponuje rodziny, ktorych rejestracja sie nie powiodla."""
        dostep_rw = _DOSTEP_RW.get()
        katalog = []
        for wpis in ctx.rejestr_narzedzi.katalog():
            # narzedzie RW wymaga scope zapisu; RO zawsze dostepne (E-13)
            wpis["dostepne_w_biezacym_scope"] = dostep_rw or wpis.get("tryb") != "RW"
            katalog.append(wpis)
        return {**ctx.capabilities_srodowiska(),
                "narzedzia": katalog,
                "liczba_narzedzi": len(ctx.rejestr_narzedzi),
                "awarie_rejestracji": getattr(ctx, "awarie_rejestracji", [])}

    @narz(tryb="RO")
    def tools_pdf_analiza(sciezka: str, prog_pustej_strony: int = 50) -> dict:
        """Analiza PDF: liczba stron, czy natywny/skan, metadane, liczba tabel."""
        _wymagaj_pliku(sciezka, (".pdf",))
        return _tools().pdf_analiza(sciezka, prog_pustej_strony=prog_pustej_strony)

    @narz(tryb="RO")
    def tools_pdf_tekst(sciezka: str, separator_stron: str = "\n\n--- STRONA {n} ---\n\n") -> str:
        """Ekstrakcja tekstu z PDF natywnego (per strona)."""
        _wymagaj_pliku(sciezka, (".pdf",))
        return _tools().pdf_tekst(sciezka, separator_stron=separator_stron)

    @narz(tryb="RO")
    def tools_pdf_tabele(sciezka: str) -> list:
        """Ekstrakcja tabel z PDF (np. wykaz rozliczen, lista zalacznikow)."""
        _wymagaj_pliku(sciezka, (".pdf",))
        return _tools().pdf_tabele(sciezka)

    @narz(tryb="RO")
    def tools_ocr_pdf(sciezka: str, jezyk: str = "pol", dpi: int = 300,
                       od_strony: int = 1, do_strony: int | None = None) -> dict:
        """OCR skanowanego PDF (per strona) modelem polskim."""
        _wymagaj_pliku(sciezka, (".pdf",))
        return _tools().ocr_pdf(sciezka, jezyk=jezyk, dpi=dpi,
                                 od_strony=od_strony, do_strony=do_strony)

    @narz(tryb="RO")
    def tools_ocr_obraz(sciezka: str, jezyk: str = "pol", preprocessuj: bool = True,
                         ocen_ufnosc: bool = False) -> dict:
        """OCR pojedynczego obrazu (JPG/PNG/TIFF). Zwraca {tekst, dlugosc, jezyk, sciezka, ...}."""
        _wymagaj_pliku(sciezka, (".jpg", ".jpeg", ".png", ".tif", ".tiff"))
        return _tools().ocr_obraz(sciezka, jezyk=jezyk, preprocessuj=preprocessuj,
                                   ocen_ufnosc=ocen_ufnosc)

    @narz(tryb="RW")
    def tools_docx_na_pdf(sciezka_docx: str, katalog_wyj: str = "") -> dict:
        """Sklada DOCX do PDF 1:1 (LibreOffice headless). Zwraca sciezke PDF."""
        _wymagaj_pliku(sciezka_docx, (".docx",))   # istnienie + typ PRZED LibreOffice (H6)
        pdf = _tools().docx_na_pdf(sciezka_docx, katalog_wyj or None)
        return {"pdf": pdf}

    @narz(tryb="RO")
    def tools_hash(sciezka: str) -> dict:
        """SHA-256 pliku (prowenancja zrodel)."""
        _wymagaj_pliku(sciezka)            # istnienie/typ PRZED czytaniem (jak tools_diff)
        return _tools().hash_pliku(sciezka)

    @narz(tryb="RO")
    def tools_diff(sciezka_a: str, sciezka_b: str) -> dict:
        """Roznica tekstowa dwoch dokumentow/pism (.txt/.md/.docx)."""
        for sc in (sciezka_a, sciezka_b):   # bez ograniczenia rozszerzeń — moduł
            _wymagaj_pliku(sc)              # czyta dowolny tekst oraz .docx
        return _tools().diff_dokumentow(sciezka_a, sciezka_b)
