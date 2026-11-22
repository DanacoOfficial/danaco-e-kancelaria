#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — test_final_opinion_lock.py  [v8.2.1 PROFESSIONAL]
Testy FINAL_OPINION_LOCK — blokada oceny końcowej przed pełnym opanowaniem materiału.

FINAL_OPINION_LOCK jest CRITICAL — naruszenie wymaga cofnięcia całego outputu.
"""
import json, sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "skrypty"))
import router_sprawy as rc
import walidator_blokad as ls


class TestFinalOpinionLockDefinition:
    """Definicja locka musi być prawidłowa."""

    def test_lock_istnieje(self):
        assert "FINAL_OPINION" in ls.LOCK_INDEX

    def test_lock_severity_critical(self):
        lock = ls.LOCK_INDEX["FINAL_OPINION"]
        assert lock.severity == "CRITICAL"

    def test_lock_wymaga_audytu(self):
        lock = ls.LOCK_INDEX["FINAL_OPINION"]
        assert lock.audit_required is True

    def test_lock_ma_warunki_odblokowania(self):
        lock = ls.LOCK_INDEX["FINAL_OPINION"]
        assert len(lock.unlock_conditions) >= 5

    def test_lock_blokuje_ocene_koncowa(self):
        lock = ls.LOCK_INDEX["FINAL_OPINION"]
        blokady = " ".join(lock.blocks).lower()
        assert "ocena" in blokady or "strategia" in blokady or "rekomendacja" in blokady

    def test_lock_blokuje_prognoze(self):
        lock = ls.LOCK_INDEX["FINAL_OPINION"]
        blokady = " ".join(lock.blocks).lower()
        assert any(kw in blokady for kw in ["prognoz", "wynik", "ocena", "strategia"])


class TestFinalOpinionLockBlokowanie:
    """Lock musi blokować TRYB_PISMO gdy niespełniony."""

    def _state_z_lockiem_aktywnym(self, komenda="napisz apelację"):
        return {
            "operator_command": komenda,
            "mapa_sprawy_wersja": True,
            "material_do_pisma_istnieje": True,
            "teoria_wybrana": True,
            "argumenty_wzmocnione": True,
            "risk_matrix_status": "NISKIE",
            "blokady_aktywne": {
                # FINAL_OPINION nie odblokowany
                "CENTRAL_DOCUMENT": {"unlocked": True},
                "REANALYSIS_AUDIT": {"unlocked": True},
            }
        }

    def _state_z_lockiem_odblokowanym(self, komenda="napisz apelację"):
        return {
            "operator_command": komenda,
            "mapa_sprawy_wersja": True,
            "material_do_pisma_istnieje": True,
            "teoria_wybrana": True,
            "argumenty_wzmocnione": True,
            "risk_matrix_status": "NISKIE",
            "blokady_aktywne": {
                "FINAL_OPINION": {"unlocked": True, "conditions_met": [
                    "pełny odczyt dokumentów rdzeniowych",
                    "mapa zarzutów zbudowana",
                    "mapa argumentów zbudowana",
                    "CENTRAL_DOCUMENT_LOCK odblokowany",
                    "ARGUMENT_ALREADY_PRESENT_CHECK wykonany",
                ]},
                "CENTRAL_DOCUMENT": {"unlocked": True},
                "REANALYSIS_AUDIT": {"unlocked": True},
            }
        }

    def test_zablokowany_blokuje_pismo(self):
        state = self._state_z_lockiem_aktywnym()
        result = rc.detect_mode(state)
        assert result["pismo_ready"] is False

    def test_zablokowany_w_critical_blocked(self):
        state = self._state_z_lockiem_aktywnym()
        result = rc.detect_mode(state)
        assert "FINAL_OPINION" in result["lock_system"]["critical_blocked"]

    def test_odblokowany_pozwala_pismo(self):
        state = self._state_z_lockiem_odblokowanym()
        result = rc.detect_mode(state)
        assert result["pismo_ready"] is True

    def test_odblokowany_nie_w_critical_blocked(self):
        state = self._state_z_lockiem_odblokowanym()
        result = rc.detect_mode(state)
        assert "FINAL_OPINION" not in result["lock_system"]["critical_blocked"]


class TestFinalOpinionLockVerify:
    """Weryfikacja stanu locka przez lock_status."""

    def test_verify_odblokowany(self):
        state = {
            "blokady_aktywne": {
                "FINAL_OPINION": {
                    "unlocked": True,
                    "conditions_met": [
                        "pełny odczyt dokumentów rdzeniowych",
                        "mapa zarzutów zbudowana",
                        "mapa argumentów zbudowana",
                        "CENTRAL_DOCUMENT_LOCK odblokowany",
                        "ARGUMENT_ALREADY_PRESENT_CHECK wykonany",
                    ],
                    "audit_log": "2026-03-19"
                }
            }
        }
        result = ls.verify_lock("FINAL_OPINION", state)
        assert result["unlocked"] is True
        assert "ODBLOKOWANY" in result["verdict"]

    def test_verify_zablokowany_brak_warunkow(self):
        result = ls.verify_lock("FINAL_OPINION", {})
        assert result["unlocked"] is False
        assert "ZABLOKOWANY" in result["verdict"]
        assert len(result["missing_conditions"]) > 0

    def test_verify_zablokowany_niepelne_warunki(self):
        state = {
            "blokady_aktywne": {
                "FINAL_OPINION": {
                    "unlocked": False,
                    "conditions_met": ["pełny odczyt dokumentów rdzeniowych"],
                }
            }
        }
        result = ls.verify_lock("FINAL_OPINION", state)
        assert result["unlocked"] is False
        assert len(result["missing_conditions"]) > 0

    def test_unlock_log_wymagany(self):
        lock = ls.LOCK_INDEX["FINAL_OPINION"]
        assert lock.audit_required is True

    def test_zmiana_stanowiska_wymuszona_blokowana(self):
        """REANALYSIS_AUDIT musi istnieć jako osobna blokada zmian wymuszona."""
        assert "REANALYSIS_AUDIT" in ls.LOCK_INDEX
        reanalysis = ls.LOCK_INDEX["REANALYSIS_AUDIT"]
        assert reanalysis.severity == "CRITICAL"
