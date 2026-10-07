# -*- coding: utf-8 -*-
"""
Testy F1 — warstwa kontraktu ZŁOŻONEGO etapu (danaco_kontrakty/etapy_runtime.py).

Kanon GEN3 (v1.2.0): 7 etapów case→delta; `sad` jest OSOBNYM etapem (komponent
DanacoSedzia), a DanacoSentinel jest modułem etapu `ratio`. Sprawdzają, że złożony
kontrakt każdego etapu komponuje się z istniejących danych (KONTRAKTY/MODUL_SKILLE/
MODULY_ZBIORCZE) z zachowaniem atrybucji progów per-komponent.
"""
import sys
from pathlib import Path

_KORZEN = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_KORZEN))

from danaco_kontrakty import etapy_runtime as ER   # noqa: E402
from danaco_kontrakty import kontrakty as K         # noqa: E402
from danaco_agenci import rejestr_agentow as RA      # noqa: E402


# ── Pipeline ─────────────────────────────────────────────────────────────────

def test_pipeline_ma_7_pozycji():
    assert len(ER.ETAPY_PIPELINE) == 7
    assert ER.ETAPY_PIPELINE == [
        "case", "akta", "ratio", "strategia", "sad", "redakcja", "delta"
    ]


def test_pozycja_pipeline_1do7_w_kolejnosci():
    for i, etap in enumerate(ER.ETAPY_PIPELINE, start=1):
        assert ER.kontrakt_etapu(etap)["pozycja_pipeline"] == i


def test_etapy_pipeline_pokrywaja_moduly_zbiorcze():
    for etap in ER.ETAPY_PIPELINE:
        assert etap in K.MODULY_ZBIORCZE


# ── Kompletność złożonego kontraktu dla każdego z 7 etapów ───────────────────

def test_kazdy_etap_ma_niepuste_sekcje_bramki_moduly():
    for etap in ER.ETAPY_PIPELINE:
        k = ER.kontrakt_etapu(etap)
        assert k["wymagane_sekcje"], f"{etap}: puste wymagane_sekcje"
        assert k["bramki"], f"{etap}: puste bramki"
        assert k["moduly"], f"{etap}: puste moduly"
        assert len(k["wymagane_sekcje"]) == len(set(k["wymagane_sekcje"]))
        assert len(k["bramki"]) == len(set(k["bramki"]))
        assert len(k["moduly"]) == len(set(k["moduly"]))


def test_artefakt_i_agent_obecne():
    for etap in ER.ETAPY_PIPELINE:
        k = ER.kontrakt_etapu(etap)
        assert k["artefakt"], f"{etap}: brak artefaktu"
        assert k["agent"] == "agent_etap_" + etap


def test_bramki_posortowane():
    for etap in ER.ETAPY_PIPELINE:
        b = ER.kontrakt_etapu(etap)["bramki"]
        assert b == sorted(b)


# ── ratio scala moduły prawa+subsumpcji (sentinel→lex→…→subsumpcja→flow) ──────

def test_ratio_scala_moduly():
    k = ER.kontrakt_etapu("ratio")
    assert k["moduly"] == [
        "DanacoSentinel", "DanacoLex", "DanacoOrzecznictwo",
        "DanacoZgodnosc", "DanacoSubsumpcja", "DanacoFlow",
    ]
    assert {"lex", "subsumpcje", "kreatywna"} <= set(k["wymagane_sekcje"])
    assert {3, 8} <= set(k["bramki"])


# ── sad: DanacoSedzia jest komponentem WŁASNEGO etapu (kanon GEN3) ───────────

def test_sad_zawiera_sedziego():
    k = ER.kontrakt_etapu("sad")
    assert k["moduly"] == ["DanacoSedzia"]
    assert "werdykt_sedziego" in k["wymagane_sekcje"]


