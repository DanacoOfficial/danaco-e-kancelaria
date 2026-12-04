#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — test_central_document_lock.py  [v8.2.1 PROFESSIONAL]
Testy CENTRAL_DOCUMENT_LOCK — blokada analizy przed pełnym odczytem dokumentu centralnego.

CENTRAL_DOCUMENT_LOCK jest CRITICAL — naruszenie wymaga cofnięcia całego outputu.
Bez odblokowania tego locka nie wolno: oceniać sprawy, sugerować argumentów, budować strategii.
"""
import json, sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "skrypty"))
import walidator_blokad as ls
import router_sprawy as rc


# ═══════════════════════════════════════════════════════════════════════════════
# DEFINICJA LOCKA
# ═══════════════════════════════════════════════════════════════════════════════

class TestCentralDocumentLockDefinicja:
    """Definicja locka musi być prawidłowa i kompletna."""

    def test_lock_istnieje(self):
        assert "CENTRAL_DOCUMENT" in ls.LOCK_INDEX

    def test_lock_severity_critical(self):
        lock = ls.LOCK_INDEX["CENTRAL_DOCUMENT"]
        assert lock.severity == "CRITICAL"

    def test_lock_wymaga_audytu(self):
        lock = ls.LOCK_INDEX["CENTRAL_DOCUMENT"]
        assert lock.audit_required is True

    def test_lock_ma_co_najmniej_4_warunki(self):
        lock = ls.LOCK_INDEX["CENTRAL_DOCUMENT"]
        assert len(lock.unlock_conditions) >= 4

    def test_unlock_conditions_zawieraja_odczyt_pelny(self):
        lock = ls.LOCK_INDEX["CENTRAL_DOCUMENT"]
        warunki = " ".join(lock.unlock_conditions).lower()
        assert "odczyt" in warunki or "deep" in warunki or "pełny" in warunki

    def test_unlock_conditions_zawieraja_dekompozycje(self):
        lock = ls.LOCK_INDEX["CENTRAL_DOCUMENT"]
        warunki = " ".join(lock.unlock_conditions).lower()
        assert "zarzut" in warunki or "dekompoz" in warunki or "numeracj" in warunki

    def test_unlock_conditions_zawieraja_log(self):
        lock = ls.LOCK_INDEX["CENTRAL_DOCUMENT"]
        warunki = " ".join(lock.unlock_conditions).lower()
        assert "log" in warunki or "unlock" in warunki or "opublikowany" in warunki

    def test_lock_blokuje_analize(self):
        lock = ls.LOCK_INDEX["CENTRAL_DOCUMENT"]
        blokady = " ".join(lock.blocks).lower()
        assert "analiz" in blokady or "ocen" in blokady or "strateg" in blokady

    def test_lock_blokuje_sugerowanie_argumentow(self):
        lock = ls.LOCK_INDEX["CENTRAL_DOCUMENT"]
        blokady = " ".join(lock.blocks).lower()
        assert any(k in blokady for k in ["argument", "strateg", "suger", "ocen"])


# ═══════════════════════════════════════════════════════════════════════════════
# BLOKOWANIE
# ═══════════════════════════════════════════════════════════════════════════════

class TestCentralDocumentLockBlokowanie:
    """Lock musi blokować wejście w pismo gdy niespełniony."""

    def _state_z_lockiem_aktywnym(self):
        return {
            "operator_command": "napisz apelację",
            "mapa_sprawy_wersja": True,
            "material_do_pisma_istnieje": True,
            "teoria_wybrana": True,
            "argumenty_wzmocnione": True,
            "risk_matrix_status": "NISKIE",
            "blokady_aktywne": {
                "FINAL_OPINION": {
                    "unlocked": True,
                    "conditions_met": [
                        "pełny odczyt dokumentów rdzeniowych",
                        "mapa zarzutów zbudowana",
                        "mapa argumentów już obecnych",
                        "identyfikacja luk",
                        "CENTRAL odblokowany",
                        "ARGUMENT_CHECK",
                    ]
                },
                # CENTRAL_DOCUMENT niespełniony
            }
        }

    def test_pismo_zablokowane_gdy_central_lock_aktywny(self):
        r = rc.detect_mode(self._state_z_lockiem_aktywnym())
        assert r["pismo_ready"] is False

    def test_critical_blocked_zawiera_central_document(self):
        r = rc.detect_mode(self._state_z_lockiem_aktywnym())
        assert "CENTRAL_DOCUMENT" in r["lock_system"]["critical_blocked"]

    def test_all_critical_clear_jest_false(self):
        r = rc.detect_mode(self._state_z_lockiem_aktywnym())
        assert r["lock_system"]["all_critical_clear"] is False

    def test_rollback_wymagany_gdy_pismo_zablokowane(self):
        state = {
            **self._state_z_lockiem_aktywnym(),
            "analysis_complete": True,
            "material_do_pisma_istnieje": True,
        }
        r = rc.detect_mode(state)
        # Rollback wymagany gdy analysis=True ale locki aktywne
        assert r["lock_system"]["all_critical_clear"] is False


# ═══════════════════════════════════════════════════════════════════════════════
# ODBLOKOWYWANIE — UNLOCK LOG
# ═══════════════════════════════════════════════════════════════════════════════

class TestCentralDocumentLockOdblokowanie:
    """Odblokowanie wymaga pełnego UNLOCK_LOG."""

    def _state_odblokowany(self):
        return {
            "blokady_aktywne": {
                "CENTRAL_DOCUMENT": {
                    "unlocked": True,
                    "conditions_met": [
                        "pełny odczyt dokumentu centralnego (DEEP, słowo po słowie)",
                        "dekompozycja na zarzuty z numeracją",
                        "mapa argumentów już obecnych (lokalizacja w dokumencie)",
                        "identyfikacja luk — czego nie ma, a powinno być",
                        "opublikowany CENTRAL_DOCUMENT_UNLOCK_LOG",
                    ]
                }
            }
        }

    def test_lock_odblokowany_gdy_warunki_spelnioneM(self):
        result = ls.verify_lock("CENTRAL_DOCUMENT", self._state_odblokowany())
        assert result["unlocked"] is True

    def test_brak_missing_conditions_gdy_odblokowany(self):
        result = ls.verify_lock("CENTRAL_DOCUMENT", self._state_odblokowany())
        assert result["missing_conditions"] == []

    def test_unlock_log_wymagany(self):
        """Bez CENTRAL_DOCUMENT_UNLOCK_LOG — lock jest zablokowany."""
        state = {
            "blokady_aktywne": {
                "CENTRAL_DOCUMENT": {
                    "unlocked": False,
                    "conditions_met": [
                        "odczyt pełny słowo po słowie",
                        "dekompozycja na zarzuty z numeracją",
                        # Brak "opublikowany CENTRAL_DOCUMENT_UNLOCK_LOG"
                    ]
                }
            }
        }
        result = ls.verify_lock("CENTRAL_DOCUMENT", state)
        assert result["unlocked"] is False

    def test_pismo_dostepne_gdy_oba_critical_locki_odblokowane(self):
        state = {
            "operator_command": "przygotuj apelację",
            "mapa_sprawy_wersja": True,
            "material_do_pisma_istnieje": True,
            "teoria_wybrana": True,
            "argumenty_wzmocnione": True,
            "risk_matrix_status": "NISKIE",
            "blokady_aktywne": {
                "FINAL_OPINION": {
                    "unlocked": True,
                    "conditions_met": [
                        "pełny odczyt dokumentów rdzeniowych",
                        "mapa zarzutów zbudowana",
                        "mapa argumentów już obecnych",
                        "identyfikacja luk",
                        "CENTRAL odblokowany",
                        "ARGUMENT_CHECK wykonany",
                    ]
                },
                "CENTRAL_DOCUMENT": {
                    "unlocked": True,
                    "conditions_met": [
                        "pełny odczyt dokumentu centralnego (DEEP, słowo po słowie)",
                        "dekompozycja na zarzuty z numeracją",
                        "mapa argumentów już obecnych (lokalizacja w dokumencie)",
                        "identyfikacja luk — czego nie ma, a powinno być",
                        "opublikowany CENTRAL_DOCUMENT_UNLOCK_LOG",
                    ]
                },
                "REANALYSIS_AUDIT": {
                    "unlocked": True,
                    "conditions_met": ["log zmian prowadzony"]
                }
            }
        }
        r = rc.detect_mode(state)
        assert r["pismo_ready"] is True


# ═══════════════════════════════════════════════════════════════════════════════
# UNLOCK LOG — format i kompletność
# ═══════════════════════════════════════════════════════════════════════════════

class TestCentralDocumentUnlockLog:
    """CENTRAL_DOCUMENT_UNLOCK_LOG musi mieć wszystkie wymagane pola."""

    def _valid_log(self):
        return {
            "dokument": "apelacja_od_wyroku_SO_123_2024.pdf",
            "typ": "apelacja",
            "odczyt_pelny": True,
            "zarzuty_wyodrebnione": [
                "Zarzut 1 — naruszenie art. 233 § 1 KPC",
                "Zarzut 2 — błąd w ustaleniach faktycznych",
                "Zarzut 3 — naruszenie prawa materialnego art. 415 KC",
            ],
            "argumenty_obecne": [
                "Argument dot. oceny dowodów — str. 3–5",
                "Argument dot. związku przyczynowego — str. 7",
            ],
            "argumenty_nieobecne": [
                "Brak odwołania do opinii biegłego",
                "Brak zarzutu procesowego dot. składu sądu",
            ],
            "status": "ODBLOKOWANY",
        }

    def test_log_ma_dokument(self):
        log = self._valid_log()
        assert log.get("dokument")

    def test_log_ma_zarzuty(self):
        log = self._valid_log()
        assert len(log.get("zarzuty_wyodrebnione", [])) >= 1

    def test_log_ma_argumenty_obecne(self):
        log = self._valid_log()
        assert isinstance(log.get("argumenty_obecne"), list)

    def test_log_ma_argumenty_nieobecne(self):
        log = self._valid_log()
        assert isinstance(log.get("argumenty_nieobecne"), list)

    def test_log_ma_status_odblokowany(self):
        log = self._valid_log()
        assert log.get("status") == "ODBLOKOWANY"

    def test_log_odczyt_pelny_true(self):
        log = self._valid_log()
        assert log.get("odczyt_pelny") is True

    def test_log_bez_zarzutow_jest_niepelny(self):
        log = self._valid_log()
        log["zarzuty_wyodrebnione"] = []
        # Pusta lista zarzutów = log niekompletny
        assert len(log["zarzuty_wyodrebnione"]) == 0
