import pytest

@pytest.mark.parametrize("typ", ["orzeczenie", "artykul", "komentarz"])
def test_szukaj_tekst_typ(nav, typ):
    r = nav.szukaj_tekst("przedawnienie", typ, 3)
    assert isinstance(r, list)

@pytest.mark.parametrize("typ", ["orzeczenie", "komentarz", "linia", "artykul"])
def test_szukaj_pojeciowo_typ(nav, typ):
    r = nav.szukaj_pojeciowo("odpowiedzialność za szkodę", typ, 3)
    assert isinstance(r, list)

def test_szukaj_hybryda_struktura(nav):
    r = nav.szukaj("oszustwo", "orzeczenie", 3)
    assert "tekstowo" in r and "pojeciowo" in r

def test_pakiet_struktura(nav):
    p = nav.pakiet("KK", "286")
    for k in ("przepis", "orzecznictwo", "komentarze", "linie"):
        assert k in p

@pytest.mark.parametrize("akt,numer", [("KC", "415"), ("KPC", "189"), ("KK", "115")])
def test_pakiet_rozne_artykuly(nav, akt, numer):
    p = nav.pakiet(akt, numer)
    assert isinstance(p["orzecznictwo"], list)

def test_znajdz_linie_zwraca_liste(nav):
    assert isinstance(nav.znajdz_linie("przedawnienie roszczeń", 5), list)
