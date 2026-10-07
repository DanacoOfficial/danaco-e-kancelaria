import shutil
from pathlib import Path
import pytest
import narzedzia as N

LO = shutil.which("libreoffice") or shutil.which("soffice")
SZAB = Path(__file__).resolve().parents[2] / "danaco-tools" / "docxgen" / "szablony" / "szablon_pism_krotkie.docx"

def test_hash_pliku(tmp_path):
    f = tmp_path / "x.txt"; f.write_text("dane", encoding="utf-8")
    h = N.hash_pliku(str(f))
    assert len(h["sha256"]) == 64 and h["bajty"] == 4

def test_hash_brak_pliku():
    with pytest.raises(N.ToolsError):
        N.hash_pliku("/nie/ma/takiego")

def test_diff_dokumentow(tmp_path):
    a = tmp_path / "a.txt"; a.write_text("linia1\nlinia2", encoding="utf-8")
    b = tmp_path / "b.txt"; b.write_text("linia1\nlinia3", encoding="utf-8")
    d = N.diff_dokumentow(str(a), str(b))
    assert d["dodane"] >= 1 and d["usuniete"] >= 1

@pytest.mark.skipif(not LO or not SZAB.exists(), reason="brak LibreOffice/szablonu")
def test_docx_na_pdf_i_analiza(tmp_path):
    pdf = N.docx_na_pdf(str(SZAB), str(tmp_path))
    assert Path(pdf).exists()
    a = N.pdf_analiza(pdf)
    assert a["liczba_stron"] >= 1 and a["tekst_natywny"] is True

def test_docx_na_pdf_brak_pliku():
    with pytest.raises(N.ToolsError):
        N.docx_na_pdf("/nie/ma.docx")
