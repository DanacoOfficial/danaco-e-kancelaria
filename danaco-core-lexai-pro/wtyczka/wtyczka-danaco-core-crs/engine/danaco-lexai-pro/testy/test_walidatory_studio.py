# -*- coding: utf-8 -*-
"""
Testy wymuszania kontraktu DanacoStudio (PISMO_LINT) — wcześniej martwa abstrakcja.
Walidator faktycznie liczy: elementy briefu (11), linie pisma (≥15), odwołania do ról
stron (≥3), zdania warunkowe (≤3), linie wypunktowane (≤3).
"""

from danaco_audit import walidatory_etapow as W   # noqa: E402
from danaco_kontrakty import kontrakty as K        # noqa: E402


def _idx(sekcje=None):
    return {"sekcje": {k: {"dane": v} for k, v in (sekcje or {}).items()},
            "metryka": {}, "lex_trace": []}


def test_studio_pominiety_bez_briefu_i_pisma():
    assert W.waliduj_etap(_idx(), "DanacoStudio")["status"] == "POMINIETY"


def test_studio_brief_ponizej_11_elementow_fail():
    r = W.waliduj_etap(_idx({"brief": {"elementy": [f"E{i}" for i in range(5)]}}), "DanacoStudio")
    assert r["status"] == "FAIL"
    assert any(b["prog"] == "liczba_elementow_briefu" and b["faktyczne"] == 5 for b in r["braki"])


def test_studio_brief_komplet_11_pass():
    r = W.waliduj_etap(_idx({"brief": {"elementy": [f"E{i}" for i in range(11)]}}), "DanacoStudio")
    assert r["status"] == "PASS"


def _pismo_ok():
    # ≥15 linii, ≥3 odwołania do ról, 0 warunkowych, 0 wypunktowań
    linie = ["Powód dochodzi roszczenia od pozwanego."] + \
            [f"Twierdzenie nr {i} oparte na materiale dowodowym." for i in range(13)] + \
            ["Pozwany nie wykazał okoliczności przeciwnych."]
    return "\n".join(linie)


def test_studio_pismo_spelnia_progi_pass():
    r = W.waliduj_etap(_idx({"brief": {"elementy": [f"E{i}" for i in range(11)]},
                             "pismo": {"tekst": _pismo_ok()}}), "DanacoStudio")
    assert r["status"] == "PASS", r["uwagi"]


def test_studio_pismo_za_krotkie_i_bez_rol_fail():
    r = W.waliduj_etap(_idx({"brief": {"elementy": [f"E{i}" for i in range(11)]},
                             "pismo": {"tekst": "Krótki tekst.\nDruga linia."}}), "DanacoStudio")
    assert r["status"] == "FAIL"
    progi_braki = {b["prog"] for b in r["braki"]}
    assert "min_linii_pisma" in progi_braki
    assert "min_odwolan_do_rol_stron" in progi_braki


def test_studio_max_warunkowych_i_wypunktowan():
    tekst = _pismo_ok() + "\n" + "\n".join([
        "Jeżeli sąd uzna, jeśli przyjmie, gdyby ocenił, o ile zważy.",  # 4 warunkowe > 3
        "- punkt jeden", "- punkt dwa", "- punkt trzy", "- punkt cztery",  # 4 wypunktowania > 3
    ])
    r = W.waliduj_etap(_idx({"brief": {"elementy": [f"E{i}" for i in range(11)]},
                             "pismo": {"tekst": tekst}}), "DanacoStudio")
    assert r["status"] == "FAIL"
    braki = {b["prog"]: b for b in r["braki"]}
    assert braki["max_zdan_warunkowych"]["kierunek"] == "max"
    assert braki["max_linii_wypunktowanych"]["kierunek"] == "max"


def test_progi_studio_pochodza_z_kontraktu():
    p = K.KONTRAKTY["DanacoStudio"]["progi"]
    assert p["liczba_elementow_briefu"] == 11
    assert p["min_linii_pisma"] == 15 and p["min_odwolan_do_rol_stron"] == 3
    assert p["max_zdan_warunkowych"] == 3 and p["max_linii_wypunktowanych"] == 3
