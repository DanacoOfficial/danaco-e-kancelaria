# -*- coding: utf-8 -*-
"""Integralność grafu sprawy (F4 to-be §7.3): zamknięte słowniki typów/relacji,
unikalność węzłów, końce krawędzi, atomowy dodaj_podgraf, graf_waliduj."""
import pytest
from danaco_graf import integralnosc as GI
from danaco_graf.integralnosc import BladGrafu
from rejestr import DanacoRejestr


def _r(tmp_path):
    r = DanacoRejestr(str(tmp_path), "II K 1/26")
    r.init(metryka={"rezim": "karny", "rola": "obronca"})
    return r


# ── dodaj_wezel ──────────────────────────────────────────────────────────────

def test_wezel_zly_typ(tmp_path):
    r = _r(tmp_path)
    with pytest.raises(BladGrafu) as e:
        r.dodaj_wezel("X1", "wymysl", pewnosc="wysoka")
    assert e.value.kod == "GRAF_ZLY_TYP_WEZLA"


def test_wezel_duplikat_inna_tresc_to_blad(tmp_path):
    r = _r(tmp_path)
    r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    with pytest.raises(BladGrafu) as e:
        r.dodaj_wezel("F1", "fakt", pewnosc="niska")
    assert e.value.kod == "GRAF_DUPLIKAT_WEZLA"


def test_wezel_duplikat_identyczny_idempotentny(tmp_path):
    """Powtórka przebiegu pipeline'u (ta sama treść) nie jest błędem."""
    r = _r(tmp_path)
    r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    w = r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    assert w.get("idempotentny") is True
    assert len(r._wczytaj_index()["graf"]["wezly"]) == 1


def test_aktualizuj_wezel_jawna_zmiana(tmp_path):
    r = _r(tmp_path)
    r.dodaj_wezel("F1", "fakt", pewnosc="niska")
    r.aktualizuj_wezel("F1", pewnosc="wysoka")
    wezel = r._wczytaj_index()["graf"]["wezly"][0]
    assert wezel["pewnosc"] == "wysoka"
    with pytest.raises(BladGrafu) as e:
        r.aktualizuj_wezel("NIE_MA")
    assert e.value.kod == "GRAF_BRAK_WEZLA"


# ── dodaj_krawedz ────────────────────────────────────────────────────────────

def test_krawedz_do_nieistniejacego_wezla(tmp_path):
    r = _r(tmp_path)
    r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    with pytest.raises(BladGrafu) as e:
        r.dodaj_krawedz("F1", "DUCH", "wynika_z")
    assert e.value.kod == "GRAF_BRAK_KONCA_KRAWEDZI"
    assert "DUCH" in e.value.szczegoly["brak"]


def test_krawedz_zla_relacja(tmp_path):
    r = _r(tmp_path)
    r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    r.dodaj_wezel("N1", "norma", pewnosc="wysoka")
    with pytest.raises(BladGrafu) as e:
        r.dodaj_krawedz("F1", "N1", "lubi")
    assert e.value.kod == "GRAF_ZLA_RELACJA"


def test_krawedz_duplikat(tmp_path):
    r = _r(tmp_path)
    r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    r.dodaj_wezel("N1", "norma", pewnosc="wysoka")
    r.dodaj_krawedz("F1", "N1", "wynika_z")
    # identyczny duplikat = idempotentny no-op
    w = r.dodaj_krawedz("F1", "N1", "wynika_z")
    assert w.get("idempotentny") is True
    assert len(r._wczytaj_index()["graf"]["krawedzie"]) == 1
    # ta sama trójka z innymi atrybutami = błąd
    with pytest.raises(BladGrafu) as e:
        r.dodaj_krawedz("F1", "N1", "wynika_z", waga=2)
    assert e.value.kod == "GRAF_DUPLIKAT_KRAWEDZI"


# ── dodaj_podgraf (atomowość) ────────────────────────────────────────────────

def test_podgraf_atomowy_blad_w_srodku_zero_zmian(tmp_path):
    """Błąd w środku podgrafu (krawędź do nieistniejącego węzła) nie zostawia
    częściowego zapisu — graf pozostaje dokładnie taki jak przed wywołaniem."""
    r = _r(tmp_path)
    r.dodaj_wezel("F0", "fakt", pewnosc="wysoka")
    przed = r._wczytaj_index()["graf"]
    with pytest.raises(BladGrafu):
        r.dodaj_podgraf(
            wezly=[{"id": "TP", "typ": "teza", "pewnosc": "srednia"},
                   {"id": "D1", "typ": "dowod", "pewnosc": "wysoka"}],
            krawedzie=[{"od": "D1", "do": "TP", "relacja": "udowadnia"},
                       {"od": "DUCH", "do": "TP", "relacja": "wzmacnia"}])
    po = DanacoRejestr(str(tmp_path), "II K 1/26")._wczytaj_index()["graf"]
    assert po == przed
    assert [w["id"] for w in po["wezly"]] == ["F0"]


