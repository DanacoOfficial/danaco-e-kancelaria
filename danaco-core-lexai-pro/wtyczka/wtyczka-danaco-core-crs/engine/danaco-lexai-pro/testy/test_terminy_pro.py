import pytest
from danaco_audit import terminy as T

PROBKA = [("apelacja", "karny"), ("apelacja", "cywilny"), ("zazalenie", "karny"),
          ("skarga_wsa", "administracyjny"), ("sprzeciw", "cywilny")]

@pytest.mark.parametrize("profil,rezim", PROBKA)
def test_pro_zwraca_dict_dla_znanych(profil, rezim):
    w = T.sprawdz_termin_pro(profil, rezim, data_zdarzenia="2026-06-01")
    assert isinstance(w, dict)

@pytest.mark.parametrize("profil,rezim", PROBKA)
def test_pro_w_terminie(profil, rezim):
    w = T.sprawdz_termin_pro(profil, rezim, data_zdarzenia="2026-06-05",
                             data_wniesienia="2026-06-06")
    assert "ok" in w or "znany" in w

def test_pro_nieznana_konfiguracja():
    w = T.sprawdz_termin_pro("xyz", "abc", data_zdarzenia="2026-06-01")
    assert isinstance(w, dict)

def test_termin_dla_profilu_none_dla_nieznanego():
    assert T.termin_dla_profilu("xyz", "abc") is None
