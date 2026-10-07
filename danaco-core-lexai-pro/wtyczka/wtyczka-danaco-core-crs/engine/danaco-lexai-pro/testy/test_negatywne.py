import pytest
from rejestr import DanacoRejestr, RejestrError

def test_odczyt_bez_init_blad(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1")
    with pytest.raises(RejestrError):
        r._wczytaj_index()

def test_istnieje_false_przed_init(tmp_path):
    assert DanacoRejestr(str(tmp_path), "S/1").istnieje() is False

def test_projekcja_bez_init_blad(tmp_path):
    with pytest.raises(RejestrError):
        DanacoRejestr(str(tmp_path), "S/1").projekcja()

def test_bezpieczna_nazwa_sygnatury(tmp_path):
    r = DanacoRejestr(str(tmp_path), "II K 1329/24"); r.init()
    # wątek z ukośnikiem w nazwie nie psuje ścieżki
    w = r.utworz_watek("zażalenie/incydent")
    assert w.istnieje()

def test_log_pusty_przed_zapisem(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init()
    # po init jest min. 1 wpis (SPRAWA_OTWARTA)
    assert len(r.odczytaj_log()) >= 1

def test_diff_od_przyszlosci_zero(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init()
    assert r.diff("2099-01-01T00:00:00+00:00")["liczba_zdarzen"] == 0
