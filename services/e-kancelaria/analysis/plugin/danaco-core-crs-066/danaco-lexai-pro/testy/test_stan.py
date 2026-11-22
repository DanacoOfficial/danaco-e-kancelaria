#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro v8.2.1 — Test Suite: State Snapshot

Testy serializacji/deserializacji stanu sprawy i walidacji snapshotów.
"""

import json
import os
import sys
import tempfile
import unittest
from datetime import datetime, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'skrypty'))

try:
    from stan_sprawy import build_snapshot, verify_snapshot, diff_snapshots, save_json, load_json
except ImportError:
    pass


class TestBuildSnapshot(unittest.TestCase):
    """Test snapshot building from components."""
    
    def _base_state(self):
        return {
            "etap": "TRYB_STRATEGIA",
            "rezim": "cywilny",
            "profil": "STANDARD",
            "tryb_autonomiczny": True,
            "naglowek_sprawy": {
                "sygnatura": "I C 123/26",
                "os_sprawy": "Brak zapłaty za dostawę towaru"
            },
            "locks": {
                "FINAL_OPINION_LOCK": "ODBLOKOWANY",
                "CENTRAL_DOCUMENT_LOCK": "ODBLOKOWANY",
            },
            "ustalenia_kluczowe": ["Faktura nieprzedawniona", "Wezwanie doręczone"],
            "nastepny_krok": "TRYB_KONSOLIDACJA",
        }
    
    def _base_register(self):
        return [
            {
                "ar_id": "AR-001",
                "tresc": "Brak zapłaty FV 123/2024",
                "zrodlo": "akta",
                "sila": "hard",
                "funkcja": "główny",
                "status": "aktywny",
                "do_pisma": "TAK",
                "are_status": "POTWIERDZONY",
                "subsumpcja": {
                    "norma": "art. 471 KC",
                    "fakt": "brak zapłaty w terminie",
                    "dowod": "FV 123/2024, wezwanie z 12.02.2024",
                    "skutek": "odpowiedzialność kontraktowa"
                }
            }
        ]
    
    def _base_ledger(self):
        return [
            {
                "dl_id": "DL-001",
                "nazwa": "Faktura VAT 123/2024",
                "typ": "dowód",
                "status": "wgrany",
                "doc_id": "D001",
                "weryfikacja_krzyzowa": True,
            }
        ]
    
    def test_build_basic_snapshot(self):
        snapshot = build_snapshot(self._base_state(), self._base_register(), self._base_ledger())
        self.assertEqual(snapshot["version"], "7.0")
        self.assertEqual(snapshot["etap"], "TRYB_STRATEGIA")
        self.assertEqual(snapshot["rezim"], "cywilny")
        self.assertEqual(len(snapshot["rejestr_argumentow"]), 1)
        self.assertEqual(len(snapshot["dokumenty"]), 1)
    
    def test_metryki_calculated(self):
        snapshot = build_snapshot(self._base_state(), self._base_register(), self._base_ledger())
        are = snapshot["metryki"]
        self.assertEqual(are["total_resolutions"], 1)
        self.assertEqual(are["potwierdzony"], 1)
        self.assertEqual(are["subsumpcje_kompletne"], 1)
        self.assertEqual(are["lock11_violations"], 0)
    
    def test_locks_default_to_aktywny(self):
        snapshot = build_snapshot(self._base_state(), [], [])
        locks = snapshot["locks_status"]
        self.assertEqual(len(locks), 12)
        self.assertEqual(locks["AUTONOMOUS_RESOLUTION_LOCK"], "AKTYWNY")
        self.assertEqual(locks["STATE_CONTINUITY_LOCK"], "AKTYWNY")
    
    def test_locks_override_from_state(self):
        snapshot = build_snapshot(self._base_state(), [], [])
        self.assertEqual(snapshot["locks_status"]["FINAL_OPINION_LOCK"], "ODBLOKOWANY")
    
    def test_numer_punktu_kontrolnego(self):
        snapshot = build_snapshot(self._base_state(), [], [], numer_punktu_kontrolnego=5)
        self.assertEqual(snapshot["numer_punktu_kontrolnego"], 5)
    
    def test_timestamp_is_iso(self):
        snapshot = build_snapshot(self._base_state(), [], [])
        ts = snapshot["timestamp"]
        # Should parse without error
        datetime.fromisoformat(ts.replace("Z", "+00:00"))


class TestVerifySnapshot(unittest.TestCase):
    """Test snapshot verification."""
    
    def _valid_snapshot(self):
        return {
            "version": "7.0",
            "timestamp": "2026-03-20T12:00:00+00:00",
            "numer_punktu_kontrolnego": 1,
            "etap": "TRYB_STRATEGIA",
            "rezim": "cywilny",
            "rejestr_argumentow": [
                {"ar_id": "AR-001", "do_pisma": "TAK", "are_status": "POTWIERDZONY",
                 "subsumpcja": {"norma": "x", "fakt": "y", "dowod": "z", "skutek": "a"}}
            ],
            "dokumenty": [
                {"dl_id": "DL-001"}
            ],
            "locks_status": {
                "FINAL_OPINION_LOCK": "ODBLOKOWANY",
                "CENTRAL_DOCUMENT_LOCK": "ODBLOKOWANY",
                "REANALYSIS_AUDIT": "AKTYWNY",
                "ARGUMENT_ALREADY_PRESENT_CHECK": "AKTYWNY",
                "SOURCE_LOCK_ENGINE": "AKTYWNY",
                "SOURCE_OR_SILENCE": "AKTYWNY",
                "NEGATIVE_CLAIM_PROTOCOL": "AKTYWNY",
                "PUBLIC_SOURCE_VERIFICATION": "AKTYWNY",
                "LEX_CASE_LAW_VALIDATOR": "AKTYWNY",
                "VERIFIED_OUTPUT_CONTRACT": "AKTYWNY",
                "AUTONOMOUS_RESOLUTION_LOCK": "AKTYWNY",
                "STATE_CONTINUITY_LOCK": "AKTYWNY",
            },
            "metryki": {
                "total_resolutions": 1,
                "lock11_violations": 0,
                "subsumpcje_kompletne": 1,
            }
        }
    
    def test_valid_snapshot(self):
        valid, issues = verify_snapshot(self._valid_snapshot())
        errors = [i for i in issues if not i.startswith("⚠")]
        self.assertTrue(valid, f"Errors: {errors}")
    
    def test_missing_required_field(self):
        snap = self._valid_snapshot()
        del snap["etap"]
        valid, issues = verify_snapshot(snap)
        self.assertFalse(valid)
    
    def test_invalid_etap(self):
        snap = self._valid_snapshot()
        snap["etap"] = "INVALID_ETAP"
        valid, issues = verify_snapshot(snap)
        self.assertFalse(valid)
    
    def test_duplicate_ar_id(self):
        snap = self._valid_snapshot()
        snap["rejestr_argumentow"].append(
            {"ar_id": "AR-001", "do_pisma": "NIE"}
        )
        valid, issues = verify_snapshot(snap)
        self.assertFalse(valid)
    
    def test_lock11_violations_detected(self):
        snap = self._valid_snapshot()
        snap["metryki"]["lock11_violations"] = 3
        valid, issues = verify_snapshot(snap)
        self.assertFalse(valid)


class TestDiffSnapshots(unittest.TestCase):
    """Test snapshot comparison."""
    
    def test_etap_change_detected(self):
        old = {"etap": "TRYB_STRATEGIA", "rejestr_argumentow": [], "dokumenty": [], "locks_status": {}, "metryki": {}}
        new = {"etap": "TRYB_KONSOLIDACJA", "rejestr_argumentow": [], "dokumenty": [], "locks_status": {}, "metryki": {}}
        diff = diff_snapshots(old, new)
        self.assertIsNotNone(diff["etap_change"])
        self.assertEqual(diff["etap_change"]["from"], "TRYB_STRATEGIA")
        self.assertEqual(diff["etap_change"]["to"], "TRYB_KONSOLIDACJA")
    
    def test_new_argument_detected(self):
        old = {"etap": "TRYB_ROZBUDOWY_AKT", "rejestr_argumentow": [{"ar_id": "AR-001"}], "dokumenty": [], "locks_status": {}, "metryki": {}}
        new = {"etap": "TRYB_ROZBUDOWY_AKT", "rejestr_argumentow": [{"ar_id": "AR-001"}, {"ar_id": "AR-002"}], "dokumenty": [], "locks_status": {}, "metryki": {}}
        diff = diff_snapshots(old, new)
        self.assertIn("AR-002", diff["new_arguments"])
    
    def test_lock_change_detected(self):
        old = {"etap": "X", "rejestr_argumentow": [], "dokumenty": [], "locks_status": {"FINAL_OPINION_LOCK": "AKTYWNY"}, "metryki": {}}
        new = {"etap": "X", "rejestr_argumentow": [], "dokumenty": [], "locks_status": {"FINAL_OPINION_LOCK": "ODBLOKOWANY"}, "metryki": {}}
        diff = diff_snapshots(old, new)
        self.assertTrue(len(diff["lock_changes"]) > 0)


class TestSaveLoadRoundtrip(unittest.TestCase):
    """Test save/load roundtrip."""
    
    def test_roundtrip(self):
        data = {
            "version": "7.0",
            "etap": "TRYB_ROZBIORU_SPRAWY",
            "rezim": "cywilny",
            "polish_chars": "ąćęłńóśźżĄĆĘŁŃÓŚŹŻ"
        }
        with tempfile.NamedTemporaryFile(mode='w', suffix='.json', delete=False) as f:
            json.dump(data, f, ensure_ascii=False)
            path = f.name
        
        try:
            loaded = load_json(path)
            self.assertEqual(loaded["version"], "7.0")
            self.assertEqual(loaded["polish_chars"], "ąćęłńóśźżĄĆĘŁŃÓŚŹŻ")
        finally:
            os.unlink(path)


if __name__ == "__main__":
    unittest.main()
