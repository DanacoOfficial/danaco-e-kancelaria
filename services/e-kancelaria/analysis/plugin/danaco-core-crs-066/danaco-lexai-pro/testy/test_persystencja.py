#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy persystencji dyskowej — Danaco LexAI Pro v8.2.1
"""
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "skrypty"))

from persystencja import (
    normalize_sygnatura,
    build_folder_name,
    resolve_danaco_path,
    init_structure,
    save_component,
    load_component,
    load_all,
    start_session,
    save_session,
    end_session,
    get_session_history,
    get_status,
    list_projects,
    auto_save_finding,
    VERSION,
)


class TestNormalizacja(unittest.TestCase):
    """Testy normalizacji sygnatury."""

    def test_sygnatura_karna(self):
        self.assertEqual(normalize_sygnatura("II K 1329/24"), "II-K-1329-24")

    def test_sygnatura_cywilna(self):
        self.assertEqual(normalize_sygnatura("I C 123/25"), "I-C-123-25")

    def test_sygnatura_odwolawcza(self):
        self.assertEqual(normalize_sygnatura("II Ka 47/26"), "II-Ka-47-26")

    def test_sygnatura_sn(self):
        self.assertEqual(normalize_sygnatura("III CZP 2/24"), "III-CZP-2-24")

    def test_spacje_wielokrotne(self):
        self.assertEqual(normalize_sygnatura("II  K   1329/24"), "II-K-1329-24")

    def test_folder_name(self):
        self.assertEqual(build_folder_name("II K 1329/24"), "Danaco_LexAI_Pro_II-K-1329-24")


class TestInitStructure(unittest.TestCase):
    """Testy inicjalizacji struktury folderów."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        self.syg = "III C 55/25"

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_init_creates_folders(self):
        result = init_structure(self.tmpdir, self.syg)
        danaco = Path(result["danaco_path"])
        self.assertTrue(danaco.exists())
        self.assertTrue((danaco / "stan").exists())
        self.assertTrue((danaco / "sesje").exists())
        self.assertTrue((danaco / "pisma").exists())
        self.assertTrue((danaco / "eksport").exists())

    def test_init_creates_json_files(self):
        result = init_structure(self.tmpdir, self.syg)
        danaco = Path(result["danaco_path"])
        self.assertTrue((danaco / "stan" / "stan-sprawy.json").exists())
        self.assertTrue((danaco / "stan" / "matryca.json").exists())
        self.assertTrue((danaco / "stan" / "rejestr-orzecznictwa.json").exists())
        self.assertTrue((danaco / "stan" / "meta.json").exists())

    def test_init_idempotent(self):
        r1 = init_structure(self.tmpdir, self.syg)
        r2 = init_structure(self.tmpdir, self.syg)
        self.assertEqual(len(r2["folders"]), 0)
        self.assertEqual(len(r2["files"]), 0)
        self.assertGreater(len(r2["existed"]), 0)

    def test_init_state_valid_json(self):
        result = init_structure(self.tmpdir, self.syg)
        danaco = Path(result["danaco_path"])
        with open(danaco / "stan" / "stan-sprawy.json") as f:
            state = json.load(f)
        self.assertEqual(state["wersja"], VERSION)
        self.assertEqual(state["etap"], "rozpoznanie")
        self.assertEqual(state["naglowek_sprawy"]["sygnatura"], self.syg)

    def test_init_meta_correct(self):
        result = init_structure(self.tmpdir, self.syg)
        danaco = Path(result["danaco_path"])
        with open(danaco / "stan" / "meta.json") as f:
            meta = json.load(f)
        self.assertEqual(meta["sygnatura"], self.syg)
        self.assertEqual(meta["session_count"], 0)


