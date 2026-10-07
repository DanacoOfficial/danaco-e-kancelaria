import shutil, pytest
import studio

@pytest.mark.skipif(not (shutil.which("libreoffice") or shutil.which("soffice")),
                    reason="brak LibreOffice")
def test_analiza_prawna_generuje(sprawa):
    kat, syg, r = sprawa
    w = studio.analiza_prawna(str(kat), syg,
        {"streszczenie": "test", "wnioski": "konkluzja"}, etap="DanacoTerminy")
    from pathlib import Path
    assert Path(w["pdf"]).exists() and w["wersja"] == 1
    from rejestr import DanacoRejestr
    assert len(DanacoRejestr(str(kat), syg)._wczytaj_index()["eksporty"]) == 1
