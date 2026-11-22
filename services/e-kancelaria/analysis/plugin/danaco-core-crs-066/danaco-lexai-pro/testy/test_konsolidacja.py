#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro — test_consolidation_stage.py  [v8.2.1 PROFESSIONAL]
Testy CASE CONSOLIDATION STAGE — etap 4, PRE-PLEADING FULL CHECK, artefakty.

Zasada: Konsolidacja jest obowiązkową kontrolą między strategią a pismem.
Model zbiera wszystko co wypracował przez całą sesję. Nie generuje pisma
bez przejścia 13-punktowego PRE-PLEADING_FULL_CHECK.
"""
import json, sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "skrypty"))
import router_sprawy as rc
import relock_sesji as sr


# ═══════════════════════════════════════════════════════════════════════════════
# PRE-PLEADING FULL CHECK — 13 punktów
# ═══════════════════════════════════════════════════════════════════════════════

class TestPrePleadingFullCheck:
    """PRE-PLEADING_FULL_CHECK musi weryfikować wszystkie 13 warunków."""

    def _full_state(self, **overrides):
        base = {
            "operator_command": "przygotuj apelację",
            "mapa_sprawy_wersja": True,
            "material_do_pisma_istnieje": True,
            "teoria_wybrana": True,
            "argumenty_wzmocnione": True,
            "risk_matrix_status": "NISKIE",
            "data_conflicts_count": 0,
            "killer_path": {
                "killer_layer": 2,
                "killer_argument": "Art. 233 § 1 KPC — dowolna ocena dowodów",
                "kill_verified": True,
                "kill_strength": 8,
            },
            "sciezki_wygrywajace": {
                "path_priority": "A",
                "decision": "Złożyć apelację na art. 233 KPC",
                "decision_status": "ZWERYFIKOWANY"
            },
            "blokady_aktywne": {
                "FINAL_OPINION": {"unlocked": True, "conditions_met": [
                    "pełny odczyt dokumentów rdzeniowych",
                    "mapa zarzutów zbudowana",
                    "mapa argumentów już obecnych",
                    "identyfikacja luk",
                    "CENTRAL odblokowany",
                    "ARGUMENT_CHECK wykonany",
                ]},
                "CENTRAL_DOCUMENT": {"unlocked": True, "conditions_met": [
                    "odczyt pełny słowo po słowie",
                    "dekompozycja na zarzuty z numeracją",
                    "mapa argumentów już obecnych",
                    "identyfikacja luk — czego nie ma",
                    "opublikowany CENTRAL_DOCUMENT_UNLOCK_LOG",
                ]},
                "REANALYSIS_AUDIT": {"unlocked": True, "conditions_met": ["log zmian"]},
            }
        }
        base.update(overrides)
        return base

    def test_pismo_gotowe_gdy_wszystkie_warunki(self):
        r = rc.detect_mode(self._full_state())
        assert r["pismo_ready"] is True

    def test_pismo_zablokowane_gdy_brak_reconstruction(self):
        r = rc.detect_mode(self._full_state(argumenty_wzmocnione=False))
        assert r["pismo_ready"] is False

    def test_pismo_zablokowane_gdy_brak_teorii(self):
        r = rc.detect_mode(self._full_state(teoria_wybrana=False))
        assert r["pismo_ready"] is False

    def test_pismo_zablokowane_gdy_ryzyko_krytyczne(self):
        r = rc.detect_mode(self._full_state(risk_matrix_status="KRYTYCZNE"))
        assert r["pismo_ready"] is False

    def test_pismo_zablokowane_gdy_konflikty_danych(self):
        r = rc.detect_mode(self._full_state(data_conflicts_count=3))
        assert r["pismo_ready"] is False

    def test_pismo_zablokowane_gdy_brak_pack(self):
        r = rc.detect_mode(self._full_state(material_do_pisma_istnieje=False))
        assert r["pismo_ready"] is False

    def test_pismo_zablokowane_gdy_final_opinion_lock_aktywny(self):
        state = self._full_state()
        state["blokady_aktywne"]["FINAL_OPINION"]["unlocked"] = False
        r = rc.detect_mode(state)
        assert r["pismo_ready"] is False

    def test_pismo_zablokowane_gdy_central_document_lock_aktywny(self):
        state = self._full_state()
        state["blokady_aktywne"]["CENTRAL_DOCUMENT"]["unlocked"] = False
        r = rc.detect_mode(state)
        assert r["pismo_ready"] is False


# ═══════════════════════════════════════════════════════════════════════════════
# MASTER_ARGUMENT_REGISTER — kompletność konsolidacji
# ═══════════════════════════════════════════════════════════════════════════════

class TestMasterArgumentRegisterKonsolidacja:
    """MAR musi być kompletny przed konsolidacją."""

    def _register_kompletny(self):
        return {
            "arguments": [
                {
                    "ar_id": "AR-001",
                    "tresc": "Pozwany nie zapłacił faktury FV/2024/001",
                    "zrodlo": "akta",
                    "doc_id": "D001",
                    "sila": "hard",
                    "funkcja": "główny",
                    "status": "aktywny",
                    "do_pisma": "TAK",
                    "reconstruction": "niepotrzebna",
                    "weryfikacja": "ZWERYFIKOWANY",
                },
                {
                    "ar_id": "AR-002",
                    "tresc": "Brak protokołu reklamacyjnego świadczy o przyjęciu bez zastrzeżeń",
                    "zrodlo": "analiza_modelu",
                    "doc_id": "BRAK",
                    "sila": "counterattack",
                    "funkcja": "killer",
                    "status": "aktywny",
                    "do_pisma": "TAK",
                    "reconstruction": "niepotrzebna",
                    "weryfikacja": "ZWERYFIKOWANY",
                },
                {
                    "ar_id": "AR-003",
                    "tresc": "Sąd pominął dowód z e-maila z dnia 15.01.2024",
                    "zrodlo": "akta",
                    "doc_id": "D003",
                    "sila": "hard",
                    "funkcja": "wspierający",
                    "status": "aktywny",
                    "do_pisma": "TAK",
                    "reconstruction": "niepotrzebna",
                    "weryfikacja": "ZWERYFIKOWANY",
                },
            ]
        }

    def test_register_ma_argumenty(self):
        reg = self._register_kompletny()
        assert len(reg["arguments"]) >= 1

    def test_wszystkie_ar_do_pisma_maja_weryfikacje_zweryfikowany(self):
        reg = self._register_kompletny()
        do_pisma = [a for a in reg["arguments"] if a["do_pisma"] == "TAK"]
        for arg in do_pisma:
            assert arg["weryfikacja"] == "ZWERYFIKOWANY", f"{arg['ar_id']} nie jest ZWERYFIKOWANY"

    def test_zadny_ar_do_pisma_nie_ma_reconstruction_wymagana(self):
        reg = self._register_kompletny()
        do_pisma = [a for a in reg["arguments"] if a["do_pisma"] == "TAK"]
        for arg in do_pisma:
            assert arg["reconstruction"] != "wymagana", f"{arg['ar_id']} wymaga reconstruction"

    def test_istnieje_argument_funkcja_glowny(self):
        reg = self._register_kompletny()
        funkcje = [a["funkcja"] for a in reg["arguments"]]
        assert "główny" in funkcje

    def test_ar_id_format(self):
        reg = self._register_kompletny()
        for arg in reg["arguments"]:
            assert arg["ar_id"].startswith("AR-"), f"Błędny format AR-ID: {arg['ar_id']}"


# ═══════════════════════════════════════════════════════════════════════════════
# MASTER_DOCUMENT_LEDGER — kompletność konsolidacji
# ═══════════════════════════════════════════════════════════════════════════════

class TestMasterDocumentLedgerKonsolidacja:
    """MDL musi katalogować WSZYSTKIE dokumenty — wgrane, brakujące, referowane."""

    def _ledger_kompletny(self):
        return {
            "documents": [
                {
                    "dl_id": "DL-001",
                    "nazwa": "Faktura VAT FV/2024/001",
                    "typ": "główny",
                    "doc_id": "D001",
                    "status": "wgrany",
                    "rola_w_pismie": "uzasadnienie",
                    "argumenty": ["AR-001"],
                },
                {
                    "dl_id": "DL-002",
                    "nazwa": "E-mail z dnia 15.01.2024 — potwierdzenie odbioru",
                    "typ": "dowód",
                    "doc_id": "D003",
                    "status": "wgrany",
                    "rola_w_pismie": "załącznik",
                    "argumenty": ["AR-003"],
                },
                {
                    "dl_id": "DL-003",
                    "nazwa": "Protokół reklamacji (brak — przywołany przez pozwanego)",
                    "typ": "znany_z_przywołania",
                    "doc_id": "BRAK",
                    "status": "referowany",
                    "rola_w_pismie": "uzasadnienie",
                    "argumenty": ["AR-002"],
                },
            ]
        }

    def test_ledger_ma_dokumenty(self):
        led = self._ledger_kompletny()
        assert len(led["documents"]) >= 1

    def test_dl_id_format(self):
        led = self._ledger_kompletny()
        for doc in led["documents"]:
            assert doc["dl_id"].startswith("DL-"), f"Błędny format DL-ID: {doc['dl_id']}"

    def test_wszystkie_typy_poprawne(self):
        valid_types = {
            "główny", "wspierający", "dowód", "załącznik_planowany",
            "załącznik_do_pisma", "znany_z_przywołania", "niewgrany_referowany", "pomocniczy"
        }
        led = self._ledger_kompletny()
        for doc in led["documents"]:
            assert doc["typ"] in valid_types, f"Błędny typ: {doc['typ']}"

    def test_brakujace_moga_byc_referowane(self):
        """Dokument bez doc_id może być referowany — to jest prawidłowe."""
        led = self._ledger_kompletny()
        referowane = [d for d in led["documents"] if d["status"] == "referowany"]
        for doc in referowane:
            assert doc["doc_id"] == "BRAK" or doc["status"] in ("referowany", "planowany")

    def test_zalaczniki_maja_role_zalacznik(self):
        led = self._ledger_kompletny()
        for doc in led["documents"]:
            if doc["typ"] in ("załącznik_planowany", "załącznik_do_pisma"):
                assert doc["rola_w_pismie"] == "załącznik"


# ═══════════════════════════════════════════════════════════════════════════════
# TRYB_KONSOLIDACJA — routing
# ═══════════════════════════════════════════════════════════════════════════════

class TestKonsolidacjaRouting:
    """Routing musi prawidłowo kierować do TRYB_KONSOLIDACJA."""

    def test_konsolidacja_gdy_strategia_zamknieta_bez_pack(self):
        """Po zamknięciu strategii bez PACK_PISMO — idź do konsolidacji."""
        state = {
            "mapa_sprawy_wersja": True,
            "analysis_complete": True,
            "teoria_wybrana": True,
            "material_do_pisma_istnieje": False,
            "killer_path": {"killer_layer": 1},
            "sciezki_wygrywajace": {"path_priority": "A"},
            "new_documents_count": 0,
        }
        r = rc.detect_mode(state)
        # Bez pack_pismo i bez komendy pisma → analiza/strategia/konsolidacja
        assert r["mode"] in ("ANALIZA_STRATEGIA", "RECONSTRUCTION", "KILLER_DISCOVERY")

    def test_route_zawiera_state_summary(self):
        state = {"mapa_sprawy_wersja": True, "new_documents_count": 0}
        r = rc.detect_mode(state)
        assert "state_summary" in r

    def test_state_summary_zawiera_argumenty_wzmocnione(self):
        state = {"mapa_sprawy_wersja": True, "argumenty_wzmocnione": True}
        r = rc.detect_mode(state)
        assert r["state_summary"]["argumenty_wzmocnione"] is True
