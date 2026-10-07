import pytest

# breadth: lookup wielu artykułów z różnych kodeksów
ARTYKULY = [
    ("KK", "1"), ("KK", "115"), ("KK", "148"), ("KK", "278"), ("KK", "286"),
    ("KC", "5"), ("KC", "415"), ("KC", "471"), ("KC", "118"),
    ("KPC", "1"), ("KPC", "189"), ("KPC", "233"), ("KPC", "316"),
    ("KPK", "5"), ("KPK", "7"), ("KPK", "170"),
    ("KPA", "7"), ("KPA", "104"),
    ("KP", "30"), ("KP", "52"),
    ("UKSC", "13"), ("OP", "21"),
]

@pytest.mark.parametrize("akt,numer", ARTYKULY)
def test_artykul_istnieje_i_ma_tekst(nav, akt, numer):
    a = nav.pokaz_artykul(akt, numer)
    assert a is not None and a["tekst"] and len(a["tekst"]) > 5

@pytest.mark.parametrize("akt,numer", ARTYKULY)
def test_oznaczenie_zawiera_skrot(nav, akt, numer):
    a = nav.pokaz_artykul(akt, numer)
    assert akt in a["oznaczenie"]

@pytest.mark.parametrize("akt,numer", [("KK", "286"), ("KK", "148"), ("KC", "415"), ("KPC", "189")])
def test_pakiet_ma_orzecznictwo(nav, akt, numer):
    p = nav.pakiet(akt, numer)
    assert isinstance(p["orzecznictwo"], list)
