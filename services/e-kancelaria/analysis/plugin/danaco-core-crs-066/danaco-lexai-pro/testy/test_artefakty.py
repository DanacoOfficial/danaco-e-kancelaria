#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — test_artifact_builder.py  [v8.2.1 PROFESSIONAL]
Testy ARTIFACT BUILDER — generator MAPA_SPRAWY i KARTA_KONTROLNA.
"""
import sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "skrypty"))
from generowanie_artefaktow import (
    build_mapa_sprawy, build_karta_kontrolna, run_lista_kontrolna
)

LOCK_STATES_CLEAR = {
    "FINAL_OPINION":    {"unlocked": True},
    "CENTRAL_DOCUMENT": {"unlocked": True},
    "REANALYSIS_AUDIT": {"unlocked": True},
}

def _full_state():
    return {
        "sygnatura": "I C 1234/2024",
        "sad_lub_organ": "Sąd Okręgowy w Katowicach",
        "etap": "odwoławcze",
        "rezim": "cywilny",
        "cel_procesowy": "Uchylenie wyroku i zasądzenie 87500 zł",
        "teoria_wybrana": True,
        "killer_path": {
            "killer_layer": 2,
            "kill_condition": "naruszenie art. 233 § 1 KPC",
            "kill_verified": True,
            "kill_strength": 8,
        },
        "sciezki_wygrywajace": {"path_priority": "A", "decision": "Złożyć apelację"},
        "blokady_aktywne": LOCK_STATES_CLEAR,
        "gate_0_passed": True,
        "gate_1_passed": True,
        "verified_output_applied": True,
        "data_conflicts_count": 0,
    }

def _register_with_args():
    return {
        "argumenty": [
            {
                "ar_id": "AR-001", "tresc": "Pozwany nie zapłacił faktury",
                "zrodlo": "akta", "doc_id": "D001",
                "sila": "hard", "funkcja": "główny",
                "status": "aktywny", "do_pisma": "TAK",
                "reconstruction": "niepotrzebna", "weryfikacja": "ZWERYFIKOWANY",
                "etap_dodania": "TRYB_ROZBUDOWY_AKT", "timestamp": "2026-01-01", "notatka": ""
            },
            {
                "ar_id": "AR-002", "tresc": "Sąd pominął dowód z umowy",
                "zrodlo": "analiza_modelu", "doc_id": "BRAK",
                "sila": "counterattack", "funkcja": "killer",
                "status": "aktywny", "do_pisma": "TAK",
                "reconstruction": "niepotrzebna", "weryfikacja": "ZWERYFIKOWANY",
                "etap_dodania": "TRYB_STRATEGIA", "timestamp": "2026-01-01", "notatka": ""
            },
        ]
    }

def _ledger_with_docs():
    return {
        "dokumenty": [
            {
                "dl_id": "DL-001", "nazwa": "Umowa sprzedaży", "typ": "główny",
                "doc_id": "D001", "status": "wgrany", "rola_w_pismie": "uzasadnienie",
                "argumenty": ["AR-001"], "etap_dodania": "", "timestamp": "2026-01-01", "notatka": ""
            },
            {
                "dl_id": "DL-002", "nazwa": "Faktura VAT", "typ": "dowód",
                "doc_id": "D002", "status": "wgrany", "rola_w_pismie": "załącznik",
                "argumenty": ["AR-001"], "etap_dodania": "", "timestamp": "2026-01-01", "notatka": ""
            },
        ]
    }


class TestPrePleadingCheck:

    def test_pelny_state_przechodzi(self):
        state = _full_state()
        state["material_do_pisma_istnieje"] = True
        result = run_lista_kontrolna(state, _register_with_args(), _ledger_with_docs())
        assert result["checks"]["final_opinion_lock_odblokowany"] is True
        assert result["checks"]["central_document_lock_odblokowany"] is True
        assert result["checks"]["killer_discovery_wykonany"] is True

    def test_brak_lockow_blokuje(self):
        state = {**_full_state(), "blokady_aktywne": {}}
        result = run_lista_kontrolna(state, {}, {})
        assert result["checks"]["final_opinion_lock_odblokowany"] is False
        assert result["all_passed"] is False

    def test_brak_killera_blokuje(self):
        state = {**_full_state(), "killer_path": None}
        result = run_lista_kontrolna(state, _register_with_args(), _ledger_with_docs())
        assert result["checks"]["killer_discovery_wykonany"] is False

    def test_brak_teorii_blokuje(self):
        state = {**_full_state(), "teoria_wybrana": False}
        result = run_lista_kontrolna(state, _register_with_args(), _ledger_with_docs())
        assert result["checks"]["rekomendacja_strategiczna_zatwierdzona"] is False

    def test_data_conflict_blokuje(self):
        state = {**_full_state(), "data_conflicts_count": 5}
        result = run_lista_kontrolna(state, _register_with_args(), _ledger_with_docs())
        assert result["checks"]["brak_data_conflict"] is False

    def test_reconstruction_wymagana_blokuje(self):
        reg = {"argumenty": [{
            "ar_id": "AR-001", "do_pisma": "TAK", "reconstruction": "wymagana",
            "weryfikacja": "ROBOCZY", "sila": "hard", "funkcja": "główny",
            "tresc": "test", "zrodlo": "akta", "doc_id": "D001",
            "status": "aktywny", "etap_dodania": "", "timestamp": "2026-01-01", "notatka": ""
        }]}
        result = run_lista_kontrolna(_full_state(), reg, {})
        assert result["checks"]["argumenty_do_pisma_po_reconstruction"] is False

    def test_passed_i_total_liczone(self):
        result = run_lista_kontrolna({}, {}, {})
        assert result["total"] == 13
        assert result["passed"] <= result["total"]


class TestMapaSpraway:

    def test_generuje_string(self):
        output = build_mapa_sprawy(_full_state(), _register_with_args(), _ledger_with_docs())
        assert isinstance(output, str)
        assert len(output) > 200

    def test_zawiera_sygnature(self):
        output = build_mapa_sprawy(_full_state(), _register_with_args(), _ledger_with_docs())
        assert "I C 1234/2024" in output

    def test_zawiera_14_sekcji(self):
        output = build_mapa_sprawy(_full_state(), _register_with_args(), _ledger_with_docs())
        for i in range(1, 15):
            assert f"{i}." in output, f"Brak sekcji {i}"

    def test_zawiera_killer_path(self):
        output = build_mapa_sprawy(_full_state(), _register_with_args(), _ledger_with_docs())
        assert "KILLER" in output.upper() or "PATH" in output

    def test_zawiera_ar_id(self):
        output = build_mapa_sprawy(_full_state(), _register_with_args(), _ledger_with_docs())
        assert "AR-001" in output

    def test_pusty_state_nie_crashuje(self):
        output = build_mapa_sprawy({}, {}, {})
        assert isinstance(output, str)


class TestKartaKontrolna:

    def test_generuje_string(self):
        output = build_karta_kontrolna(_full_state(), _register_with_args(), _ledger_with_docs())
        assert isinstance(output, str)
        assert len(output) > 200

    def test_zawiera_6_sekcji(self):
        output = build_karta_kontrolna(_full_state(), _register_with_args(), _ledger_with_docs())
        for i in range(1, 7):
            assert f"{i}." in output, f"Brak sekcji {i}"

    def test_zawiera_kontrole_przed_pismem(self):
        output = build_karta_kontrolna(_full_state(), _register_with_args(), _ledger_with_docs())
        assert "KONTROLA" in output.upper() or "TRYB_PISMO" in output

    def test_zawiera_locki(self):
        output = build_karta_kontrolna(_full_state(), _register_with_args(), _ledger_with_docs())
        assert "FINAL_OPINION" in output
        assert "CENTRAL_DOCUMENT" in output

    def test_pusty_state_nie_crashuje(self):
        output = build_karta_kontrolna({}, {}, {})
        assert isinstance(output, str)
