from danaco_graf import graf as G

def test_pusty_graf():
    g = {"wezly": [], "krawedzie": []}
    assert G.sprzecznosci(g) == []
    assert G.najslabsze_ogniwo(g) is None
    assert G.sciezka_armaty(g) == []
    assert G.przeciecia_przeciwnika(g) == []

def test_jeden_wezel_bez_krawedzi():
    g = {"wezly": [{"id": "F1", "typ": "fakt", "pewnosc": "wysoka"}], "krawedzie": []}
    assert G.najslabsze_ogniwo(g) is None  # brak uczestników krawędzi

def test_najslabsze_wybiera_minimum():
    g = {"wezly": [{"id": "A", "typ": "fakt", "pewnosc": "wysoka"},
                   {"id": "B", "typ": "norma", "pewnosc": "niska"}],
         "krawedzie": [{"od": "A", "do": "B", "relacja": "wynika_z"}]}
    assert G.najslabsze_ogniwo(g)["id"] == "B"

def test_armata_sortuje_po_sile():
    g = {"wezly": [{"id": "A", "typ": "fakt", "pewnosc": "wysoka"},
                   {"id": "B", "typ": "skutek", "pewnosc": "wysoka"},
                   {"id": "C", "typ": "fakt", "pewnosc": "niska"},
                   {"id": "D", "typ": "skutek", "pewnosc": "niska"}],
         "krawedzie": [{"od": "A", "do": "B", "relacja": "wzmacnia"},
                       {"od": "C", "do": "D", "relacja": "wzmacnia"}]}
    sc = G.sciezka_armaty(g, 2)
    assert sc[0]["sila"] >= sc[1]["sila"]

def test_sprzecznosc_wykrywa_konflikt():
    g = {"wezly": [{"id": "T", "typ": "teza"}],
         "krawedzie": [{"od": "A", "do": "T", "relacja": "wzmacnia"},
                       {"od": "B", "do": "T", "relacja": "podwaza"}]}
    assert any(s["wezel"] == "T" for s in G.sprzecznosci(g))

def test_wyklucza_jako_sprzecznosc():
    g = {"wezly": [], "krawedzie": [{"od": "A", "do": "B", "relacja": "wyklucza"}]}
    assert len(G.sprzecznosci(g)) == 1

def test_przeciecia_tylko_norma_orzeczenie():
    g = {"wezly": [{"id": "N", "typ": "norma", "pewnosc": "wysoka"},
                   {"id": "F", "typ": "fakt"},
                   {"id": "TP", "typ": "teza"}],
         "krawedzie": [{"od": "N", "do": "TP", "relacja": "podwaza"},
                       {"od": "F", "do": "TP", "relacja": "podwaza"}]}
    p = G.przeciecia_przeciwnika(g)
    assert all(x["typ"] in ("norma", "orzeczenie") for x in p)
    assert any(x["oręż"] == "N" for x in p)

def test_podsumowanie_liczby():
    g = {"wezly": [{"id": "A", "typ": "fakt"}], "krawedzie": []}
    p = G.podsumowanie(g)
    assert p["wezly"] == 1 and p["krawedzie"] == 0
