from rejestr import DanacoRejestr

def test_metryka_aktualizacja(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init(metryka={"rezim": "karny"})
    r.aktualizuj_metryke({"forum": "SO Bielsko"})
    r2 = DanacoRejestr(str(tmp_path), "S/1")
    assert r2._wczytaj_index()["metryka"]["forum"] == "SO Bielsko"

def test_wiele_wersji_eksportu(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init()
    f = tmp_path / "danaco-canvas" / "a.pdf"; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(b"X")
    for i in range(3):
        r.zarejestruj_eksport("pismo", f, wersja=r.nastepna_wersja("pismo"))
    assert DanacoRejestr(str(tmp_path), "S/1").nastepna_wersja("pismo") == 4

def test_eksport_ma_hash(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init()
    f = tmp_path / "danaco-canvas" / "a.pdf"; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(b"DANE")
    w = r.zarejestruj_eksport("analiza", f, wersja=1)
    assert len(w["sha256"]) == 64

def test_watek_izolacja(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init(metryka={"rezim": "karny"})
    r.zapisz_sekcje("fakty", [1, 2, 3], etap="X")
    w = r.utworz_watek("zazalenie")
    w.zapisz_sekcje("zarzuty", ["z1"], etap="Z")
    # wątek ma swoje sekcje, główny niezmieniony
    assert DanacoRejestr(str(tmp_path), "S/1").odczytaj_sekcje("zarzuty") is None
    assert w.odczytaj_sekcje("zarzuty") == ["z1"]
    assert w._wczytaj_index()["sprawa_glowna"] == "S/1"

def test_watek_dziedziczy_graf(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init()
    r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    w = r.utworz_watek("egzekucja")
    assert w._wczytaj_index()["dziedziczony_graf"]["wezly"]

def test_log_kolejnosc(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init()
    r.dopisz_log("A", etap="X"); r.dopisz_log("B", etap="X")
    zd = [w["zdarzenie"] for w in r.odczytaj_log()]
    assert zd.index("A") < zd.index("B")

def test_projekcja_liczy_sekcje(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init()
    r.zapisz_sekcje("fakty", [1], etap="X"); r.zapisz_sekcje("lex", {}, etap="Y")
    pr = r.projekcja()
    assert "fakty" in pr["sekcje"] and "lex" in pr["sekcje"]

def test_index_w_rejestr_nie_w_aktach(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init()
    assert (tmp_path / ".danaco-rejestr" / ".danaco-index").exists()
    # akta (poziom katalogu sprawy) nie zawierają pliku operacyjnego
    assert not (tmp_path / ".danaco-index").exists()


# ── poprawka B3: odzysk z .bak + migracja schematu nie niszczy kopii ─────────
def test_odzysk_z_bak_plus_migracja_nie_niszczy_bak(tmp_path):
    """Poprawka B3: gdy plik główny jest USZKODZONY, a odzysk idzie z `.bak`
    w starym schemacie, migracja nie może (a) robić kopii migracyjnej
    `.vN.bak` z uszkodzonego pliku głównego (copy2) ani (b) nadpisywać
    zdrowego `.bak` uszkodzoną treścią (`aktualizuj_bak=True`)."""
    import json
    from rejestr import SCHEMAT_INDEX
    r = DanacoRejestr(str(tmp_path), "I C 5/26")
    r.init(metryka={"rezim": "cywilny"})
    # zdrowy .bak w STARYM schemacie (v1) — jedyne źródło odzysku
    idx = json.loads(r.sciezka_index.read_text(encoding="utf-8"))
    idx["schemat"] = "danaco-index/1"
    idx.pop("orkiestracja", None); idx.pop("wersja_sekcji", None)
    r.sciezka_bak.write_text(json.dumps(idx, ensure_ascii=False), encoding="utf-8")
    # uszkodzony plik główny (np. przerwany zapis)
    r.sciezka_index.write_text("{uszkodzony JSON", encoding="utf-8")

    odczyt = DanacoRejestr(str(tmp_path), "I C 5/26")._wczytaj_index()
    assert odczyt["schemat"] == SCHEMAT_INDEX
    assert "orkiestracja" in odczyt and "wersja_sekcji" in odczyt
    # (a) kopia migracyjna .v1.bak niesie treść ODZYSKANĄ (poprawny JSON),
    #     nie bajty uszkodzonego pliku głównego
    kopia = r.sciezka_index.parent / ".danaco-index.v1.bak"
    assert kopia.exists()
    assert json.loads(kopia.read_text(encoding="utf-8"))["schemat"] == "danaco-index/1"
    # (b) zdrowy .bak NIE został nadpisany uszkodzoną treścią
    json.loads(r.sciezka_bak.read_text(encoding="utf-8"))
    # plik główny utrwalony w bieżącym schemacie
    assert json.loads(r.sciezka_index.read_text(encoding="utf-8"))["schemat"] == SCHEMAT_INDEX
