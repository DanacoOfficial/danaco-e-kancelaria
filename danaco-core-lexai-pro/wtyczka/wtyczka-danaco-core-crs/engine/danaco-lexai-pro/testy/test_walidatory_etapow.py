import pytest
from danaco_audit import walidatory_etapow as W
from danaco_kontrakty import kontrakty as K
from danaco_wspolne import role_stron

def _idx(sekcje=None, lex_trace=None):
    return {"sekcje": {k: {"dane": v} for k, v in (sekcje or {}).items()},
            "lex_trace": lex_trace or []}

# Test selekcji (scope 3, walidatory_etapow._test_selekcji): obok objętości
# (podłoga) sekcja DanacoFlow/DanacoSubsumpcja musi wskazać pozycje DECYDUJĄCE
# (≥ progi.SELEKCJA['min_decydujacych']) z uzasadnieniem (≥ min znaków) + rezerwa.
_UZAS = "ta pozycja realnie przesadza o wyniku sprawy w tym ukladzie faktow i dowodow"
def _sel(n):
    return {"liczba": n,
            "decydujace": [{"ref": f"poz{i}", "uzasadnienie": _UZAS} for i in range(1, 3)],
            "rezerwa_uzasadnienie": "reszta pozycji to rezerwa argumentacyjna"}

def test_diagnostic_pelne_pass():
    # audyt v2 #8: pełna dekonstrukcja = 6 wymiarów × ≥3 znaleziska (nie 1 wymiar
    # z 18 — to była atrapa „przeszedł objętością").
    idx = _idx({"fakty": [{"id": i} for i in range(30)],
                "dowody": [{"id": i} for i in range(15)],
                "korelacje": [1, 2, 3, 4, 5],
                "dekonstrukcja": [{"wymiar": f"W{i}", "znaleziska": [1, 2, 3]} for i in range(6)]})
    r = W.waliduj_etap(idx, "DanacoDiagnostic")
    assert r["status"] == "PASS", r["uwagi"]

def test_diagnostic_jeden_wymiar_18_znalezisk_fail():
    # audyt v2 #8: 18 znalezisk skupionych w 1 wymiarze NIE może przejść —
    # kontrakt wymaga 6 wymiarów (liczba_wymiarow_dekonstrukcji).
    idx = _idx({"fakty": [{"id": i} for i in range(30)],
                "dowody": [{"id": i} for i in range(15)],
                "korelacje": [1, 2, 3, 4, 5],
                "dekonstrukcja": [{"wymiar": "W1", "znaleziska": [1]*18}]})
    r = W.waliduj_etap(idx, "DanacoDiagnostic")
    assert r["status"] == "FAIL"
    assert any(b["prog"] == "liczba_wymiarow_dekonstrukcji" for b in r["braki"])

def test_diagnostic_za_malo_faktow_fail():
    idx = _idx({"fakty": [{"id": i} for i in range(10)], "dowody": [1]*15,
                "korelacje": [1]*5, "dekonstrukcja": [{"znaleziska": [1]*18}]})
    r = W.waliduj_etap(idx, "DanacoDiagnostic")
    assert r["status"] == "FAIL"
    assert any(b["prog"] == "min_faktow" and b["faktyczne"] == 10 for b in r["braki"])

def test_diagnostic_brak_danych_pominiety():
    r = W.waliduj_etap(_idx(), "DanacoDiagnostic")
    assert r["status"] == "POMINIETY"

@pytest.mark.parametrize("rygor", ["liberalny", "rygor", "sciezka_sn"])
def test_lex_progi_per_rygor_fail_gdy_zero(rygor):
    idx = _idx({"lex": {}, "cytaty": []}, lex_trace=[])
    r = W.waliduj_etap(idx, "DanacoLex", rygor)
    assert r["status"] == "FAIL"
    # liczba braków = liczba metod z progiem > 0
    prog = K.progi_lex(rygor)
    oczek = sum(1 for v in prog.values() if v > 0)
    assert len(r["braki"]) == oczek

