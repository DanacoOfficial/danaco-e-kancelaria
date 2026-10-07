# -*- coding: utf-8 -*-
"""
Testy F5 — bramka pre-0: konflikt interesów i zgodność przyjęcia (Recepcja / DanacoIntake).
Najwcześniejsza kontrola toku: „czy wolno nam tę sprawę prowadzić" przed analizą.
"""
import sys
from pathlib import Path

_LEXAI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_LEXAI / "danaco_rejestr"))

from danaco_intake import konflikt as KF          # noqa: E402
from danaco_audit import gate                       # noqa: E402
from rejestr import DanacoRejestr                   # noqa: E402

_ZGODNE = {"identyfikacja_klienta": "KRS 0000123", "podstawa_rodo": "art. 6 ust. 1 lit. b"}


def _sprawa(root, podkat, sygnatura, metryka):
    rej = DanacoRejestr(str(root / podkat), sygnatura)
    rej.init(metryka=metryka)
    return rej


# ── zgodność przyjęcia (RODO + identyfikacja) ────────────────────────────────
def test_zgodnosc_komplet():
    m = {"klient": "Spółka X", **_ZGODNE}
    assert KF.sprawdz_zgodnosc_przyjecia(m)["ok"]


def test_zgodnosc_braki():
    r = KF.sprawdz_zgodnosc_przyjecia({"klient": "Spółka X"})
    assert not r["ok"]
    assert "identyfikacja_klienta" in r["braki"] and "podstawa_rodo" in r["braki"]


# ── konflikt interesów względem portfela ─────────────────────────────────────
def test_konflikt_reprezentacja_przeciw_klientowi(tmp_path):
    _sprawa(tmp_path, "A", "I C 1/25",
            {"rezim": "cywilny", "klient": "Spółka X", "przeciwnik": "Jan Kowalski", **_ZGODNE})
    _sprawa(tmp_path, "B", "I C 2/25",
            {"rezim": "cywilny", "klient": "Jan Kowalski", "przeciwnik": "Spółka X", **_ZGODNE})
    r = KF.sprawdz_konflikt(str(tmp_path / "B"), "I C 2/25", str(tmp_path))
    assert r["konflikt"] and r["sprawdzono"]
    typy = {k["typ"] for k in r["kolizje"]}
    assert "przeciw_klientowi" in typy or "klient_jako_przeciwnik" in typy


def test_brak_konfliktu_rozne_podmioty(tmp_path):
    _sprawa(tmp_path, "A", "I C 1/25",
            {"rezim": "cywilny", "klient": "Spółka X", "przeciwnik": "Jan Kowalski", **_ZGODNE})
    _sprawa(tmp_path, "B", "I C 2/25",
            {"rezim": "cywilny", "klient": "Anna Nowak", "przeciwnik": "Bank Z", **_ZGODNE})
    r = KF.sprawdz_konflikt(str(tmp_path / "B"), "I C 2/25", str(tmp_path))
    assert not r["konflikt"] and r["kolizje"] == []


def test_konflikt_po_identyfikatorze(tmp_path):
    # A: reprezentujemy ACME (NIP X). B: działamy PRZECIW "Acme Sp. z o.o." z tym samym NIP —
    # dopasowanie po identyfikatorze mimo innej pisowni nazwy.
    _sprawa(tmp_path, "A", "I C 1/25",
            {"rezim": "cywilny", "klient": "ACME", "klient_id": "NIP1112223344",
             "przeciwnik": "Jan Kowalski", **_ZGODNE})
    _sprawa(tmp_path, "B", "I C 2/25",
            {"rezim": "cywilny", "klient": "Anna Nowak",
             "przeciwnik": {"nazwa": "Acme Sp. z o.o.", "id": "NIP1112223344"}, **_ZGODNE})
    r = KF.sprawdz_konflikt(str(tmp_path / "B"), "I C 2/25", str(tmp_path))
    assert r["konflikt"]
    assert any(k["typ"] == "przeciw_klientowi" for k in r["kolizje"])


