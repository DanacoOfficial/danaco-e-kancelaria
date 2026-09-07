def test_init_tworzy_pliki(sprawa):
    kat, syg, r = sprawa
    assert r.istnieje()
    assert (kat / ".danaco-rejestr" / ".danaco-index").exists()
    assert (kat / ".danaco-rejestr" / ".danaco-log").exists()

def test_sekcja_zapis_odczyt(sprawa):
    kat, syg, r = sprawa
    r.zapisz_sekcje("fakty", [{"id": "F1"}], etap="DanacoDiagnostic")
    from rejestr import DanacoRejestr
    assert DanacoRejestr(str(kat), syg).odczytaj_sekcje("fakty") == [{"id": "F1"}]

def test_log_append_only(sprawa):
    kat, syg, r = sprawa
    n0 = len(r.odczytaj_log())
    r.dopisz_log("TEST", etap="X")
    assert len(r.odczytaj_log()) == n0 + 1

def test_eksport_i_wersja(sprawa):
    kat, syg, r = sprawa
    f = kat / "danaco-canvas" / "a.pdf"; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(b"X")
    assert r.nastepna_wersja("analiza_prawna") == 1
    r.zarejestruj_eksport("analiza_prawna", f, wersja=1)
    from rejestr import DanacoRejestr
    assert DanacoRejestr(str(kat), syg).nastepna_wersja("analiza_prawna") == 2

def test_watek_dziedziczy_kontekst(sprawa):
    kat, syg, r = sprawa
    w = r.utworz_watek("zazalenie")
    assert w.istnieje()
    assert w._wczytaj_index().get("sprawa_glowna") == syg

def test_diff(sprawa):
    kat, syg, r = sprawa
    znacznik = r._wczytaj_index()["zaktualizowano"]
    import time; time.sleep(1)
    r.dopisz_log("NOWE", etap="X")
    assert r.diff(znacznik)["liczba_zdarzen"] >= 1


# ═══ Faza 1 to-be — integralność zapisu indexu (§7.1) i schemat /2 (§7.2) ═══
import json
from concurrent.futures import ThreadPoolExecutor


def test_dwoch_pisarzy_rownolegle_nie_gubi_sekcji(sprawa):
    """Lost update: dwa wątki (osobne instancje DanacoRejestr — jak dwa narzędzia
    serwera) piszą po 20 sekcji. Bez sekwencji blokada→świeży odczyt→zapis
    część sekcji ginęłaby przy os.replace przeplatających się pisarzy."""
    kat, syg, _ = sprawa
    from rejestr import DanacoRejestr

    def _pisarz(prefiks):
        r = DanacoRejestr(str(kat), syg)
        for i in range(20):
            r.zapisz_sekcje(f"{prefiks}_{i}", {"i": i}, etap="Test")

    with ThreadPoolExecutor(max_workers=2) as pula:
        f1 = pula.submit(_pisarz, "a")
        f2 = pula.submit(_pisarz, "b")
        f1.result(timeout=60); f2.result(timeout=60)

    sekcje = set(DanacoRejestr(str(kat), syg)._wczytaj_index()["sekcje"])
    oczekiwane = {f"{p}_{i}" for p in ("a", "b") for i in range(20)}
    assert oczekiwane <= sekcje, f"zgubione sekcje: {sorted(oczekiwane - sekcje)}"


def test_odzysk_z_bak_po_uszkodzonym_json(sprawa):
    """Uszkodzony .danaco-index → odczyt sięga po kopię .bak (stan sprzed
    ostatniego zapisu) i odnotowuje INDEX_ODZYSKANY w .danaco-log."""
    kat, syg, r = sprawa
    r.zapisz_sekcje("fakty", [{"id": "F1"}], etap="Test")     # .bak: stan po init
    r.zapisz_sekcje("zarzuty", ["Z1"], etap="Test")           # .bak: stan z 'fakty'
    r.sciezka_index.write_text("{to nie jest json", encoding="utf-8")

    from rejestr import DanacoRejestr
    r2 = DanacoRejestr(str(kat), syg)
    assert r2.odczytaj_sekcje("fakty") == [{"id": "F1"}], "odzysk z .bak nieudany"
    zdarzenia = [w["zdarzenie"] for w in r2.odczytaj_log()]
    assert "INDEX_ODZYSKANY" in zdarzenia
    # odzyskany stan jest utrwalony — kolejny odczyt nie wymaga ponownego odzysku
    assert json.loads(r2.sciezka_index.read_text(encoding="utf-8"))["sekcje"]


