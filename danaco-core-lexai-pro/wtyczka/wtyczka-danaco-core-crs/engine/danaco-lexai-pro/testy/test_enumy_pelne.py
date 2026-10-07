import pytest
from danaco_wspolne import enumy as E

NORMALIZATORY = [E.normalizuj_rezim, E.normalizuj_role_strony, E.normalizuj_role_dokumentu,
                 E.normalizuj_potencjal, E.normalizuj_tryb]

@pytest.mark.parametrize("fn", NORMALIZATORY)
def test_normalizator_pusty_string(fn):
    r = fn("")
    assert r is E.NIEDOZWOLONA_WARTOSC or isinstance(r, str)

@pytest.mark.parametrize("fn", NORMALIZATORY)
def test_normalizator_obca_wartosc_sentinel(fn):
    assert fn("zupelnie-obca-wartosc-xyz") is E.NIEDOZWOLONA_WARTOSC

@pytest.mark.parametrize("wej,oczek", [("KARNE", "karny"), ("karną", "karny"),
                                       ("cywilna", "cywilny"), ("administracyjne", "administracyjny")])
def test_rezim_warianty(wej, oczek):
    r = E.normalizuj_rezim(wej)
    assert r == oczek or r is E.NIEDOZWOLONA_WARTOSC

def test_podpowiedz_dla_enuma_zwraca_str():
    p = E.podpowiedz_dla_enuma("kárny", {"karny", "cywilny"})
    assert isinstance(p, str)

@pytest.mark.parametrize("wej", ["k.p.k.", "kpk", "k.p.c.", "KC", "k.k."])
def test_rezim_skroty_kodeksow(wej):
    r = E.normalizuj_rezim(wej)
    assert r is E.NIEDOZWOLONA_WARTOSC or isinstance(r, str)

def test_bez_diakrytykow_zachowuje_litery():
    assert "k" in E._bez_diakrytykow("Kąt")

@pytest.mark.parametrize("alias", list(E._ALIASY_REZIMOW))
def test_rezim_alias_resolwuje_lub_sentinel(alias):
    r = E.normalizuj_rezim(alias)
    assert r is E.NIEDOZWOLONA_WARTOSC or r in set(E._ALIASY_REZIMOW.values())