class TestSaveLoad(unittest.TestCase):
    """Testy zapisu i odczytu komponentów."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        self.syg = "I C 99/25"
        init_structure(self.tmpdir, self.syg)

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_save_and_load_stan(self):
        state = {"etap": "strategia", "rezim": "cywilny", "test": True}
        save_component(self.tmpdir, self.syg, "stan", state)
        loaded = load_component(self.tmpdir, self.syg, "stan")
        self.assertEqual(loaded["etap"], "strategia")
        self.assertEqual(loaded["rezim"], "cywilny")
        self.assertEqual(loaded["_version"], VERSION)

    def test_save_creates_backup(self):
        save_component(self.tmpdir, self.syg, "stan", {"etap": "v1"})
        save_component(self.tmpdir, self.syg, "stan", {"etap": "v2"})
        danaco = resolve_danaco_path(self.tmpdir, self.syg)
        backups = list((danaco / "stan").glob("stan-sprawy.backup-*.json"))
        self.assertGreaterEqual(len(backups), 1)

    def test_load_all(self):
        data = load_all(self.tmpdir, self.syg)
        self.assertIn("stan", data)
        self.assertIn("matryca", data)
        self.assertIn("orzecznictwo", data)
        self.assertIsNotNone(data["stan"])

    def test_load_unknown_component(self):
        with self.assertRaises(ValueError):
            load_component(self.tmpdir, self.syg, "nieznany")

    def test_save_without_init(self):
        with self.assertRaises(FileNotFoundError):
            save_component(self.tmpdir, "X 0/00", "stan", {})


class TestSessions(unittest.TestCase):
    """Testy zarządzania sesjami."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        self.syg = "II Ka 12/26"
        init_structure(self.tmpdir, self.syg)

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_start_session(self):
        result = start_session(self.tmpdir, self.syg)
        self.assertEqual(result["session_id"], "sesja-001")
        self.assertEqual(result["session_number"], 1)
        self.assertTrue(Path(result["file"]).exists())

    def test_sequential_sessions(self):
        r1 = start_session(self.tmpdir, self.syg)
        end_session(self.tmpdir, self.syg, r1["session_id"])
        r2 = start_session(self.tmpdir, self.syg)
        self.assertEqual(r2["session_id"], "sesja-002")

    def test_end_session(self):
        r = start_session(self.tmpdir, self.syg)
        end_session(self.tmpdir, self.syg, r["session_id"],
                    podsumowanie="Analiza zakończona",
                    otwarte_kwestie=["Brak orzecznictwa ARG-004"])
        with open(r["file"]) as f:
            data = json.load(f)
        self.assertIsNotNone(data["ended"])
        self.assertEqual(data["podsumowanie"], "Analiza zakończona")
        self.assertEqual(len(data["otwarte_kwestie"]), 1)

    def test_session_history(self):
        r1 = start_session(self.tmpdir, self.syg)
        end_session(self.tmpdir, self.syg, r1["session_id"])
        r2 = start_session(self.tmpdir, self.syg)
        history = get_session_history(self.tmpdir, self.syg)
        self.assertEqual(len(history), 2)
        self.assertIsNotNone(history[0]["ended"])
        self.assertIsNone(history[1]["ended"])

    def test_save_session_merge(self):
        r = start_session(self.tmpdir, self.syg)
        save_session(self.tmpdir, self.syg, {
            "session_id": r["session_id"],
            "etap_start": "rozpoznanie"
        })
        with open(r["file"]) as f:
            data = json.load(f)
        self.assertEqual(data["etap_start"], "rozpoznanie")
        self.assertIn("started", data)  # Original field preserved


