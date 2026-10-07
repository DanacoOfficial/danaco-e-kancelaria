# -*- coding: utf-8 -*-
"""
Testy F1 — warstwa agentowa: rejestr agentow, Strateg (selekcja armaty),
petla delegacji orkiestratora (deleguj / petla_scenariusza).
"""
import sys
from pathlib import Path

_KORZEN = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_KORZEN))

from danaco_agenci import rejestr_agentow as RA       # noqa: E402
from danaco_orchestrator import orchestrator as O      # noqa: E402
from danaco_strategia import strateg                   # noqa: E402
from danaco_kontrakty import kontrakty as K            # noqa: E402
from danaco_rejestr.rejestr import DanacoRejestr       # noqa: E402


# ── Rejestr agentow (1:1 z kontraktami) ──────────────────────────────────────

def test_rejestr_ma_agentow():
    # Kanon GEN3 (v1.2.0): 37 tożsamości agentów (34 + nowe komponenty
    # DanacoKorelacje/DanacoCompas/DanacoStreszczenia — moduły case/akta).
    assert len(RA.wszyscy()) == 37


def test_sekwencja_pelna_z_sentinelem():
    # Pełny tok: DanacoSedzia (próbny sąd) PO DanacoTrigger i PRZED DanacoStudio;
    # DanacoSentinel (krok niezależny — sonda dostępności LEX) PO DanacoLex i
    # PRZED DanacoSubsumpcja (audyt W-sekwencja-1). DanacoArmata (druga postawa
    # konfrontacji — audyt W-sekwencja-2/W-glebia-5) PO DanacoContra i PRZED
    # DanacoTrigger, by synteza miała przecięcia z najsilniejszą linią przeciwnika.
    s = RA.sekwencja_pelna()
    assert len(s) == 12
    assert s[0] == "DanacoWszczecie" and s[-1] == "DanacoGate"
    assert "DanacoSedzia" in s
    assert s[s.index("DanacoLex") + 1] == "DanacoSentinel"
    assert s.index("DanacoSentinel") < s.index("DanacoSubsumpcja")
    # konfrontacja dwoma spojrzeniami przed syntezą (Contra ‖ Armata → Trigger)
    assert s.index("DanacoContra") < s.index("DanacoArmata") < s.index("DanacoTrigger")


def test_kazdy_etap_agent_ma_kontrakt_1do1():
    for etap in RA.agenci_etapowi():
        a = RA.agent(etap)
        assert a["kontrakt"] == etap
        assert a["kontrakt"] in K.KONTRAKTY
        assert a["bramki"] == K.KONTRAKTY[etap]["bramki"]


def test_agent_lex_tozsamosc():
    a = RA.agent("DanacoLex")
    assert a["lacina"] == "Inquisitor iuris"
    assert a["skill"] == "danaco-lex"
    assert a["bramki"] == [3, 8]


def test_agent_modulowy_bez_kontraktu_progowego():
    a = RA.agent("DanacoTerminy")
    assert a["warstwa"] == "modul"
    assert a["kontrakt"] is None
    assert a["skill"] == "danaco-terminy"


def test_subsumpcja_rownolegla():
    assert RA.agent("DanacoSubsumpcja")["rownolegly_z"] == "DanacoFlow"
    assert RA.agent("DanacoFlow")["rownolegly_z"] == "DanacoSubsumpcja"


def test_nieznany_komponent():
    assert RA.agent("DanacoXYZ").get("_brak") is True


# ── Strateg = jedyne miejsce selekcji armaty; orkiestrator deleguje ──────────

def _zbuduj_graf(tmp_path):
    syg = "II K 1/26"
    r = DanacoRejestr(str(tmp_path), syg)
    r.init(metryka={"rezim": "karny", "rola": "obronca"})
    for wid, typ, pew in [("F1", "fakt", "wysoka"), ("N1", "norma", "srednia"),
                          ("O1", "orzeczenie", "wysoka"), ("S1", "skutek", "wysoka")]:
        r.dodaj_wezel(wid, typ, pewnosc=pew)
    r.dodaj_krawedz("F1", "N1", "wynika_z")
    r.dodaj_krawedz("N1", "O1", "wzmacnia")
    r.dodaj_krawedz("O1", "S1", "wzmacnia")
    return syg


def test_orchestrator_deleguje_armate_do_stratega(tmp_path):
    syg = _zbuduj_graf(tmp_path)
    a_orch = O.selekcja_armaty(str(tmp_path), syg)
    assert a_orch["armata_glowna"]["ogniw"] >= 1
    # ta sama funkcja po stronie Stratega
    a_str = strateg.selekcja_armaty(str(tmp_path), syg)
    assert a_str["armata_glowna"]["sila"] == a_orch["armata_glowna"]["sila"]