def test_podgraf_sukces_jedna_mutacja(tmp_path):
    r = _r(tmp_path)
    w = r.dodaj_podgraf(
        wezly=[{"id": "TP", "typ": "teza", "pewnosc": "srednia"},
               {"id": "D1", "typ": "dowod", "pewnosc": "wysoka"},
               {"id": "F1", "typ": "fakt", "pewnosc": "wysoka"}],
        krawedzie=[{"od": "D1", "do": "TP", "relacja": "udowadnia"},
                   {"od": "F1", "do": "TP", "relacja": "wzmacnia"}])
    assert w["wezly_dodane"] == 3 and w["krawedzie_dodane"] == 2
    idx = r._wczytaj_index()
    assert len(idx["graf"]["wezly"]) == 3 and len(idx["graf"]["krawedzie"]) == 2
    assert any(z["zdarzenie"] == "PODGRAF_DODANY" for z in r.odczytaj_log())


def test_podgraf_zly_ksztalt_wejscia(tmp_path):
    r = _r(tmp_path)
    with pytest.raises(BladGrafu) as e:
        r.dodaj_podgraf(wezly=[{"id": "X"}], krawedzie=[])
    assert e.value.kod == "GRAF_ZLY_WEZEL_PODGRAFU"


# ── graf_waliduj ─────────────────────────────────────────────────────────────

def test_graf_waliduj_wykrywa_cykl_wynika_z():
    g = {"wezly": [{"id": "A", "typ": "fakt", "pewnosc": "wysoka"},
                   {"id": "B", "typ": "norma", "pewnosc": "wysoka"},
                   {"id": "C", "typ": "skutek", "pewnosc": "wysoka"}],
         "krawedzie": [{"od": "A", "do": "B", "relacja": "wynika_z"},
                       {"od": "B", "do": "C", "relacja": "wynika_z"},
                       {"od": "C", "do": "A", "relacja": "wynika_z"}]}
    rap = GI.graf_waliduj(g)
    assert rap["ok"] is False
    assert any(p["kod"] == "GRAF_CYKL_WYNIKA_Z" for p in rap["problemy"])


def test_graf_waliduj_sieroce_krawedzie_i_duplikaty():
    g = {"wezly": [{"id": "A", "typ": "fakt", "pewnosc": "wysoka"},
                   {"id": "A", "typ": "fakt", "pewnosc": "wysoka"}],
         "krawedzie": [{"od": "A", "do": "NIE_MA", "relacja": "wzmacnia"},
                       {"od": "A", "do": "NIE_MA", "relacja": "wzmacnia"}]}
    rap = GI.graf_waliduj(g)
    kody = {p["kod"] for p in rap["problemy"]}
    assert {"GRAF_SIEROCA_KRAWEDZ", "GRAF_DUPLIKAT_WEZLA",
            "GRAF_DUPLIKAT_KRAWEDZI"} <= kody
    assert rap["ok"] is False


def test_graf_waliduj_brak_pewnosci_to_ostrzezenie_nie_blad():
    g = {"wezly": [{"id": "TP", "typ": "teza"}], "krawedzie": []}
    rap = GI.graf_waliduj(g)
    assert rap["ok"] is True
    assert any(p["kod"] == "GRAF_WEZEL_BEZ_PEWNOSCI"
               and p["waga"] == "ostrzezenie" for p in rap["problemy"])


def test_graf_waliduj_zdrowy_graf_przez_rejestr(tmp_path):
    r = _r(tmp_path)
    r.dodaj_wezel("F1", "fakt", pewnosc="wysoka")
    r.dodaj_wezel("N1", "norma", pewnosc="srednia")
    r.dodaj_krawedz("F1", "N1", "wynika_z")
    rap = r.graf_waliduj()
    assert rap["ok"] is True and rap["problemy"] == []


# ── bramka 2 woła graf_waliduj przed oceną pokrycia ──────────────────────────

def test_gate2_fail_na_niespojnym_grafie(tmp_path):
    """Sieroca krawędź (wpisana ręcznie do indexu — z pominięciem mutatorów)
    = FAIL bramki 2 z czytelną uwagą o integralności."""
    from danaco_audit import gate
    r = _r(tmp_path)
    r.dodaj_wezel("TP", "teza", pewnosc="srednia")
    r.dodaj_wezel("D1", "dowod", pewnosc="wysoka")
    r.dodaj_krawedz("D1", "TP", "udowadnia")
    r._zmodyfikuj(lambda idx: idx["graf"]["krawedzie"].append(
        {"od": "DUCH", "do": "TP", "relacja": "wzmacnia"}))
    rap = gate.uruchom(str(tmp_path), "II K 1/26", ktore=[2])
    b = rap["bramki"][0]
    assert b["status"] == "FAIL" and b["blokada"] == "KRYTYCZNA"
    assert any("integralnosc grafu" in u for u in b["uwagi"])


def test_gate2_pass_na_spojnym_grafie(tmp_path):
    from danaco_audit import gate
    r = _r(tmp_path)
    r.dodaj_podgraf(
        wezly=[{"id": "TP", "typ": "teza", "pewnosc": "srednia"},
               {"id": "D1", "typ": "dowod", "pewnosc": "wysoka"}],
        krawedzie=[{"od": "D1", "do": "TP", "relacja": "udowadnia"}])
    rap = gate.uruchom(str(tmp_path), "II K 1/26", ktore=[2])
    assert rap["bramki"][0]["status"] == "PASS"
