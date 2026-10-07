import pytest
from rejestr import DanacoRejestr
from danaco_orchestrator import orchestrator as O

def test_router_1a_pusty(tmp_path):
    w = O.router_wejscia(str(tmp_path), "S/1")
    assert w["wariant"] == "1a" and w["pipeline"] == "DanacoEntry"

def test_router_1b_pipeline(tmp_path):
    (tmp_path / "akt.pdf").write_bytes(b"%PDF")
    assert O.router_wejscia(str(tmp_path), "S/1")["pipeline"] == "DanacoDissect"

def test_router_ignoruje_canvas_rejestr(tmp_path):
    (tmp_path / "danaco-canvas").mkdir(); (tmp_path / ".danaco-rejestr").mkdir()
    # brak realnych akt → 1a
    assert O.router_wejscia(str(tmp_path), "S/1")["wariant"] == "1a"

def test_armata_pusty_graf(tmp_path):
    DanacoRejestr(str(tmp_path), "S/1").init()
    a = O.selekcja_armaty(str(tmp_path), "S/1")
    assert a["armata"] is None

def test_armata_wybiera_najsilniejsza(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init()
    for wid, typ in [("F", "fakt"), ("N", "norma"), ("S", "skutek")]:
        r.dodaj_wezel(wid, typ, pewnosc="wysoka")
    r.dodaj_krawedz("F", "N", "wynika_z"); r.dodaj_krawedz("N", "S", "wzmacnia")
    a = O.selekcja_armaty(str(tmp_path), "S/1")
    assert a["armata_glowna"]["ogniw"] >= 2

@pytest.mark.parametrize("progi,wynik,oczek", [
    ({"a": 5}, {"a": 5}, "DALEJ"),
    ({"a": 5}, {"a": 4}, "ZAWROC"),
    ({"a": 1, "b": 2}, {"a": 3, "b": 3}, "DALEJ"),
    ({}, {}, "DALEJ"),
])
def test_samoocena(progi, wynik, oczek):
    assert O.samoocena(progi, wynik)["decyzja"] == oczek
