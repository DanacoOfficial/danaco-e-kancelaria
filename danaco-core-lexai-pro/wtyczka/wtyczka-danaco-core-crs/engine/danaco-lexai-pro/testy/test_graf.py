from danaco_graf import graf as G

G_DEMO = {"wezly": [
    {"id": "F1", "typ": "fakt", "pewnosc": "wysoka"},
    {"id": "N1", "typ": "norma", "pewnosc": "srednia"},
    {"id": "O1", "typ": "orzeczenie", "pewnosc": "wysoka"},
    {"id": "S1", "typ": "skutek", "pewnosc": "niska"},
    {"id": "TP", "typ": "teza"}],
  "krawedzie": [
    {"od": "F1", "do": "N1", "relacja": "wynika_z"},
    {"od": "N1", "do": "O1", "relacja": "wzmacnia"},
    {"od": "O1", "do": "S1", "relacja": "wzmacnia"},
    {"od": "N1", "do": "TP", "relacja": "podwaza"},
    {"od": "X", "do": "TP", "relacja": "wzmacnia"}]}

def test_sprzecznosci():
    s = G.sprzecznosci(G_DEMO)
    assert any(x["wezel"] == "TP" for x in s)

def test_najslabsze_ogniwo():
    assert G.najslabsze_ogniwo(G_DEMO)["id"] == "S1"

def test_sciezka_armaty():
    sc = G.sciezka_armaty(G_DEMO, 3)
    assert sc and sc[0]["ogniw"] >= 3

def test_przeciecia_przeciwnika():
    p = G.przeciecia_przeciwnika(G_DEMO)
    assert any(x["oręż"] == "N1" for x in p)
