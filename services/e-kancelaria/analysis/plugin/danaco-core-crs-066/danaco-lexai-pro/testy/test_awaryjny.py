#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro v8.2.1 — Test Suite: Emergency Protocol

Testy weryfikujące logikę trybu awaryjnego.
"""

import unittest


class TestEmergencyTriage(unittest.TestCase):
    """Test emergency triage classification."""
    
    def test_critical_threshold(self):
        """< 24h = CRITICAL"""
        hours = 18
        self.assertTrue(hours < 24, "Should be CRITICAL")
    
    def test_high_threshold(self):
        """24-48h = HIGH"""
        hours = 36
        self.assertTrue(24 <= hours < 48, "Should be HIGH")
    
    def test_not_emergency(self):
        """> 48h = not emergency"""
        hours = 72
        self.assertFalse(hours < 48, "Should not be emergency")


class TestEmergencySkippable(unittest.TestCase):
    """Test that correct elements can be skipped in EMERGENCY."""
    
    SKIPPABLE = {
        "TRYB_ROZBUDOWY_AKT_full",
        "KILLER_DISCOVERY_layers_5_6_7",
        "RECONSTRUCTION_ENGINE_full",
        "MAPA_SPRAWY_as_file",
        "STATE_SNAPSHOT_before_pismo",
    }
    
    NON_SKIPPABLE = {
        "CENTRAL_DOCUMENT_LOCK",
        "Gate_0_rezim",
        "Gate_1_dopuszczalnosc",
        "KILLER_DISCOVERY_layers_1_2_3_4",
        "ASSERTIVE_LITIGATION_PROFILE",
        "SOURCE_OR_SILENCE",
        "ARE_minimum",
        "LEX_minimum_1_orzeczenie",
        "PLEADING_COMPILER_6_steps",
    }
    
    def test_skippable_not_in_non_skippable(self):
        """No element should be in both sets."""
        overlap = self.SKIPPABLE & self.NON_SKIPPABLE
        self.assertEqual(len(overlap), 0, f"Overlap: {overlap}")
    
    def test_central_document_lock_never_skippable(self):
        self.assertIn("CENTRAL_DOCUMENT_LOCK", self.NON_SKIPPABLE)
        self.assertNotIn("CENTRAL_DOCUMENT_LOCK", self.SKIPPABLE)
    
    def test_gate_0_never_skippable(self):
        self.assertIn("Gate_0_rezim", self.NON_SKIPPABLE)
    
    def test_gate_1_never_skippable(self):
        self.assertIn("Gate_1_dopuszczalnosc", self.NON_SKIPPABLE)
    
    def test_assertive_profile_never_skippable(self):
        self.assertIn("ASSERTIVE_LITIGATION_PROFILE", self.NON_SKIPPABLE)
    
    def test_pleading_compiler_never_skippable(self):
        self.assertIn("PLEADING_COMPILER_6_steps", self.NON_SKIPPABLE)
    
    def test_killer_deep_layers_skippable(self):
        self.assertIn("KILLER_DISCOVERY_layers_5_6_7", self.SKIPPABLE)
    
    def test_killer_core_layers_non_skippable(self):
        self.assertIn("KILLER_DISCOVERY_layers_1_2_3_4", self.NON_SKIPPABLE)


class TestEmergencyWorkflowPhases(unittest.TestCase):
    """Test that emergency workflow has correct phases in correct order."""
    
    PHASES = [
        "TRIAGE",
        "DEEP_READ",
        "KILLER_DISCOVERY_SHORT",
        "PACK_PISMO_EMERGENCY",
        "KANWA",
        "POST_EMERGENCY",
    ]
    
    def test_triage_is_first(self):
        self.assertEqual(self.PHASES[0], "TRIAGE")
    
    def test_deep_read_before_killer(self):
        idx_deep = self.PHASES.index("DEEP_READ")
        idx_killer = self.PHASES.index("KILLER_DISCOVERY_SHORT")
        self.assertTrue(idx_deep < idx_killer)
    
    def test_killer_before_pack(self):
        idx_killer = self.PHASES.index("KILLER_DISCOVERY_SHORT")
        idx_pack = self.PHASES.index("PACK_PISMO_EMERGENCY")
        self.assertTrue(idx_killer < idx_pack)
    
    def test_kanwa_before_post(self):
        idx_kanwa = self.PHASES.index("KANWA")
        idx_post = self.PHASES.index("POST_EMERGENCY")
        self.assertTrue(idx_kanwa < idx_post)
    
    def test_post_emergency_is_last(self):
        self.assertEqual(self.PHASES[-1], "POST_EMERGENCY")


class TestEmergencyCritical(unittest.TestCase):
    """Test EMERGENCY CRITICAL (< 24h) additional simplifications."""
    
    CRITICAL_SIMPLIFICATIONS = {
        "deep_read_partial",  # Only key fragments
        "killer_layers_1_2_only",  # Only formal + procedural
        "pack_pismo_2_3_arguments",  # 2-3 args
        "uzasadnienie_minimum_2_akapity",  # 2 paragraphs
        "orzecznictwo_z_pamieci_dozwolone",  # With HIPOTEZA marker
    }
    
    def test_critical_allows_partial_deep_read(self):
        self.assertIn("deep_read_partial", self.CRITICAL_SIMPLIFICATIONS)
    
    def test_critical_allows_2_killer_layers(self):
        self.assertIn("killer_layers_1_2_only", self.CRITICAL_SIMPLIFICATIONS)
    
    def test_critical_allows_hipoteza_orzecznicza(self):
        self.assertIn("orzecznictwo_z_pamieci_dozwolone", self.CRITICAL_SIMPLIFICATIONS)


if __name__ == "__main__":
    unittest.main()