def test_lex_pass_gdy_progi_spelnione():
    trace = ([{"metoda": "pokaz_artykul"}]*5 + [{"metoda": "wzmocnij"}]*10 +
             [{"metoda": "znajdz_linie"}]*3 + [{"metoda": "pokaz_komentarz"}]*2)
    idx = _idx({"lex": {}, "cytaty": [1]}, lex_trace=trace)
    r = W.waliduj_etap(idx, "DanacoLex", "rygor")
    assert r["status"] == "PASS", r["uwagi"]

def test_flow_kreatywna_sciezka_sn_wymaga_20():
    idx = _idx({"kreatywna": [1]*12})
    r = W.waliduj_etap(idx, "DanacoFlow", "sciezka_sn")
    assert r["status"] == "FAIL"
    assert any(b["wymagane"] == 20 for b in r["braki"])

def test_flow_kreatywna_rygor_12_pass():
    idx = _idx({"kreatywna": _sel(12)})           # objętość 12 (rygor) + test selekcji
    r = W.waliduj_etap(idx, "DanacoFlow", "rygor")
    assert r["status"] == "PASS", r["uwagi"]

def test_contra_min_kontrargumentow():
    # PASS wymaga teraz też macierzy ryzyka (≥3 pozycje) — „teza bez macierzy
    # ryzyka = niekompletna obrona" (kontrakt DanacoContra, audyt v2 #8).
    ok = _idx({"contra": [1]*6, "macierz_ryzyka": [1, 2, 3]})
    assert W.waliduj_etap(ok, "DanacoContra")["status"] == "PASS"
    assert W.waliduj_etap(_idx({"contra": [1]*3}), "DanacoContra")["status"] == "FAIL"

def test_contra_alias_sekcji_kontrargumenty():
    # audyt v2 #8 (klasa #1): producent zapisuje sekcję 'kontrargumenty', nie
    # 'contra' — walidator musi czytać przez alias.
    idx = _idx({"kontrargumenty": {"lista": [1]*6, "liczba": 6, "liczba_subsumpcji": 2},
                "macierz_ryzyka": [1, 2, 3]})
    assert W.waliduj_etap(idx, "DanacoContra")["status"] == "PASS"

def test_trigger_max_armaty_glownej():
    # audyt v2 #29: >2 armaty główne = FAIL (rozmycie strategii).
    ok = _idx({"armata": {"armata_glowna": [{"id": "G1"}]}})
    assert W.waliduj_etap(ok, "DanacoTrigger")["status"] == "PASS"
    zle = _idx({"armata": {"armata_glowna": [{"id": "G1"}, {"id": "G2"}, {"id": "G3"}]}})
    r = W.waliduj_etap(zle, "DanacoTrigger")
    assert r["status"] == "FAIL"
    assert any(b["prog"] == "max_kandydatow_armaty_glownej" for b in r["braki"])

def test_nieznany_etap_pominiety():
    assert W.waliduj_etap(_idx(), "DanacoXyz")["status"] == "POMINIETY"

# ── role w reżimie: parametryzacja po wszystkich reżimach ──
@pytest.mark.parametrize("rezim", list(role_stron.ROLE_PER_REZIM))
def test_role_aktywne_dopuszczalne(rezim):
    for rola in role_stron.dozwolone_role_aktywne(rezim):
        assert W.waliduj_role(rola, rezim)["status"] == "PASS"

@pytest.mark.parametrize("rezim", list(role_stron.ROLE_PER_REZIM))
def test_role_pasywne_dopuszczalne(rezim):
    for rola in role_stron.dozwolone_role_pasywne(rezim):
        assert W.waliduj_role(rola, rezim)["status"] == "PASS"

def test_rola_obca_rezimowi_fail():
    assert W.waliduj_role("obronca", "cywilny")["status"] == "FAIL"
    assert W.waliduj_role("powod", "karny")["status"] == "FAIL"

def test_rola_nieznany_rezim_fail():
    assert W.waliduj_role("ktokolwiek", "marsjanski")["status"] == "FAIL"

@pytest.mark.parametrize("profil", K.PROFILE_ZASKARZENIOWE)
def test_profil_zaskarzeniowy_flaga(profil):
    r = W.waliduj_profil(profil, "karny")
    if r["status"] == "PASS":
        assert r["zaskarzeniowy"] is True
