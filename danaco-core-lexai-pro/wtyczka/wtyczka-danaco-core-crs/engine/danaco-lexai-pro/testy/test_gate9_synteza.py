# -*- coding: utf-8 -*-
"""
Testy bramki 9 — synteza i werdykt. Dziesiąty wiersz audytu scala wyniki bramek
0–8 (+pre-0) i niesie decyzję: status lustrzy werdykt, plan naprawczy z FAIL-i.
Wcześniej `gate_audyt` „0–9" zwracał tylko 0–8 (g==9 było no-op) — teraz jest realny.
"""

from danaco_audit import gate                       # noqa: E402
from danaco_rejestr.rejestr import DanacoRejestr     # noqa: E402

PASS, FAIL = "PASS", "FAIL"


# ── gate9() jako czysta synteza ──────────────────────────────────────────────
def test_gate9_lustrzy_dopuszczone():
    w = gate.gate9([{"gate": 0, "nazwa": "x", "status": PASS, "blokada": None, "uwagi": []}],
                   werdykt="DOPUSZCZONE", scoring=100)
    assert w["gate"] == 9 and w["status"] == PASS and w["blokada"] is None
    assert w["metryki"]["werdykt"] == "DOPUSZCZONE"


def test_gate9_zablokowane_jest_fail_krytyczna():
    wyniki = [{"gate": 2, "nazwa": "Pokrycie", "status": FAIL, "blokada": "KRYTYCZNA",
               "uwagi": ["teza bez dowodu: T1"]}]
    w = gate.gate9(wyniki, werdykt="ZABLOKOWANE", scoring=0)
    assert w["status"] == FAIL and w["blokada"] == "KRYTYCZNA"
    assert w["metryki"]["blokady_krytyczne"] == [2]
    # plan naprawczy wskazuje co i gdzie uzupełnić
    assert w["metryki"]["plan_naprawczy"][0]["gate"] == 2
    assert w["metryki"]["plan_naprawczy"][0]["do_uzupelnienia"]


def test_gate9_do_poprawy_jest_fail_srednia():
    wyniki = [{"gate": 6, "nazwa": "Styl", "status": FAIL, "blokada": "SREDNIA", "uwagi": ["hedging"]}]
    w = gate.gate9(wyniki, werdykt="DO_POPRAWY", scoring=80)
    assert w["status"] == FAIL and w["blokada"] == "SREDNIA"
    assert 6 in w["metryki"]["do_poprawy"]


def test_gate9_raportuje_pominiete():
    wyniki = [{"gate": 0, "nazwa": "Reżim", "status": PASS, "blokada": None, "uwagi": []},
              {"gate": 3, "nazwa": "LEX", "status": "POMINIETY", "blokada": None, "uwagi": []}]
    w = gate.gate9(wyniki, werdykt="DOPUSZCZONE", scoring=100)
    assert 3 in w["metryki"]["pominiete"]


# ── integracja z uruchom() ───────────────────────────────────────────────────
def _sprawa(tmp_path, rezim="cywilny"):
    rej = DanacoRejestr(str(tmp_path / "S"), "I C 1/25")
    rej.init(metryka={"rezim": rezim})
    return str(tmp_path / "S")


def test_pelny_audyt_zawiera_wiersz_9(tmp_path):
    kat = _sprawa(tmp_path)
    rap = gate.uruchom(kat, "I C 1/25")        # ktore=None → pełny 0–9
    gate_nry = [b["gate"] for b in rap["bramki"]]
    assert 9 in gate_nry
    wiersz9 = next(b for b in rap["bramki"] if b["gate"] == 9)
    assert wiersz9["nazwa"] == "Synteza i werdykt"
    assert wiersz9["metryki"]["werdykt"] == rap["werdykt"]


def test_audyt_wybranych_bramek_bez_9_nie_dokleja_syntezy(tmp_path):
    kat = _sprawa(tmp_path)
    rap = gate.uruchom(kat, "I C 1/25", ktore=[0])
    assert all(b["gate"] != 9 for b in rap["bramki"])


def test_audyt_z_jawna_9(tmp_path):
    kat = _sprawa(tmp_path)
    rap = gate.uruchom(kat, "I C 1/25", ktore=[0, 9])
    assert any(b["gate"] == 9 for b in rap["bramki"])