def test_konflikt_bez_portfela_pomija(tmp_path):
    _sprawa(tmp_path, "B", "I C 2/25", {"rezim": "cywilny", "klient": "X", "przeciwnik": "Y"})
    r = KF.sprawdz_konflikt(str(tmp_path / "B"), "I C 2/25", "")
    assert r["sprawdzono"] is False and r["konflikt"] is False


# ── ocena pre-0 (zapis sekcji + log) ─────────────────────────────────────────
def test_ocena_pre0_pass(tmp_path):
    _sprawa(tmp_path, "A", "I C 9/25", {"rezim": "cywilny", "klient": "Spółka X",
                                        "przeciwnik": "Jan Kowalski", **_ZGODNE})
    sek = KF.ocena_pre0(str(tmp_path / "A"), "I C 9/25", str(tmp_path))
    assert sek["status"] == "PASS" and sek["blokady"] == []
    rej = DanacoRejestr(str(tmp_path / "A"), "I C 9/25")
    assert rej.odczytaj_sekcje("konflikt") is not None
    assert any(w["zdarzenie"] == "PRE0_KONFLIKT" for w in rej.odczytaj_log())


def test_ocena_pre0_fail_konflikt_i_brak_rodo(tmp_path):
    _sprawa(tmp_path, "A", "I C 1/25", {"rezim": "cywilny", "klient": "Spółka X",
                                        "przeciwnik": "Jan Kowalski", **_ZGODNE})
    _sprawa(tmp_path, "B", "I C 2/25", {"rezim": "cywilny", "klient": "Jan Kowalski",
                                        "przeciwnik": "Spółka X"})  # brak RODO/identyfikacji
    sek = KF.ocena_pre0(str(tmp_path / "B"), "I C 2/25", str(tmp_path))
    assert sek["status"] == "FAIL"
    assert "KONFLIKT_INTERESOW" in sek["blokady"] and "BRAK_ZGODNOSCI_PRZYJECIA" in sek["blokady"]


# ── bramka pre-0 w DanacoGate ────────────────────────────────────────────────
def test_gate_pre0_pominiety_bez_sekcji(tmp_path):
    _sprawa(tmp_path, "A", "I C 0/25", {"rezim": "cywilny"})
    rap = gate.uruchom(str(tmp_path / "A"), "I C 0/25", ktore=["pre-0"])
    assert rap["bramki"][0]["status"] == "POMINIETY"


def test_gate_pre0_pass_po_ocenie(tmp_path):
    _sprawa(tmp_path, "A", "I C 9/25", {"rezim": "cywilny", "klient": "Spółka X",
                                        "przeciwnik": "Jan Kowalski", **_ZGODNE})
    KF.ocena_pre0(str(tmp_path / "A"), "I C 9/25", str(tmp_path))
    rap = gate.uruchom(str(tmp_path / "A"), "I C 9/25", ktore=["pre-0"])
    assert rap["bramki"][0]["status"] == "PASS"


def test_gate_pre0_fail_blokuje(tmp_path):
    _sprawa(tmp_path, "A", "I C 1/25", {"rezim": "cywilny", "klient": "Spółka X",
                                        "przeciwnik": "Jan Kowalski", **_ZGODNE})
    _sprawa(tmp_path, "B", "I C 2/25", {"rezim": "cywilny", "klient": "Jan Kowalski",
                                        "przeciwnik": "Spółka X"})
    KF.ocena_pre0(str(tmp_path / "B"), "I C 2/25", str(tmp_path))
    rap = gate.uruchom(str(tmp_path / "B"), "I C 2/25", ktore=["pre-0"])
    assert rap["bramki"][0]["status"] == "FAIL"
    assert rap["bramki"][0]["blokada"] == "KRYTYCZNA"
    assert rap["werdykt"] == "ZABLOKOWANE"


def test_default_audyt_nie_zawiera_pre0(tmp_path):
    # domyślny łańcuch 0–9 nie obejmuje pre-0 (kontrola wejścia, nie audyt pisma)
    _sprawa(tmp_path, "A", "I C 0/25", {"rezim": "cywilny"})
    rap = gate.uruchom(str(tmp_path / "A"), "I C 0/25")
    assert all(b["gate"] != "pre-0" for b in rap["bramki"])
