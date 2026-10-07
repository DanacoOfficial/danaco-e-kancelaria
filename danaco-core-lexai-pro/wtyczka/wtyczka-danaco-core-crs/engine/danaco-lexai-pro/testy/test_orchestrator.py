from danaco_orchestrator import orchestrator

def test_router_1a(tmp_path):
    assert orchestrator.router_wejscia(str(tmp_path), "II K 1/26")["wariant"] == "1a"

def test_router_1b(tmp_path):
    (tmp_path / "akt.pdf").write_bytes(b"%PDF")
    assert orchestrator.router_wejscia(str(tmp_path), "II K 1/26")["wariant"] == "1b"

def test_router_1c(sprawa):
    kat, syg, r = sprawa
    assert orchestrator.router_wejscia(str(kat), syg)["wariant"] == "1c"

def test_selekcja_armaty(sprawa):
    kat, syg, r = sprawa
    for wid, typ in [("F1", "fakt"), ("N1", "norma"), ("S1", "skutek")]:
        r.dodaj_wezel(wid, typ, pewnosc="wysoka")
    r.dodaj_krawedz("F1", "N1", "wynika_z"); r.dodaj_krawedz("N1", "S1", "wzmacnia")
    a = orchestrator.selekcja_armaty(str(kat), syg)
    assert a["armata_glowna"]["ogniw"] >= 2

def test_samoocena_zawroc():
    assert orchestrator.samoocena({"min": 5}, {"min": 3})["decyzja"] == "ZAWROC"
