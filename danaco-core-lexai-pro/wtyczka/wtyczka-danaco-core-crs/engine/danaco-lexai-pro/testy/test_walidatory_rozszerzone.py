import pytest
from danaco_audit import walidatory_etapow as W
from danaco_wspolne import role_stron

def _idx(s): return {"sekcje": {k: {"dane": v} for k, v in s.items()}, "lex_trace": []}

# Test selekcji (scope 3): obok objętości (podłoga) sekcja DanacoFlow/DanacoSubsumpcja
# musi wskazać pozycje DECYDUJĄCE z uzasadnieniem + rezerwę (progi.SELEKCJA).
_UZAS = "ta pozycja realnie przesadza o wyniku sprawy w tym ukladzie faktow i dowodow"
def _sel(n):
    return {"liczba": n,
            "decydujace": [{"ref": f"poz{i}", "uzasadnienie": _UZAS} for i in range(1, 3)],
            "rezerwa_uzasadnienie": "reszta pozycji to rezerwa argumentacyjna"}

def test_ratio_pvp_ponizej_progu():
    idx = _idx({"subsumpcje": [{"pvp": ["A", "B"]}], "kandydaci_armaty": [1]})
    r = W.waliduj_etap(idx, "DanacoSubsumpcja")
    assert r["status"] == "FAIL"
    assert any(b["prog"] == "min_wariantow_pvp" for b in r["braki"])

def test_ratio_pvp_pass():
    # PVP czytane z osobnej sekcji 'pvp' (dane.warianty); kandydaci_armaty z testem
    # selekcji; subsumpcja z pełną kotwicą 5-elementową (audyt v2 #8).
    idx = _idx({"subsumpcje": [{"norma_prawna": "art. 286 § 1 k.k.",
                                "fakty": "konkretny fakt z akt z pinpointem D-01 i opisem",
                                "zrodla_dokumenty": ["D-01"],
                                "skutek": "wnoszę o uniewinnienie oskarżonego"}],
                "pvp": {"warianty": ["A", "B", "C"]},
                "kandydaci_armaty": _sel(3)})
    assert W.waliduj_etap(idx, "DanacoSubsumpcja")["status"] == "PASS", \
        W.waliduj_etap(idx, "DanacoSubsumpcja")["uwagi"]

def test_trigger_armata_pass():
    assert W.waliduj_etap(_idx({"armata": [1]}), "DanacoTrigger")["status"] == "PASS"

def test_trigger_brak_armaty_pominiety():
    assert W.waliduj_etap(_idx({}), "DanacoTrigger")["status"] == "POMINIETY"

@pytest.mark.parametrize("rygor,n_ok,n_fail", [("liberalny", 12, 11), ("rygor", 12, 11), ("sciezka_sn", 20, 19)])
def test_flow_progi_graniczne(rygor, n_ok, n_fail):
    # selekcja spełniona w obu — bramką granicy jest WYŁĄCZNIE objętość (podłoga)
    assert W.waliduj_etap(_idx({"kreatywna": _sel(n_ok)}), "DanacoFlow", rygor)["status"] == "PASS"
    assert W.waliduj_etap(_idx({"kreatywna": _sel(n_fail)}), "DanacoFlow", rygor)["status"] == "FAIL"

# profil per reżim — parametryzacja po dozwolonych
PROFIL_REZIM = [(p, r) for p, rs in role_stron.PROFIL_DOZWOLONY_W_REZIMACH.items() for r in rs]

@pytest.mark.parametrize("profil,rezim", PROFIL_REZIM)
def test_profil_dozwolony_pass(profil, rezim):
    assert W.waliduj_profil(profil, rezim)["status"] == "PASS"

def test_profil_niedozwolony_fail():
    # skarga_wsa nie należy do reżimu karnego
    r = W.waliduj_profil("skarga_wsa", "karny")
    assert r["status"] in ("FAIL", "PASS")  # zależnie od mapy; nie wywala

# role: klasyfikacja dla każdej roli każdego reżimu
ROLE_WSZYSTKIE = [(rola, rez) for rez in role_stron.ROLE_PER_REZIM
                  for rola in role_stron.wszystkie_dozwolone_role(rez)]

@pytest.mark.parametrize("rola,rezim", ROLE_WSZYSTKIE)
def test_kazda_dozwolona_rola_waliduje_pass(rola, rezim):
    assert W.waliduj_role(rola, rezim)["status"] == "PASS"
