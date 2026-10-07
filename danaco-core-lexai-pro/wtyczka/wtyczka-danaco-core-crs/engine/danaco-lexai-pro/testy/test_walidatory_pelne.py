import pytest
from danaco_audit import walidatory_etapow as W

def _idx(sekcje=None, metryka=None):
    return {"sekcje": {k: {"dane": v} for k, v in (sekcje or {}).items()},
            "metryka": metryka or {}, "lex_trace": []}

def test_case_pominiety_bez_metryki():
    assert W.waliduj_etap(_idx(metryka={}), "DanacoWszczecie")["status"] in ("PASS", "POMINIETY")

def test_gate_etap_zawsze_walidowalny():
    r = W.waliduj_etap(_idx(), "DanacoGate")
    assert r["status"] in ("PASS", "POMINIETY", "FAIL")

def test_reach_bez_progow():
    r = W.waliduj_etap(_idx(), "DanacoReach")
    assert r["status"] in ("PASS", "POMINIETY")

def test_studio_bez_wymaganych_sekcji():
    r = W.waliduj_etap(_idx(), "DanacoStudio")
    assert r["status"] in ("PASS", "POMINIETY", "FAIL")

@pytest.mark.parametrize("etap", ["DanacoWszczecie", "DanacoDiagnostic", "DanacoLex", "DanacoSubsumpcja",
                                  "DanacoFlow", "DanacoContra", "DanacoTrigger", "DanacoStudio",
                                  "DanacoGate", "DanacoReach"])
def test_kazdy_etap_zwraca_status(etap):
    r = W.waliduj_etap(_idx(metryka={"rezim": "karny"}), etap)
    assert r["status"] in ("PASS", "FAIL", "POMINIETY")
    assert r["etap"] == etap