def test_sedzia_tylko_w_etapie_sad():
    # Sędzia komponuje się WYŁĄCZNIE do etapu `sad`, nie do innych etapów.
    for etap in ER.ETAPY_PIPELINE:
        moduly = ER.kontrakt_etapu(etap)["moduly"]
        if etap == "sad":
            assert "DanacoSedzia" in moduly
        else:
            assert "DanacoSedzia" not in moduly


def test_strategia_nie_zawiera_sedziego():
    k = ER.kontrakt_etapu("strategia")
    assert "DanacoSedzia" not in k["moduly"]
    assert "DanacoTrigger" in k["moduly"]
    assert "DanacoContra" in k["moduly"]


# ── Atrybucja progów per-komponent zachowana ─────────────────────────────────

def test_progi_atrybucja_per_komponent():
    k = ER.kontrakt_etapu("ratio")
    progi = k["progi"]
    assert isinstance(progi, dict)
    assert "DanacoSubsumpcja" in progi
    assert "DanacoFlow" in progi
    assert progi["DanacoSubsumpcja"] == _oczekiwane_progi("DanacoSubsumpcja")
    assert "per_rygor" in progi["DanacoLex"]
    assert progi["DanacoLex"]["per_rygor"] == K.KONTRAKTY["DanacoLex"]["progi_per_rygor"]


def _oczekiwane_progi(komponent: str) -> dict:
    """Progi płaskie komponentu (+ per_rygor pod jawnym kluczem) — replika kompozytora."""
    out = dict(K.KONTRAKTY[komponent].get("progi", {}))
    if K.KONTRAKTY[komponent].get("progi_per_rygor"):
        out["per_rygor"] = K.KONTRAKTY[komponent]["progi_per_rygor"]
    return out


def test_diagnostyka_progi_diagnostic():
    k = ER.kontrakt_etapu("akta")
    assert "DanacoDiagnostic" in k["progi"]
    assert k["progi"]["DanacoDiagnostic"]["min_faktow"] == \
        K.KONTRAKTY["DanacoDiagnostic"]["progi"]["min_faktow"]


# ── Komponenty bez kontraktu pomijane defensywnie (ślad, nie wyjątek) ────────

def test_komponent_bez_kontraktu_pomijany_ze_sladem():
    # delta ma danaco-update/danaco-event (DanacoUpdate/DanacoEvent bez kontraktu).
    k = ER.kontrakt_etapu("delta")
    assert "DanacoUpdate" in k["pominiete"]
    assert "DanacoEvent" in k["pominiete"]
    assert "DanacoReach" in k["moduly"]
    assert k["wymagane_sekcje"]


def test_armata_bez_kontraktu_pomijana_w_strategii():
    k = ER.kontrakt_etapu("strategia")
    assert "DanacoArmata" in k["pominiete"]
    assert "DanacoArmata" not in k["moduly"]


# ── agent_etapu / skille_etapu ───────────────────────────────────────────────

def test_agent_etapu_stabilny_id():
    assert ER.agent_etapu("ratio") == "agent_etap_ratio"
    assert ER.agent_etapu("case") == "agent_etap_case"


def test_skille_etapu_to_slugi_modulow():
    sk = ER.skille_etapu("ratio")
    assert sk == [
        "danaco-sentinel", "danaco-lex", "danaco-orzecznictwo",
        "danaco-zgodnosc", "danaco-subsumpcja", "danaco-flow",
    ]
    for klucz in ER.kontrakt_etapu("ratio")["moduly"]:
        assert RA.agent(klucz)["skill"] in sk


def test_skille_etapu_bez_duplikatow_dla_kazdego_etapu():
    for etap in ER.ETAPY_PIPELINE:
        sk = ER.skille_etapu(etap)
        assert sk, f"{etap}: brak skilli"
        assert len(sk) == len(set(sk))


# ── Etap nieznany → ValueError ───────────────────────────────────────────────

def test_nieznany_etap_to_valueerror():
    import pytest
    with pytest.raises(ValueError):
        ER.kontrakt_etapu("nie-ma-takiego")