def test_armata_bez_grafu_zwraca_powod(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1")
    r.init(metryka={"rezim": "cywilny", "rola": "powod"})
    a = strateg.selekcja_armaty(str(tmp_path), "S/1")
    assert a.get("armata") is None and "powod" in a


# ── Petla delegacji: deleguj -> ocena -> DALEJ / ZAWROC / CZEKA ──────────────

def test_deleguj_czeka_gdy_etap_nierozpoczety(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/2")
    r.init(metryka={"rezim": "karny", "rola": "obronca"})
    w = O.deleguj(str(tmp_path), "S/2", "DanacoDiagnostic")
    assert w["decyzja"] == "CZEKA"
    assert w["agent"] == "agent_danacodiagnostic"


def test_deleguj_zawroc_gdy_progi_niespelnione(tmp_path):
    syg = "S/3"
    r = DanacoRejestr(str(tmp_path), syg)
    r.init(metryka={"rezim": "karny", "rola": "obronca"})
    r.zapisz_sekcje("fakty", [{"id": f"F{i}"} for i in range(5)], etap="DanacoDiagnostic")
    r.zapisz_sekcje("dowody", [{"id": "D1"}], etap="DanacoDiagnostic")
    w = O.deleguj(str(tmp_path), syg, "DanacoDiagnostic")
    assert w["decyzja"] == "ZAWROC"
    assert w["ocena"]["status"] == "FAIL"


def test_deleguj_dalej_dla_etapu_bez_progow(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/4")
    r.init(metryka={"rezim": "cywilny", "rola": "powod"})
    w = O.deleguj(str(tmp_path), "S/4", "DanacoReach")
    assert w["decyzja"] == "DALEJ"


def test_petla_zatrzymuje_na_pierwszym_braku(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/5")
    r.init(metryka={"rezim": "karny", "rola": "obronca"})
    wynik = O.petla_scenariusza(str(tmp_path), "S/5")
    # Metryka z init (top-level) jest widziana przez walidator (to samo źródło co
    # gate0/1) -> DanacoWszczecie przechodzi; pętla zatrzymuje się na diagnostyce (brak akt).
    assert wynik["kroki"][0]["agent"] == "agent_danacowszczecie"
    assert wynik["kroki"][0]["decyzja"] == "DALEJ"
    assert wynik["zatrzymano_na"] == "DanacoDiagnostic"
    assert wynik["decyzja_koncowa"] in ("CZEKA", "ZAWROC")


def test_deleguj_nieznany_komponent_to_blad(tmp_path):
    """Literówka w nazwie komponentu = BLAD wywołania (nie ciche BEZ_PROGOW/DALEJ)."""
    r = DanacoRejestr(str(tmp_path), "S/10")
    r.init(metryka={"rezim": "cywilny", "rola": "powod"})
    w = O.deleguj(str(tmp_path), "S/10", "DanacoLiterowka")
    assert w["decyzja"] == "BLAD" and w["ocena"]["status"] == "NIEZNANY_KOMPONENT"
    assert "DanacoLex" in w["dostepne"]
    petla = O.petla_scenariusza(str(tmp_path), "S/10",
                                sekwencja=["DanacoLiterowka", "DanacoWszczecie"])
    assert petla["decyzja_koncowa"] == "BLAD"
    assert petla["zatrzymano_na"] == "DanacoLiterowka" and len(petla["kroki"]) == 1


def test_deleguj_pisze_slad_do_logu(tmp_path):
    syg = "S/6"
    r = DanacoRejestr(str(tmp_path), syg)
    r.init(metryka={"rezim": "karny", "rola": "obronca"})
    O.deleguj(str(tmp_path), syg, "DanacoReach")
    log = r.odczytaj_log()
    zdarzenia = {w["zdarzenie"] for w in log}
    assert "AGENT_DELEGOWANY" in zdarzenia
    assert "AGENT_OCENA" in zdarzenia


# ── Klastry operacyjne — etapy analizy uruchamialne jako jednostka ───────────

def test_klastry_operacyjne_kompletne():
    """10 klastrów; każdy komponent klastra ma tożsamość w rejestrze agentów;
    wszystkie komponenty etapowe (KONTRAKTY) są pokryte klastrami."""
    assert len(K.KLASTRY_OPERACYJNE) == 10
    pokryte = set()
    for nazwa, d in K.KLASTRY_OPERACYJNE.items():
        assert d["komponenty"], nazwa
        for komp in d["komponenty"]:
            assert not RA.agent(komp).get("_brak"), f"{nazwa}: {komp} bez tożsamości"
            pokryte.add(komp)
    for etap in K.KONTRAKTY:
        assert etap in pokryte, f"etap {etap} poza klastrami"


def test_petla_klastra_niezany_klaster(tmp_path):
    w = O.petla_klastra(str(tmp_path), "S/7", "NieMaTakiego")
    assert w["_blad"] == "NIEZNANY_KLASTER" and "DanacoLex" in w["dozwolone"]


def test_petla_klastra_sterowanie_przechodzi(tmp_path):
    """Klaster sterowania (komponenty BEZ_PROGOW) przechodzi w całości — ślad w logu."""
    syg = "S/8"
    r = DanacoRejestr(str(tmp_path), syg)
    r.init(metryka={"rezim": "cywilny", "rola": "powod"})
    w = O.petla_klastra(str(tmp_path), syg, "DanacoControl")
    assert w["klaster"] == "DanacoControl" and w["decyzja_koncowa"] == "DALEJ"
    assert [k["komponent"] for k in w["kroki"]] == \
        K.KLASTRY_OPERACYJNE["DanacoControl"]["komponenty"]
    assert {z["zdarzenie"] for z in r.odczytaj_log()} >= {"AGENT_DELEGOWANY", "AGENT_OCENA"}


def test_petla_klastra_zatrzymuje_na_braku(tmp_path):
    """Etap analizy z niespełnionymi progami zatrzymuje się na komponencie z brakami."""
    syg = "S/9"
    r = DanacoRejestr(str(tmp_path), syg)
    r.init(metryka={"rezim": "karny", "rola": "obronca"})
    w = O.petla_klastra(str(tmp_path), syg, "DanacoDiagnostic")
    assert w["zatrzymano_na"] == "DanacoDiagnostic"
    assert w["decyzja_koncowa"] in ("CZEKA", "ZAWROC")
