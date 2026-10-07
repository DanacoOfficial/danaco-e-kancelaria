import shutil
from pathlib import Path
import pytest
import studio
from rejestr import DanacoRejestr

LO = shutil.which("libreoffice") or shutil.which("soffice")
DOKUMENTY = ["analiza_prawna", "mapa_sprawy", "karta_kontrolna", "memorandum"]
CTX = {"analiza_prawna": {"analiza": {"streszczenie": "x", "wnioski": "y"}},
       "mapa_sprawy": {"state": {}, "register": {}, "ledger": {}},
       "karta_kontrolna": {"state": {}, "register": {}, "ledger": {}},
       "memorandum": {"analiza": {"streszczenie": "x"}}}

@pytest.mark.skipif(not LO, reason="brak LibreOffice")
@pytest.mark.parametrize("dok", DOKUMENTY)
def test_generuj_dokument_pdf(tmp_path, dok):
    DanacoRejestr(str(tmp_path), "S/1").init(metryka={"rezim": "karny"})
    w = studio.generuj(dok, str(tmp_path), "S/1", CTX[dok])
    assert Path(w["pdf"]).exists()
    assert w["wersja"] == 1 and w["sha256"]
    assert "danaco-canvas" in w["pdf"]

@pytest.mark.skipif(not LO, reason="brak LibreOffice")
@pytest.mark.parametrize("dok", DOKUMENTY)
def test_dokument_rejestrowany_w_indexie(tmp_path, dok):
    DanacoRejestr(str(tmp_path), "S/1").init()
    studio.generuj(dok, str(tmp_path), "S/1", CTX[dok])
    eksp = DanacoRejestr(str(tmp_path), "S/1")._wczytaj_index()["eksporty"]
    assert any(e["dokument"] == dok for e in eksp)

@pytest.mark.skipif(not LO, reason="brak LibreOffice")
@pytest.mark.parametrize("dok", DOKUMENTY)
def test_dokument_wersjonowanie(tmp_path, dok):
    DanacoRejestr(str(tmp_path), "S/1").init()
    w1 = studio.generuj(dok, str(tmp_path), "S/1", CTX[dok])
    w2 = studio.generuj(dok, str(tmp_path), "S/1", CTX[dok])
    assert w1["wersja"] == 1 and w2["wersja"] == 2
