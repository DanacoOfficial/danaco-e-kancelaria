import shutil
from pathlib import Path
import pytest
import studio
from rejestr import DanacoRejestr

LO = shutil.which("libreoffice") or shutil.which("soffice")

def test_dispatch_zna_dokumenty():
    # Kanon (re-wire 29.06): 7 kluczy dispatchu — 4 typy bazowe + alias TYPE 1
    # `karta_sprawy` + TYPE 5 `draft_pisma` (z aliasem `draft`). Zob. studio._GENERATORY.
    assert set(studio._GENERATORY) == {
        "analiza_prawna", "mapa_sprawy", "karta_kontrolna", "karta_sprawy",
        "memorandum", "draft_pisma", "draft",
    }

def test_generuj_nieznany_dokument():
    with pytest.raises(ValueError):
        studio.generuj("xyz", "/tmp", "S/1")

@pytest.mark.skipif(not LO, reason="brak LibreOffice")
def test_analiza_wersjonowanie(tmp_path):
    kat = str(tmp_path); syg = "S/1"
    DanacoRejestr(kat, syg).init(metryka={"rezim": "karny"})
    w1 = studio.analiza_prawna(kat, syg, {"streszczenie": "a", "wnioski": "b"})
    w2 = studio.analiza_prawna(kat, syg, {"streszczenie": "c", "wnioski": "d"})
    assert w1["wersja"] == 1 and w2["wersja"] == 2
    assert Path(w1["pdf"]).exists() and Path(w2["pdf"]).exists()
    eksp = DanacoRejestr(kat, syg)._wczytaj_index()["eksporty"]
    assert len(eksp) == 2

@pytest.mark.skipif(not LO, reason="brak LibreOffice")
def test_analiza_pdf_w_canvas(tmp_path):
    kat = str(tmp_path); syg = "S/1"
    DanacoRejestr(kat, syg).init()
    w = studio.analiza_prawna(kat, syg, {"streszczenie": "x"})
    assert "danaco-canvas" in w["pdf"]

@pytest.mark.skipif(not LO, reason="brak LibreOffice")
def test_capabilities_studio(tmp_path):
    c = studio.capabilities()
    assert c["python_docx"] and "analiza_prawna" in c["dokumenty"]
