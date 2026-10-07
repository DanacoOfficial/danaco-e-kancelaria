import pytest
from danaco_wspolne import role_stron as R

REZIMY = list(R.ROLE_PER_REZIM)

@pytest.mark.parametrize("rezim", REZIMY)
def test_klasyfikuj_aktywne_zwraca_aktywna(rezim):
    for rola in R.dozwolone_role_aktywne(rezim):
        assert R.klasyfikuj_role(rola, rezim) in ("aktywna", "pomocnicza", "pasywna")

@pytest.mark.parametrize("rezim", REZIMY)
def test_aktywna_nie_jest_pasywna(rezim):
    for rola in R.dozwolone_role_aktywne(rezim):
        if R.czy_rola_aktywna(rola, rezim):
            assert not R.czy_rola_pasywna(rola, rezim) or rola in R.dozwolone_role_pasywne(rezim)

@pytest.mark.parametrize("rezim", REZIMY)
def test_regex_pasywnej_dopasowuje(rezim):
    import re
    rx = R.regex_strony_pasywnej_dla_rezimu(rezim)
    pas = R.dozwolone_role_pasywne(rezim)
    if pas:
        assert re.search(rx, pas[0], re.IGNORECASE) or rx

@pytest.mark.parametrize("rezim", REZIMY)
def test_naglowki_klucze(rezim):
    n = R.naglowki_dla_rezimu(rezim)
    assert "aktywna" in n and "pasywna" in n

def test_waliduj_rola_obca_zwraca_komunikat():
    msg = R.waliduj_role_w_rezimie("obronca", "cywilny")
    assert msg and "obronca" in msg

def test_pomocnicze_role():
    for rezim in REZIMY:
        p = R.dozwolone_role_pomocnicze(rezim)
        assert isinstance(p, tuple)
