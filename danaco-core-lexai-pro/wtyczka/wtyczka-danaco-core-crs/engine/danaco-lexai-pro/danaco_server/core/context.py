# -*- coding: utf-8 -*-
"""
ServerContext — cały stan procesu serwera danaco-core (faza 3)
=============================================================================

Moduły narzędzi (danaco_server/tools/*) są bezstanowe: nawigator LEX, bufory
śladu per sprawa, blokady per sprawa i rejestr narzędzi mieszkają wyłącznie tu.
Przeniesione z globali monolitycznego server.py: _NAV/_NAV_LOCK, _TRACES/
_TRACES_LOCK, _lex_ze_sladem/_wepnij_trace/_trace_sprawy, _capabilities oraz
gwarancja obecności bazy (_zapewnij_lex_db/_zweryfikuj_lex_db).
"""
from __future__ import annotations

import threading
from pathlib import Path

from danaco_wspolne.log import get_logger

from .registry import RejestrNarzedzi

_log = get_logger(__name__)

_LEXAI = Path(__file__).resolve().parents[2]
LEX_DB = _LEXAI.parent / "danaco-lex" / "lex.db"

OSTRZEZENIE_TRACE = "TRACE_NIEZAPISANY"


def _lex_db_domyslna() -> Path:
    """Domyslna sciezka bazy LEX: env DANACO_LEX_DB > pakietowa danaco-lex/lex.db.

    Pozwala wskazac baze na wolumenie runtime (kontener produkcyjny:
    DANACO_LEX_DB=/srv/danaco/lex/lex.db) bez bind-mountowania w glab katalogu
    pakietu. Obok wskazanej sciezki dziala tez auto-rozpakowanie .xz."""
    import os
    env = os.environ.get("DANACO_LEX_DB", "").strip()
    return Path(env).expanduser() if env else LEX_DB


def _zapewnij_lex_db(db: "Path | None" = None) -> bool:
    """Gwarantuje obecność bazy LEX przy starcie serwera.

    Wariant dystrybucji jako paczka `.plugin`: baza jest dostarczana SKOMPRESOWANA
    (`lex.db.xz`, LZMA — limity rozmiaru paczek). Gdy `lex.db` nie istnieje, a obok
    leży `lex.db.xz`, rozpakowujemy ją automatycznie (jednorazowo, ~7 s; zapis
    atomowy tmp → os.replace). Kolejne starty: baza już jest — natychmiastowy no-op.
    Zwraca, czy baza jest dostępna (False = tryb łagodnej degradacji)."""
    db = Path(db) if db else _lex_db_domyslna()
    if db.exists():
        if db.stat().st_size > 0:
            return True
        # pusty plik-zalążek (artefakt sqlite3.connect przy braku bazy) — nie jest bazą
        db.unlink()
    archiwum = Path(str(db) + ".xz")
    if not archiwum.exists():
        return False
    import lzma
    import os
    import shutil
    import tempfile
    try:
        fd, tmp = tempfile.mkstemp(dir=str(db.parent), suffix=".tmp")
        try:
            with lzma.open(archiwum, "rb") as zrodlo, os.fdopen(fd, "wb") as cel:
                shutil.copyfileobj(zrodlo, cel, length=1 << 22)
            os.replace(tmp, db)
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)
        problem = _zweryfikuj_lex_db(db)
        if problem:
            # baza prawna o niepotwierdzonej integralności jest gorsza niż brak bazy
            db.unlink(missing_ok=True)
            _log.error("lex.db rozpakowana, ale weryfikacja integralnosci nieudana: %s "
                       "(plik usuniety; dostarcz baze wg INSTALACJA.md §2.1)", problem)
            return False
        _log.warning("lex.db rozpakowana z %s (%.0f MB) — SHA-256 i quick_check OK",
                     archiwum.name, db.stat().st_size / 1e6)
        return True
    except Exception as e:
        _log.warning("rozpakowanie lex.db z %s nieudane: %s", archiwum.name, e)
        return False


def _zweryfikuj_lex_db(db: Path) -> str:
    """Weryfikacja świeżo rozpakowanej bazy: SHA-256 względem MANIFEST.json (gdy wpis
    istnieje) + PRAGMA quick_check. Zwraca opis problemu albo '' (OK). Koszt jest
    jednorazowy (tylko po rozpakowaniu) — akceptowalny wobec gwarancji integralności
    w systemie prawnym."""
    import hashlib
    import json
    import sqlite3
    try:
        manifest = db.parent / "MANIFEST.json"
        if manifest.exists():
            wpis = json.loads(manifest.read_text(encoding="utf-8")) \
                .get("pliki", {}).get(db.name, {})
            oczekiwany = wpis.get("sha256", "")
            if oczekiwany:
                h = hashlib.sha256()
                with open(db, "rb") as f:
                    for blok in iter(lambda: f.read(1 << 22), b""):
                        h.update(blok)
                if h.hexdigest() != oczekiwany:
                    return (f"SHA-256 niezgodny z MANIFEST.json "
                            f"({h.hexdigest()[:12]}... != {oczekiwany[:12]}...)")
        con = sqlite3.connect(str(db))
        try:
            wynik = con.execute("PRAGMA quick_check").fetchone()[0]
        finally:
            con.close()
        if wynik != "ok":
            return f"PRAGMA quick_check: {wynik}"
    except Exception as e:  # noqa: BLE001 — każdy problem weryfikacji = baza niezdatna
        return f"{type(e).__name__}: {e}"
    return ""


