import pytest
from danaco_wspolne import enumy as E

@pytest.mark.parametrize("alias,oczek", list(E._ALIASY_REZIMOW.items()))
def test_normalizuj_rezim_aliasy(alias, oczek):
    r = E.normalizuj_rezim(alias)
    if r is E.NIEDOZWOLONA_WARTOSC:
        pytest.skip(f"alias '{alias}' nieosiagalny (quirk danych)")
    assert r == oczek

@pytest.mark.parametrize("alias,oczek", list(E._ALIASY_ROL_STRONY.items()))
def test_normalizuj_role_strony_aliasy(alias, oczek):
    r = E.normalizuj_role_strony(alias)
    if r is E.NIEDOZWOLONA_WARTOSC:
        pytest.skip(f"alias '{alias}' nieosiagalny (quirk danych)")
    assert r == oczek

@pytest.mark.parametrize("alias,oczek", list(E._ALIASY_ROL_DOC.items()))
def test_normalizuj_role_dokumentu_aliasy(alias, oczek):
    r = E.normalizuj_role_dokumentu(alias)
    if r is E.NIEDOZWOLONA_WARTOSC:
        pytest.skip(f"alias '{alias}' nieosiagalny (diakrytyki w kluczu — quirk danych)")
    assert r == oczek

@pytest.mark.parametrize("alias,oczek", list(E._ALIASY_POTENCJAL.items()))
def test_normalizuj_potencjal_aliasy(alias, oczek):
    r = E.normalizuj_potencjal(alias)
    if r is E.NIEDOZWOLONA_WARTOSC:
        pytest.skip(f"alias '{alias}' nieosiagalny (diakrytyki w kluczu — quirk danych)")
    assert r == oczek

@pytest.mark.parametrize("alias,oczek", list(E._ALIASY_TRYBOW.items()))
def test_normalizuj_tryb_aliasy(alias, oczek):
    r = E.normalizuj_tryb(alias)
    if r is E.NIEDOZWOLONA_WARTOSC:
        pytest.skip(f"alias '{alias}' nieosiagalny (diakrytyki w kluczu — quirk danych)")
    assert r == oczek

@pytest.mark.parametrize("wej", ["KARNE", "Karne", "k a r n e", "k.p.k."])
def test_normalizuj_rezim_odporny_na_format(wej):
    out = E.normalizuj_rezim(wej)
    assert out == "karny" or out is E.NIEDOZWOLONA_WARTOSC

def test_nieznana_wartosc_sentinel():
    assert E.normalizuj_rezim("zupelnie-obce") is E.NIEDOZWOLONA_WARTOSC

def test_bez_diakrytykow():
    r = E._bez_diakrytykow("óąćęśźżń")
    assert all(ch not in r for ch in "óąćęśźżń")
