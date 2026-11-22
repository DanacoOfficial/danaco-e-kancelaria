#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — test_session_relock.py  [v8.2.1 PROFESSIONAL]
Testy SESSION RELOCK — utrzymanie reżimu przez całą długą sesję.

Zasada: Model nie dryfuje po długiej sesji. Reżim zdefiniowany na początku
obowiązuje do końca. SESSION RELOCK odświeża stan przed każdym przejściem etapu.
"""
import json, sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "skrypty"))
import relock_sesji as sr


# ═══════════════════════════════════════════════════════════════════════════════
# DEFINICJE ETAPÓW
# ═══════════════════════════════════════════════════════════════════════════════

class TestEtapyDefinicja:
    """Wszystkie 5 etapów musi być zdefiniowane z wymaganiami."""

    def test_wszystkie_5_etapow_istnieje(self):
        etapy = list(sr.ETAP_REQUIREMENTS.keys())
        assert "TRYB_ROZBIORU_SPRAWY" in etapy
        assert "TRYB_ROZBUDOWY_AKT" in etapy
        assert "TRYB_STRATEGIA" in etapy
        assert "TRYB_KONSOLIDACJA" in etapy
        assert "TRYB_PISMO" in etapy

    def test_kazdy_etap_ma_artefakty(self):
        for etap, req in sr.ETAP_REQUIREMENTS.items():
            assert "artefakty" in req, f"{etap} nie ma zdefiniowanych artefaktów"
            assert isinstance(req["artefakty"], list)

    def test_kazdy_etap_ma_warunki(self):
        for etap, req in sr.ETAP_REQUIREMENTS.items():
            assert "warunki_do_przejscia" in req, f"{etap} nie ma warunków"

    def test_tryb_konsolidacja_ma_najwyzsze_wymagania(self):
        konsolidacja = sr.ETAP_REQUIREMENTS["TRYB_KONSOLIDACJA"]
        assert len(konsolidacja["artefakty"]) >= 4

    def test_tryb_pismo_wymaga_pack_pismo(self):
        pismo = sr.ETAP_REQUIREMENTS["TRYB_PISMO"]
        artefakty = " ".join(pismo["artefakty"]).lower()
        assert "pack_pismo" in artefakty or "pleading" in artefakty


# ═══════════════════════════════════════════════════════════════════════════════
# SESSION RELOCK CHECK — generacja raportu
# ═══════════════════════════════════════════════════════════════════════════════

class TestSessionRelockCheck:
    """SESSION_RELOCK_CHECK musi generować poprawny raport stanu."""

    def _state(self, etap="TRYB_ROZBIORU_SPRAWY", **kwargs):
        base = {
            "etap_sesji": etap,
            "rezim": "cywilny",
            "sygnatura": "I C 123/2024",
            "profil": "STANDARD",
            "mapa_sprawy_wersja": False,
            "analysis_complete": False,
            "material_do_pisma_istnieje": False,
            "blokady_aktywne": {},
        }
        base.update(kwargs)
        return base

    def _register(self, n=0):
        return {"argumenty": [{"ar_id": f"AR-{i:03d}", "status": "aktywny", "do_pisma": "NIE",
                               "reconstruction": "niepotrzebna", "weryfikacja": "ROBOCZY",
                               "funkcja": "główny"} for i in range(1, n+1)]}

    def _ledger(self, n=0):
        return {"dokumenty": [{"dl_id": f"DL-{i:03d}", "status": "wgrany",
                               "rola_w_pismie": "uzasadnienie"} for i in range(1, n+1)]}

    def test_check_generuje_wynik(self):
        state = self._state()
        result = sr.run_relock(state, self._register(), self._ledger())
        assert isinstance(result, dict)

    def test_check_zawiera_etap(self):
        state = self._state(etap="TRYB_ROZBIORU_SPRAWY")
        result = sr.run_relock(state, self._register(), self._ledger())
        assert result.get("etap_aktualny") == "TRYB_ROZBIORU_SPRAWY"

    def test_check_zawiera_liczbe_argumentow(self):
        state = self._state()
        result = sr.run_relock(state, self._register(3), self._ledger())
        reg = result.get("rejestr_argumentow")
        assert reg is not None and reg.get("total") == 3

    def test_check_zawiera_liczbe_dokumentow(self):
        state = self._state()
        result = sr.run_relock(state, self._register(), self._ledger(4))
        led = result.get("dokumenty")
        assert led is not None and led.get("total") == 4

    def test_check_zawiera_brakujace_elementy(self):
        state = self._state()
        result = sr.run_relock(state, self._register(), self._ledger())
        assert "missing_artefakty" in result or "missing_warunki" in result

    def test_check_zawiera_gotowos_do_nastepnego_etapu(self):
        state = self._state()
        result = sr.run_relock(state, self._register(), self._ledger())
        assert "gotowy_do_nastepnego_etapu" in result

    def test_etap_rozbioru_nie_wymaga_pack_pismo(self):
        state = self._state(etap="TRYB_ROZBIORU_SPRAWY")
        result = sr.run_relock(state, self._register(), self._ledger())
        missing = str(result.get("missing_artefakty", []))
        assert "pack_pismo" not in missing.lower()


# ═══════════════════════════════════════════════════════════════════════════════
# PRZEJŚCIE ETAPÓW
# ═══════════════════════════════════════════════════════════════════════════════

class TestPrzejscieEtapow:
    """Przejście między etapami wymaga spełnienia warunków."""

    def test_rozbioru_do_rozbudowy_wymaga_rdzenia(self):
        req = sr.ETAP_REQUIREMENTS["TRYB_ROZBIORU_SPRAWY"]
        warunki = " ".join(req["warunki_do_przejscia"]).lower()
        assert any(k in warunki for k in ["rdzeń", "rdzen", "materiał", "rozpoznan"])

    def test_rozbudowy_do_strategii_wymaga_materialu(self):
        req = sr.ETAP_REQUIREMENTS["TRYB_ROZBUDOWY_AKT"]
        warunki = " ".join(req["warunki_do_przejscia"]).lower()
        assert any(k in warunki for k in ["komplet", "linia", "brak nowych", "załadow"])

    def test_strategii_do_konsolidacji_wymaga_zatwierdzenia(self):
        req = sr.ETAP_REQUIREMENTS["TRYB_STRATEGIA"]
        warunki = " ".join(req["warunki_do_przejscia"]).lower()
        assert any(k in warunki for k in ["zatwierdzeni", "zamknięt", "operator", "koncepcj"])

    def test_konsolidacji_do_pisma_wymaga_artefaktow(self):
        req = sr.ETAP_REQUIREMENTS["TRYB_KONSOLIDACJA"]
        warunki = " ".join(req["warunki_do_przejscia"]).lower()
        assert any(k in warunki for k in ["mapa", "karta", "check", "artefakt", "full"])

    def test_tryb_strategia_wymaga_killer_discovery(self):
        req = sr.ETAP_REQUIREMENTS["TRYB_STRATEGIA"]
        artefakty = " ".join(req["artefakty"]).lower()
        assert any(k in artefakty for k in ["killer", "winning", "decision", "litigation"])


# ═══════════════════════════════════════════════════════════════════════════════
# LOCKI I ETAPY
# ═══════════════════════════════════════════════════════════════════════════════

class TestLockiEtapow:
    """Każdy etap ma odpowiednie locki do sprawdzenia."""

    def test_etap_rozbudowy_sprawdza_central_document(self):
        req = sr.ETAP_REQUIREMENTS["TRYB_ROZBUDOWY_AKT"]
        locki = req.get("locki", [])
        assert "CENTRAL_DOCUMENT" in locki

    def test_etap_strategii_sprawdza_final_opinion(self):
        req = sr.ETAP_REQUIREMENTS["TRYB_STRATEGIA"]
        locki = req.get("locki", [])
        assert "FINAL_OPINION" in locki

    def test_etap_konsolidacji_sprawdza_oba_critical(self):
        req = sr.ETAP_REQUIREMENTS["TRYB_KONSOLIDACJA"]
        locki = req.get("locki", [])
        assert "FINAL_OPINION" in locki
        assert "CENTRAL_DOCUMENT" in locki