class ServerContext:
    """Stan jednego procesu serwera. Sprawa jest jednostką izolacji: każdy stan
    tymczasowy (ślad LEX, blokady) jest kluczowany katalogiem sprawy."""

    def __init__(self, lex_db: "Path | str | None" = None):
        self.lex_db = Path(lex_db) if lex_db else _lex_db_domyslna()
        # nawigator LEX: jeden na proces (baza read-only), inicjalizacja pod
        # blokadą (double-checked locking — faza 2 thread-safety)
        self._nav = None
        self._nav_lock = threading.Lock()
        # LEX_TRACE per sprawa: katalog sprawy (resolved) → LexTrace
        self._traces: dict = {}
        self._traces_lock = threading.Lock()
        # blokady per katalog sprawy — sekwencje odczyt-modyfikacja-
        # zapis indexu wewnątrz procesu (ochrona międzyprocesowa: lock plikowy, F1)
        self._blokady_spraw: dict = {}
        self._blokady_lock = threading.Lock()
        # rejestr kontraktów narzędzi — odtwarzany przy każdej budowie serwera
        self.rejestr_narzedzi = RejestrNarzedzi()

    # ── nawigator LEX ────────────────────────────────────────────────────────
    def nav(self):
        if self._nav is None:
            with self._nav_lock:
                if self._nav is None:
                    # Strażnik: sqlite3.connect TWORZY plik, gdy go nie ma — pierwsze
                    # wywołanie lex_* przy brakującej bazie zostawiało pusty lex.db,
                    # który fałszował capabilities i blokował auto-rozpakowanie .xz.
                    if not self.lex_db.exists() or self.lex_db.stat().st_size == 0:
                        from .envelope import DanacoError
                        raise DanacoError(
                            "LEX_DB_NIEDOSTEPNA",
                            "Baza lex.db niedostępna — dostarcz ją wg INSTALACJA.md §2.1 "
                            "(lub umieść lex.db.xz obok: rozpakuje się przy starcie serwera). "
                            "Narzędzia lex_* działają w trybie łagodnej degradacji.",
                            {"sciezka": str(self.lex_db)})
                    from lex_query import LexNavigator
                    self._nav = LexNavigator(str(self.lex_db))
        return self._nav

    # ── blokady per sprawa (5.4) ─────────────────────────────────────────────
    def blokada_sprawy(self, katalog_sprawy: str) -> threading.Lock:
        """Blokada wewnątrzprocesowa katalogu sprawy (jedna na katalog)."""
        klucz = str(Path(katalog_sprawy).resolve())
        with self._blokady_lock:
            blokada = self._blokady_spraw.get(klucz)
            if blokada is None:
                blokada = threading.Lock()
                self._blokady_spraw[klucz] = blokada
            return blokada

    # ── ślad LEX per sprawa (5.3) ────────────────────────────────────────────
    def trace_sprawy(self, katalog_sprawy: str):
        """Bufor śladu LEX dla sprawy (tworzony przy pierwszym wywołaniu lex_*)."""
        from lex_query import LexTrace
        klucz = str(Path(katalog_sprawy).resolve())
        with self._traces_lock:
            t = self._traces.get(klucz)
            if t is None:
                t = LexTrace(klucz)
                self._traces[klucz] = t
            return t

    def wepnij_trace(self, katalog_sprawy, sygnatura, trace) -> None:
        """Persystuje do .danaco-index sprawy WYLACZNIE NOWE wpisy z LexTrace TEJ
        sprawy (od pozycji `zapisano_do`), oznakowane sygnatura sprawy. Deduplikacja
        w rejestr.dopisz_lex_trace zostaje jako obrona w głębi."""
        if not (katalog_sprawy and sygnatura):
            return False
        try:
            wpisy = trace.nowe()
            if not wpisy:
                return True            # nic do zapisania = brak utraty prowenancji
            for w in wpisy:
                w["sygnatura_sprawy"] = sygnatura
            from rejestr import DanacoRejestr
            with self.blokada_sprawy(katalog_sprawy):
                r = DanacoRejestr(katalog_sprawy, sygnatura)
                if r.istnieje():
                    r.dopisz_lex_trace(wpisy)
                    trace.oznacz_zapisane()
                    return True
            return False               # sprawa niezainicjowana — ślad niezapisany
        except Exception as e:
            _log.warning("LEX_TRACE persist nieudany: %s", e)
            return False

    def lex_ze_sladem(self, katalog_sprawy: str, sygnatura: str, wywolanie):
        """Wywoluje metode nawigatora ze sladem WLASCIWEJ sprawy podpietym na czas
        wywolania (nav.slad) i wpina nowe wpisy do .danaco-index tej sprawy.

        Bez katalog_sprawy+sygnatura dane wracaja normalnie, ale slad jest ulotny
        (niezapisany do zadnej sprawy) — zwrotka niesie jawne ostrzezenie
        `_ostrzezenie: TRACE_NIEZAPISANY` (koperta przenosi je do `ostrzezenia`)
        zamiast cichej utraty prowenancji."""
        from lex_query import LexTrace
        nav = self.nav()
        if katalog_sprawy and sygnatura:
            trace = self.trace_sprawy(katalog_sprawy)
            with nav.slad(trace):
                wynik = wywolanie(nav)
            if self.wepnij_trace(katalog_sprawy, sygnatura, trace):
                return wynik
            # Zapis prowenancji NIE powiódł się — cytaty bez pokrycia w .danaco-index.
            # Sygnalizujemy to jawnie (koperta przeniesie do `ostrzezenia`), zamiast
            # zwracać „sukces" z niezapisanym śladem (wejście Gate 3/8).
            ostrz = ("TRACE_PERSIST_FAILED — prowenancja LEX niezapisana do sprawy "
                     "(cytaty bez pokrycia w .danaco-index)")
            if isinstance(wynik, dict):
                return {**wynik, "_ostrzezenie": ostrz}
            if isinstance(wynik, list):
                return [*wynik, {"_ostrzezenie": ostrz}]
            return wynik
        with nav.slad(LexTrace()):
            wynik = wywolanie(nav)
        if isinstance(wynik, dict):
            return {**wynik, "_ostrzezenie": OSTRZEZENIE_TRACE}
        if isinstance(wynik, list):
            # listy nie da sie oznaczyc kluczem — ostrzezenie jako ostatni element
            return [*wynik, {"_ostrzezenie": OSTRZEZENIE_TRACE}]
        return wynik

    # ── dostępność zależności środowiska ─────────────────────────────────────
    def capabilities_srodowiska(self) -> dict:
        """Dostepnosc zaleznosci srodowiska (docx/pdf/ocr/libreoffice/lex.db).

        Wykrywanie binariow (tesseract, LibreOffice) i backendow rasteryzacji ma
        JEDNO zrodlo prawdy w danaco-tools (ocr.tesseract_bin / ocr.raster_backends /
        narzedzia.soffice_bin) — serwer nie duplikuje juz logiki PATH/znanych lokalizacji
        (wczesniej libreoffice/pdf2image bylo wykrywane tu inaczej niz w samym narzedziu)."""
        import importlib.util
        import shutil

        def _ma(mod: str) -> bool:
            return importlib.util.find_spec(mod) is not None

        # OCR wymaga MODULU pytesseract ORAZ BINARKI tesseract (PATH / znane lokalizacje
        # / env TESSERACT_CMD); backendy rasteryzacji PDF->obraz wg lancucha degradacji.
        try:
            import ocr as _ocr
            tess_bin = bool(_ocr.tesseract_bin())
            raster = _ocr.raster_backends()
        except Exception:
            tess_bin = bool(shutil.which("tesseract"))
            raster = {"pypdfium2": _ma("pypdfium2"),
                      "pdf2image": _ma("pdf2image"),
                      "pdftoppm": bool(shutil.which("pdftoppm"))}
        # LibreOffice: jedno zrodlo prawdy (narzedzia.soffice_bin — env/PATH/znane lokalizacje).
        try:
            import narzedzia as _narz
            libre = _narz.soffice_bin() is not None
        except Exception:
            libre = bool(shutil.which("soffice") or shutil.which("libreoffice"))

        # Model `pol` (lista jezykow tesseracta).
        try:
            import ocr as _ocr2
            _langs = _ocr2.jezyki_tesseract()
        except Exception:
            _langs = []
        ma_pol = ("pol" in _langs) if _langs else None  # brak listy → None (nie degraduj)

        pytess = _ma("pytesseract") and tess_bin
        docx2pdf = _ma("docx2pdf")
        raster_ok = any(raster.values())

        return {
            "python_docx": _ma("docx"),
            "numpy": _ma("numpy"),
            "pdfplumber": _ma("pdfplumber"),
            "pytesseract": pytess,
            "tesseract_bin": tess_bin,
            "tesseract_pol": ma_pol,
            "pdf2image": raster["pdf2image"],
            "pypdfium2": raster["pypdfium2"],
            "pdftoppm": raster["pdftoppm"],
            "pillow": _ma("PIL"),
            "libreoffice": libre,
            "docx2pdf": docx2pdf,
            "mcp_sdk": _ma("mcp"),
            "lex_db": self.lex_db.exists() and self.lex_db.stat().st_size > 0,
            # zdolnosci efektywne (lancuchy degradacji):
            "raster_pdf": raster_ok,
            "ocr_pdf": pytess and raster_ok and (ma_pol is not False),
            "docx_pdf": "libreoffice" if libre else ("docx2pdf" if docx2pdf else None),
        }