class TestAutoSave(unittest.TestCase):
    """Testy auto-save (orkiestrator cichy)."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        self.syg = "V W 7/25"
        init_structure(self.tmpdir, self.syg)

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_auto_save_argument(self):
        auto_save_finding(self.tmpdir, self.syg, {
            "type": "argument",
            "data": {
                "id": "ARG-001",
                "tresc": "Test argument",
                "sila": "silny",
                "funkcja": "kluczowy",
                "do_pisma": "TAK",
                "subsumpcja": {
                    "norma": "art. 7 KPK",
                    "fakt": "Fakt testowy",
                    "dowod": "Dowód testowy",
                    "skutek": "Skutek testowy"
                }
            }
        })
        state = load_component(self.tmpdir, self.syg, "stan")
        self.assertEqual(len(state["rejestr_argumentow"]), 1)
        self.assertEqual(state["rejestr_argumentow"][0]["id"], "ARG-001")
        self.assertEqual(state["metryki"]["argumenty_total"], 1)

    def test_auto_save_creates_session(self):
        """Auto-save powinien utworzyć sesję jeśli nie istnieje."""
        auto_save_finding(self.tmpdir, self.syg, {
            "type": "fact",
            "data": {"fakt": "Test", "status": "ustalony"}
        })
        history = get_session_history(self.tmpdir, self.syg)
        self.assertGreaterEqual(len(history), 1)

    def test_auto_save_inconsistency(self):
        auto_save_finding(self.tmpdir, self.syg, {
            "type": "inconsistency",
            "data": {
                "element": "Data",
                "wersja_a": "15.03",
                "wersja_b": "17.03",
                "typ": "rozbieżność",
                "znaczenie": "Podważa chronologię",
                "zastosowanie": "art. 7 KPK"
            }
        })
        state = load_component(self.tmpdir, self.syg, "stan")
        self.assertEqual(len(state["rejestr_niespojnosci"]), 1)

    def test_auto_save_jurisprudence(self):
        auto_save_finding(self.tmpdir, self.syg, {
            "type": "jurisprudence",
            "data": {
                "sygnatura": "II KK 347/19",
                "teza": "Swobodna ocena dowodów nie oznacza dowolności",
                "status_walidacji": "ZWALIDOWANE"
            }
        })
        orz = load_component(self.tmpdir, self.syg, "orzecznictwo")
        self.assertEqual(len(orz["entries"]), 1)

    def test_auto_save_timeline(self):
        auto_save_finding(self.tmpdir, self.syg, {
            "type": "timeline",
            "data": {"data": "2024-03-15", "zdarzenie": "Zdarzenie X", "dokument": "k. 12"}
        })
        state = load_component(self.tmpdir, self.syg, "stan")
        self.assertEqual(len(state["os_chronologiczna"]), 1)

    def test_auto_save_argument_update(self):
        """Update istniejącego argumentu (ten sam ID)."""
        auto_save_finding(self.tmpdir, self.syg, {
            "type": "argument",
            "data": {"id": "ARG-001", "tresc": "Wersja 1", "do_pisma": "NIE"}
        })
        auto_save_finding(self.tmpdir, self.syg, {
            "type": "argument",
            "data": {"id": "ARG-001", "tresc": "Wersja 2", "do_pisma": "TAK"}
        })
        state = load_component(self.tmpdir, self.syg, "stan")
        self.assertEqual(len(state["rejestr_argumentow"]), 1)
        self.assertEqual(state["rejestr_argumentow"][0]["tresc"], "Wersja 2")
        self.assertEqual(state["rejestr_argumentow"][0]["do_pisma"], "TAK")


class TestStatus(unittest.TestCase):
    """Testy diagnostyki projektu."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        self.syg = "I ACa 33/25"
        init_structure(self.tmpdir, self.syg)

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_status_existing(self):
        status = get_status(self.tmpdir, self.syg)
        self.assertTrue(status["exists"])
        self.assertEqual(status["etap"], "rozpoznanie")
        self.assertEqual(status["argumenty"], 0)

    def test_status_nonexistent(self):
        status = get_status(self.tmpdir, "X 0/00")
        self.assertFalse(status["exists"])

    def test_list_projects(self):
        init_structure(self.tmpdir, "II K 1/25")
        init_structure(self.tmpdir, "III C 2/25")
        projects = list_projects(self.tmpdir)
        self.assertEqual(len(projects), 3)  # + ACa from setUp


class TestGenerators(unittest.TestCase):
    """Testy generatorów HTML."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        self.syg = "II K 99/25"
        init_structure(self.tmpdir, self.syg)

    def tearDown(self):
        import shutil
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_dashboard_generates(self):
        from generator_dashboard import generate_dashboard
        path = generate_dashboard(self.tmpdir, self.syg)
        self.assertTrue(Path(path).exists())
        content = Path(path).read_text(encoding="utf-8")
        self.assertIn("<!DOCTYPE html>", content)
        self.assertIn("DANACO LexAI Pro", content)
        self.assertIn("dashboard", path.lower())

    def test_dashboard_with_data(self):
        from generator_dashboard import generate_dashboard
        # Dodaj dane testowe
        auto_save_finding(self.tmpdir, self.syg, {
            "type": "argument",
            "data": {
                "id": "ARG-TEST",
                "tresc": "Testowy argument do dashboardu",
                "sila": "silny",
                "funkcja": "kluczowy",
                "do_pisma": "TAK",
                "subsumpcja": {"norma": "art. 7 KPK", "fakt": "F", "dowod": "D", "skutek": "S"}
            }
        })
        path = generate_dashboard(self.tmpdir, self.syg)
        content = Path(path).read_text(encoding="utf-8")
        self.assertIn("ARG-TEST", content)
        self.assertIn("Testowy argument", content)
        self.assertIn("art. 7 KPK", content)

    def test_historia_generates(self):
        from generator_historia import generate_historia
        start_session(self.tmpdir, self.syg)
        path = generate_historia(self.tmpdir, self.syg)
        self.assertTrue(Path(path).exists())
        content = Path(path).read_text(encoding="utf-8")
        self.assertIn("<!DOCTYPE html>", content)
        self.assertIn("Historia sesji", content)

    def test_historia_with_session_data(self):
        from generator_historia import generate_historia
        r = start_session(self.tmpdir, self.syg)
        auto_save_finding(self.tmpdir, self.syg, {
            "type": "argument",
            "data": {"id": "ARG-H1", "tresc": "Argument w historii", "do_pisma": "TAK"}
        })
        end_session(self.tmpdir, self.syg, r["session_id"],
                    podsumowanie="Sesja testowa zakończona")
        path = generate_historia(self.tmpdir, self.syg)
        content = Path(path).read_text(encoding="utf-8")
        self.assertIn("Sesja testowa", content)


if __name__ == "__main__":
    unittest.main()
