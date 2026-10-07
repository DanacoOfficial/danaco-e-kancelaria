import pytest
from danaco_wspolne import role_stron as R

REZIMY = list(R.ROLE_PER_REZIM)

@pytest.mark.parametrize("rezim", REZIMY)
def test_naglowki_maja_aktywna_pasywna(rezim):
    n = R.naglowki_dla_rezimu(rezim)
    assert n.get("aktywna") and n.get("pasywna")

@pytest.mark.parametrize("rezim", REZIMY)
def test_role_aktywne_niepuste(rezim):
    assert len(R.dozwolone_role_aktywne(rezim)) >= 1

@pytest.mark.parametrize("rezim", REZIMY)
def test_role_pasywne_niepuste(rezim):
    assert len(R.dozwolone_role_pasywne(rezim)) >= 1

@pytest.mark.parametrize("rezim", REZIMY)
def test_klasyfikuj_aktywne(rezim):
    for rola in R.dozwolone_role_aktywne(rezim):
        assert R.czy_rola_aktywna(rola, rezim)

@pytest.mark.parametrize("rezim", REZIMY)
def test_klasyfikuj_pasywne(rezim):
    for rola in R.dozwolone_role_pasywne(rezim):
        assert R.czy_rola_pasywna(rola, rezim)

@pytest.mark.parametrize("rezim", REZIMY)
def test_wszystkie_dozwolone_zawieraja_aktywne_i_pasywne(rezim):
    w = set(R.wszystkie_dozwolone_role(rezim))
    assert set(R.dozwolone_role_aktywne(rezim)) <= w
    assert set(R.dozwolone_role_pasywne(rezim)) <= w

@pytest.mark.parametrize("rezim", REZIMY)
def test_waliduj_role_aktywna_brak_bledu(rezim):
    for rola in R.dozwolone_role_aktywne(rezim):
        assert R.waliduj_role_w_rezimie(rola, rezim) is None

@pytest.mark.parametrize("profil,rezimy", list(R.PROFIL_DOZWOLONY_W_REZIMACH.items()))
def test_profil_dozwolony_w_swoich_rezimach(profil, rezimy):
    for rezim in rezimy:
        assert R.waliduj_profil_w_rezimie(profil, rezim) is None

def test_regex_strony_pasywnej_niepusty():
    for rezim in REZIMY:
        assert R.regex_strony_pasywnej_dla_rezimu(rezim)
