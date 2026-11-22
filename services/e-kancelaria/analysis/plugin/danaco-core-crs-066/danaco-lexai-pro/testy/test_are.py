#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro v8.2.1 — Test Suite: ARE Compliance

Testy weryfikujące compliance outputu z AUTONOMOUS_RESOLUTION_ENGINE.
"""

import json
import os
import sys
import unittest

# Add parent to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'skrypty'))

try:
    from walidator_are import validate_text, validate_register, validate_snapshot_are, Violation
except ImportError:
    # Graceful fallback for test discovery
    pass


class TestAREForbiddenPatterns(unittest.TestCase):
    """Test that forbidden patterns are detected."""
    
    def test_referat_pattern_nalzy_sprawdzic(self):
        text = "Należy sprawdzić datę doręczenia wyroku."
        violations = validate_text(text)
        self.assertTrue(len(violations) > 0)
        self.assertEqual(violations[0].violation_type, "REFERAT")
    
    def test_referat_pattern_wymaga_weryfikacji(self):
        text = "Kwestia wymaga dalszego sprawdzenia przez operatora."
        violations = validate_text(text)
        self.assertTrue(len(violations) > 0)
    
    def test_referat_pattern_operator_powinien(self):
        text = "Operator powinien zweryfikować datę doręczenia."
        violations = validate_text(text)
        self.assertTrue(len(violations) > 0)
        self.assertEqual(violations[0].violation_type, "REFERAT")
    
    def test_warunek_zawieszajacy_odsylanie(self):
        """ARE zakazuje odsyłania operatora, nie zakazuje wariantowania A/B."""
        text = "Operator powinien zweryfikować czy fakt doręczenia miał miejsce."
        violations = validate_text(text)
        self.assertTrue(len(violations) > 0)
        self.assertEqual(violations[0].violation_type, "REFERAT")
    
    def test_lock_compatible_nie_mozna_wykluczyc(self):
        """Lock System dopuszcza wariantowanie — to nie jest ARE violation."""
        text = "Nie można wykluczyć że termin upłynął."
        violations = validate_text(text)
        # ARE nie zakazuje tego — Lock System pozwala na wariantowanie
        self.assertEqual(len(violations), 0)
    
    def test_lock_compatible_zalezy_od(self):
        """Interpretacja normy jest dopuszczalna z Lock System — nie ARE violation."""
        text = "Kwestia zależy od interpretacji przepisu."
        violations = validate_text(text)
        self.assertEqual(len(violations), 0)
    
    def test_brak_rekomendacji_mozna_rozwazyc(self):
        text = "Można rozważyć wniesienie apelacji."
        violations = validate_text(text)
        self.assertTrue(len(violations) > 0)
        self.assertEqual(violations[0].violation_type, "BRAK_REKOMENDACJI")
    
    def test_clean_output_passes(self):
        text = """USTALENIE: Termin apelacji upływa 29.01.2026.
PODSTAWA: art. 369 § 1 KPC. Doręczenie: 15.01.2026 (DL-003).
SKUTEK: Apelacja dopuszczalna. Termin biegnie.
REKOMENDACJA: Wnieść apelację z zarzutem naruszenia art. 233 KPC."""
        violations = validate_text(text)
        self.assertEqual(len(violations), 0)
    
    def test_material_niedostepny_exception(self):
        text = """[MATERIAŁ_NIEDOSTĘPNY]
Brakujący materiał: data doręczenia
Ścieżka A (fakt istnieje): termin biegnie
Ścieżka B (fakt nie istnieje): termin upłynął"""
        violations = validate_text(text)
        self.assertEqual(len(violations), 0)


class TestARERegisterValidation(unittest.TestCase):
    """Test register validation for ARE compliance."""
    
    def test_compliant_register(self):
        register = [
            {
                "ar_id": "AR-001",
                "do_pisma": "TAK",
                "are_status": "POTWIERDZONY",
                "subsumpcja": {
                    "norma": "art. 471 KC",
                    "fakt": "brak zapłaty",
                    "dowod": "FV 123/2024",
                    "skutek": "odszkodowanie"
                }
            }
        ]
        result = validate_register(register)
        self.assertTrue(result["compliant"])
        self.assertEqual(result["with_are"], 1)
        self.assertEqual(result["with_subsumpcja"], 1)
    
    def test_missing_are_status(self):
        register = [
            {
                "ar_id": "AR-001",
                "do_pisma": "TAK",
                "subsumpcja": {"norma": "art. 471 KC", "fakt": "x", "dowod": "y", "skutek": "z"}
            }
        ]
        result = validate_register(register)
        self.assertFalse(result["compliant"])
        self.assertTrue(any("brak ARE_STATUS" in v for v in result["violations"]))
    
    def test_missing_subsumpcja(self):
        register = [
            {
                "ar_id": "AR-001",
                "do_pisma": "TAK",
                "are_status": "POTWIERDZONY"
            }
        ]
        result = validate_register(register)
        self.assertFalse(result["compliant"])
        self.assertTrue(any("subsumpcja" in v for v in result["violations"]))
    
    def test_nie_do_pisma_skipped(self):
        register = [
            {
                "ar_id": "AR-001",
                "do_pisma": "NIE",
            }
        ]
        result = validate_register(register)
        self.assertTrue(result["compliant"])


class TestARESnapshotValidation(unittest.TestCase):
    """Test snapshot ARE metrics validation."""
    
    def test_compliant_snapshot(self):
        snapshot = {
            "metryki": {
                "total_resolutions": 5,
                "lock11_violations": 0,
                "subsumpcje_kompletne": 5,
            },
            "rejestr_argumentow": [
                {
                    "ar_id": "AR-001",
                    "do_pisma": "TAK",
                    "are_status": "POTWIERDZONY",
                    "subsumpcja": {"norma": "x", "fakt": "y", "dowod": "z", "skutek": "a"}
                }
            ]
        }
        result = validate_snapshot_are(snapshot)
        self.assertTrue(result["compliant"])
    
    def test_lock11_violations(self):
        snapshot = {
            "metryki": {
                "total_resolutions": 5,
                "lock11_violations": 2,
                "subsumpcje_kompletne": 3,
            },
            "rejestr_argumentow": []
        }
        result = validate_snapshot_are(snapshot)
        self.assertFalse(result["compliant"])


class TestAREMultipleViolations(unittest.TestCase):
    """Test detection of multiple violations in same text."""
    
    def test_multiple_violations(self):
        text = """Należy sprawdzić datę doręczenia.
Operator powinien zweryfikować ten dokument.
Warto rozważyć wniesienie apelacji.
Można rozważyć alternatywny środek."""
        violations = validate_text(text)
        self.assertTrue(len(violations) >= 3)
        types = {v.violation_type for v in violations}
        self.assertIn("REFERAT", types)
        self.assertIn("BRAK_REKOMENDACJI", types)
    
    def test_lock_compatible_not_flagged(self):
        """Lock-compatible status markers are NOT flagged by ARE."""
        text = """Status: [ROBOCZY] — wymaga potwierdzenia.
[HIPOTEZA ORZECZNICZA] — do walidacji w LEX.
Kwestia NIEUSTALONE [BLOKUJĄCE].
Nie można wykluczyć drugiej interpretacji."""
        violations = validate_text(text)
        self.assertEqual(len(violations), 0)


if __name__ == "__main__":
    unittest.main()