def test_uszkodzony_index_bez_bak_to_jawny_blad(tmp_path):
    from rejestr import DanacoRejestr, RejestrError
    r = DanacoRejestr(str(tmp_path), "I C 9/26")
    r.init(metryka={})
    r.sciezka_index.write_text("###", encoding="utf-8")
    r.sciezka_bak.unlink(missing_ok=True)
    import pytest
    with pytest.raises(RejestrError):
        DanacoRejestr(str(tmp_path), "I C 9/26")._wczytaj_index()


def _index_v1(syg):
    """Spreparowany index v1 — kształt sprzed wersjonowania (bez orkiestracja
    i wersja_sekcji)."""
    return {
        "schemat": "danaco-index/1",
        "sygnatura": syg,
        "watek": None,
        "utworzono": "2026-01-01T00:00:00+00:00",
        "zaktualizowano": "2026-01-01T00:00:00+00:00",
        "metryka": {"rezim": "cywilny"},
        "sekcje": {"fakty": {"dane": ["F1"], "etap": "X",
                             "zaktualizowano": "2026-01-01T00:00:00+00:00"}},
        "graf": {"wezly": [], "krawedzie": []},
        "lex_trace": [],
        "cien_przeciwnika": {"macierz": [], "zaktualizowano": None},
        "scoring": {},
        "eksporty": [],
    }


def test_migracja_v1_do_v2_przy_otwarciu(tmp_path):
    from rejestr import DanacoRejestr, SCHEMAT_INDEX, KAT_REJESTR, PLIK_INDEX
    baza = tmp_path / KAT_REJESTR
    baza.mkdir(parents=True)
    (baza / PLIK_INDEX).write_text(
        json.dumps(_index_v1("I C 7/26"), ensure_ascii=False), encoding="utf-8")

    r = DanacoRejestr(str(tmp_path), "I C 7/26")
    idx = r._wczytaj_index()
    assert idx["schemat"] == SCHEMAT_INDEX == "danaco-index/2"
    assert idx["orkiestracja"] == {}
    assert idx["wersja_sekcji"] == {}
    assert idx["sekcje"]["fakty"]["dane"] == ["F1"], "migracja zgubiła dane v1"
    # kopia stanu sprzed migracji + ślad w logu
    assert (baza / f"{PLIK_INDEX}.v1.bak").exists()
    zdarzenia = [w["zdarzenie"] for w in r.odczytaj_log()]
    assert "SCHEMAT_ZMIGROWANY" in zdarzenia
    # zmigrowany index utrwalony na dysku w schemacie /2
    na_dysku = json.loads(r.sciezka_index.read_text(encoding="utf-8"))
    assert na_dysku["schemat"] == "danaco-index/2"


def test_wersja_sekcji_rosnie_monotonicznie(sprawa):
    kat, syg, r = sprawa
    r.zapisz_sekcje("fakty", ["a"], etap="Test")
    r.zapisz_sekcje("fakty", ["b"], etap="Test")
    r.zapisz_sekcje("zarzuty", ["z"], etap="Test")
    from rejestr import DanacoRejestr
    idx = DanacoRejestr(str(kat), syg)._wczytaj_index()
    assert idx["wersja_sekcji"]["fakty"] == 2
    assert idx["wersja_sekcji"]["zarzuty"] == 1


def test_migracje_lancuch_i_nowszy_schemat():
    import migracje
    import pytest
    idx, kroki = migracje.migruj({"schemat": "danaco-index/1", "sekcje": {}})
    assert kroki == ["v1->v2"] and idx["schemat"] == "danaco-index/2"
    # idempotencja: migracja na bieżącym schemacie = brak kroków
    idx2, kroki2 = migracje.migruj(idx)
    assert kroki2 == []
    # brak znacznika = v1 (indexy sprzed wersjonowania)
    assert migracje.wersja_schematu(None) == 1
    with pytest.raises(ValueError):
        migracje.migruj({"schemat": "danaco-index/99"})
