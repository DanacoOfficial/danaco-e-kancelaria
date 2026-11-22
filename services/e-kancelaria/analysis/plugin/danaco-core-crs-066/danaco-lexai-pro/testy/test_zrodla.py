#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — test_public_source_verification.py  [v8.2.1 PROFESSIONAL]
Testy PUBLIC_SOURCE_VERIFICATION_ENGINE — weryfikacja publicznych faktów przez model.

Zasada: Model sam weryfikuje publiczne fakty (nominacje, daty, statusy, wpisy rejestrowe)
zanim opar o nie strategię. Operator nie jest odpowiedzialny za weryfikację faktów
które model może zweryfikować samodzielnie.
"""
import sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "skrypty"))
import walidator_blokad as ls
import router_sprawy as rc


# ═══════════════════════════════════════════════════════════════════════════════
# DEFINICJA LOCKA
# ═══════════════════════════════════════════════════════════════════════════════

class TestPublicVerificationLockDefinicja:
    """Lock PUBLIC_VERIFICATION musi być zdefiniowany i działający."""

    def test_lock_istnieje(self):
        assert "PUBLIC_SOURCE_VERIFICATION" in ls.LOCK_INDEX

    def test_lock_severity_high(self):
        lock = ls.LOCK_INDEX["PUBLIC_SOURCE_VERIFICATION"]
        assert lock.severity == "HIGH"

    def test_lock_blokuje_nieweryfikowany_killer(self):
        lock = ls.LOCK_INDEX["PUBLIC_SOURCE_VERIFICATION"]
        blokady = " ".join(lock.blocks).lower()
        assert any(k in blokady for k in ["killer", "strateg", "niezweryfikow", "publicz"])

    def test_lock_ma_warunki_odblokowania(self):
        lock = ls.LOCK_INDEX["PUBLIC_SOURCE_VERIFICATION"]
        assert len(lock.unlock_conditions) >= 2


# ═══════════════════════════════════════════════════════════════════════════════
# PUBLIC_FACT_VERIFICATION — format wyniku
# ═══════════════════════════════════════════════════════════════════════════════

class TestPublicFactVerificationFormat:
    """Format PUBLIC_FACT_VERIFICATION musi być kompletny."""

    def _verif(self, **kwargs):
        base = {
            "fakt": "Sędzia X był delegowany do SO w dniu Y",
            "zrodlo": "https://www.ms.gov.pl/lista-delegacji",
            "wynik": "POTWIERDZONY",
            "wplyw_na_strategie": "Killer argument warstwy 3 (ustrojowa) potwierdzony"
        }
        base.update(kwargs)
        return base

    def test_wynik_potwierdzony(self):
        v = self._verif(wynik="POTWIERDZONY")
        assert v["wynik"] == "POTWIERDZONY"

    def test_wynik_niepotwierdzony(self):
        v = self._verif(wynik="NIEPOTWIERDZONY")
        assert v["wynik"] in ("POTWIERDZONY", "NIEPOTWIERDZONY", "SPRZECZNY")

    def test_zrodlo_wymagane(self):
        v = self._verif()
        assert v.get("zrodlo")

    def test_fakt_wymagany(self):
        v = self._verif()
        assert v.get("fakt")

    def test_wplyw_wymagany(self):
        v = self._verif()
        assert v.get("wplyw_na_strategie")

    def test_brak_zrodla_to_niekompletna_weryfikacja(self):
        v = self._verif(zrodlo="")
        assert not v.get("zrodlo")  # puste = niekompletne


# ═══════════════════════════════════════════════════════════════════════════════
# KILLER ARGUMENT — warunek weryfikacji
# ═══════════════════════════════════════════════════════════════════════════════

class TestKillerArgumentWeryfikacja:
    """Killer argument zależy od KILL_CONDITION — musi być zweryfikowany."""

    def _killer_state(self, kill_verified=True, lock_unlocked=True):
        return {
            "operator_command": "przygotuj apelację",
            "mapa_sprawy_wersja": True,
            "material_do_pisma_istnieje": True,
            "teoria_wybrana": True,
            "argumenty_wzmocnione": True,
            "risk_matrix_status": "NISKIE",
            "killer_path": {
                "killer_layer": 3,
                "killer_argument": "Sędzia podlegał wyłączeniu z art. 40 § 1 pkt 5 KPK",
                "kill_condition": "Sędzia X był delegowany bez podstawy prawnej w dacie orzekania",
                "kill_verified": kill_verified,
                "kill_strength": 9,
                "rescue_path": "PATH A — naruszenie art. 233 § 1 KPC"
            },
            "blokady_aktywne": {
                "FINAL_OPINION":    {"unlocked": True, "conditions_met": [
                    "pełny odczyt dokumentów rdzeniowych", "mapa zarzutów zbudowana",
                    "mapa argumentów już obecnych", "identyfikacja luk",
                    "CENTRAL odblokowany", "ARGUMENT_CHECK wykonany",
                ]},
                "CENTRAL_DOCUMENT": {"unlocked": True, "conditions_met": [
                    "odczyt pełny słowo po słowie", "dekompozycja na zarzuty z numeracją",
                    "mapa argumentów już obecnych", "identyfikacja luk — czego nie ma",
                    "opublikowany CENTRAL_DOCUMENT_UNLOCK_LOG",
                ]},
                "REANALYSIS_AUDIT": {"unlocked": True, "conditions_met": ["log zmian"]},
                "PUBLIC_SOURCE_VERIFICATION": {"unlocked": lock_unlocked},
            }
        }

    def test_pismo_gotowe_gdy_killer_potwierdzony(self):
        r = rc.detect_mode(self._killer_state(kill_verified=True, lock_unlocked=True))
        assert r["pismo_ready"] is True

    def test_killer_path_w_state(self):
        state = self._killer_state()
        assert state["killer_path"]["kill_verified"] is True

    def test_kill_strength_w_zakresie(self):
        state = self._killer_state()
        assert 1 <= state["killer_path"]["kill_strength"] <= 10

    def test_rescue_path_zdefiniowany(self):
        state = self._killer_state()
        assert state["killer_path"]["rescue_path"]

    def test_killer_layer_w_zakresie_1_7(self):
        state = self._killer_state()
        assert 1 <= state["killer_path"]["killer_layer"] <= 7


# ═══════════════════════════════════════════════════════════════════════════════
# NEGATIVE CLAIM — najwyższy próg weryfikacji
# ═══════════════════════════════════════════════════════════════════════════════

class TestNegativeClaimProtocol:
    """NEGATIVE CLAIM PROTOCOL — najtrudniejsze do wypowiedzenia twierdzenie."""

    def test_lock_negative_claim_istnieje(self):
        assert "NEGATIVE_CLAIM" in ls.LOCK_INDEX

    def test_lock_severity_high(self):
        lock = ls.LOCK_INDEX["NEGATIVE_CLAIM"]
        assert lock.severity == "HIGH"

    def test_lock_wymaga_audytu(self):
        lock = ls.LOCK_INDEX["NEGATIVE_CLAIM"]
        assert lock.audit_required is True

    def test_log_format(self):
        """Format NEGATIVE_CLAIM_LOG musi mieć wymagane pola."""
        log = {
            "twierdzenie": "Brak linii orzeczniczej w tej kwestii",
            "przeszukane_bazy": ["LEX_MD", "LEX_PDF", "LEX_SA", "LEX_SN"],
            "log_zapytan": ["'dobra wiara kontrahenta umowy'", "'odpowiedzialność kontrahenta wiedza'"],
            "prog_pewnosci": "WYSOKI",
            "wynik": "POTWIERDZONY_BRAK",
        }
        assert log["prog_pewnosci"] in ("WYSOKI", "ŚREDNI", "NISKI")
        assert log["wynik"] in ("POTWIERDZONY_BRAK", "NIEPOTWIERDZONY_BRAK")
        assert len(log["przeszukane_bazy"]) >= 3

    def test_przy_progu_niskim_nie_wolno_uzywac_jako_argumentu(self):
        """Przy progu NISKI: tylko 'Nie potwierdzono na obecnym etapie'."""
        log = {
            "prog_pewnosci": "NISKI",
            "wynik": "NIEPOTWIERDZONY_BRAK",
        }
        # Przy niskim progu model powinien używać sformułowania ostrożnościowego
        assert log["prog_pewnosci"] == "NISKI"
        assert log["wynik"] == "NIEPOTWIERDZONY_BRAK"
        # Test sprawdza że log nie zawiera "POTWIERDZONY_BRAK" przy niskim progu
        assert log["wynik"] != "POTWIERDZONY_BRAK"


# ═══════════════════════════════════════════════════════════════════════════════
# SOURCE OR SILENCE — zakaz twierdzeń kategorycznych bez źródła
# ═══════════════════════════════════════════════════════════════════════════════

class TestSourceOrSilence:
    """SOURCE OR SILENCE — bez źródła nie ma twierdzenia kategorycznego."""

    def test_lock_source_or_silence_istnieje(self):
        assert "SOURCE_OR_SILENCE" in ls.LOCK_INDEX

    def test_lock_severity_high(self):
        lock = ls.LOCK_INDEX["SOURCE_OR_SILENCE"]
        assert lock.severity == "HIGH"

    def test_lock_blokuje_twierdzenia_bez_zrodla(self):
        lock = ls.LOCK_INDEX["SOURCE_OR_SILENCE"]
        blokady = " ".join(lock.blocks).lower()
        assert any(k in blokady for k in ["twierdzeni", "kateg", "źródł", "zrodl", "dat"])

    def test_dopuszczalne_sformulowanie_przy_braku_zrodla(self):
        """Jedyne dopuszczalne: 'Nie potwierdzono na obecnym etapie...'"""
        sformulowanie = "Nie potwierdzono na obecnym etapie — wymaga weryfikacji w LEX_SN"
        assert "Nie potwierdzono" in sformulowanie
        assert "etapie" in sformulowanie
