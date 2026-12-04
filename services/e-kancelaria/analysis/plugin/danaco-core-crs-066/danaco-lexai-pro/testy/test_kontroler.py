#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro v8.2.1 — testy kontrolera
"""
import json
import sys
import pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "skrypty"))

from kontroler import (
    lint_tekst,
    cp0_start,
    cp1_analiza,
    cp2_porzadkowanie,
    cp3_strategia,
    cp4_konsolidacja,
    cp5_przed_pismem,
    cp6_po_pismie,
)


# ─── LINT ────────────────────────────────────────────────────────────────────

class TestLint:
    def test_czysty_tekst_przechodzi(self):
        wyniki = lint_tekst("Pozwany naruszył art. 471 KC przez brak zapłaty.")
        assert all(w.status != "FAIL" for w in wyniki)

    def test_hedging_wykrywany(self):
        wyniki = lint_tekst("Wydaje się, że pozwany mógł naruszyć przepisy.")
        assert any(w.status == "FAIL" for w in wyniki)

    def test_odsylanie_wykrywane(self):
        wyniki = lint_tekst("Wymaga weryfikacji przez operatora.")
        assert any(w.status == "FAIL" for w in wyniki)

    def test_moze_wykrywane(self):
        wyniki = lint_tekst("Można rozważyć zastosowanie art. 415 KC.")
        assert any(w.status == "FAIL" for w in wyniki)

    def test_pismo_identyfikator_techniczny(self):
        wyniki = lint_tekst("Jak wynika z D001, pozwany nie zapłacił.", tryb="pismo")
        assert any(w.status == "FAIL" and "identyfikator" in w.opis for w in wyniki)

    def test_pismo_nazwa_pliku(self):
        wyniki = lint_tekst("Zgodnie z dokumentem faktura.pdf z dnia...", tryb="pismo")
        assert any(w.status == "FAIL" and "nazwa pliku" in w.opis for w in wyniki)

    def test_pismo_czysty_tekst(self):
        tekst = """Powód wnosi o zasądzenie od Pozwanego kwoty 87 500 zł.
        Pozwany, pomimo wymagalności świadczenia, uchylił się od zapłaty.
        Stosownie do art. 471 Kodeksu cywilnego dłużnik obowiązany jest do naprawienia szkody."""
        wyniki = lint_tekst(tekst, tryb="pismo")
        assert all(w.status != "FAIL" for w in wyniki)


# ─── CP-0 ────────────────────────────────────────────────────────────────────

class TestCP0:
    def test_poprawny_start(self):
        stan = {"rezim": "cywilny", "etap": "rozpoznanie", "blokady_aktywne": 12, "tryb_autonomiczny": True}
        wyniki = cp0_start(stan)
        assert all(w.status == "PASS" for w in wyniki)

    def test_brak_rezimu(self):
        stan = {"rezim": "", "etap": "rozpoznanie", "blokady_aktywne": 12}
        wyniki = cp0_start(stan)
        assert any(w.status == "FAIL" and "Reżim" in w.opis for w in wyniki)

    def test_za_malo_blokad(self):
        stan = {"rezim": "cywilny", "etap": "rozpoznanie", "blokady_aktywne": 8}
        wyniki = cp0_start(stan)
        assert any(w.status == "FAIL" and "blokad" in w.opis for w in wyniki)


# ─── CP-1 ────────────────────────────────────────────────────────────────────

class TestCP1:
    def test_kompletna_analiza(self):
        stan = {
            "dokumenty": [
                {"nazwa": "Pozew", "status": "rdzeń", "tryb_odczytu": "DEEP", "analiza_szczegolowa": True},
                {"nazwa": "Odpowiedź", "status": "rdzeń", "tryb_odczytu": "DEEP", "analiza_szczegolowa": True},
            ],
            "macierz_twardych_danych": [{"element": "kwota", "wartosc_a": "87500"}],
            "os_chronologiczna": [{"data": "2025-01-15", "zdarzenie": "zawarcie umowy"}],
            "rejestr_niespojnosci": [],
            "mapa_sprawy_wersja": 1,
        }
        wyniki = cp1_analiza(stan)
        assert all(w.status == "PASS" for w in wyniki)

    def test_brak_tabeli_pokrycia(self):
        stan = {"dokumenty": []}
        wyniki = cp1_analiza(stan)
        assert any(w.status == "FAIL" and "tabeli pokrycia" in w.opis for w in wyniki)

    def test_rdzeniowy_bez_deep(self):
        stan = {
            "dokumenty": [{"nazwa": "Pozew", "status": "rdzeń", "tryb_odczytu": "SKIM"}],
            "macierz_twardych_danych": [],
            "os_chronologiczna": [],
            "mapa_sprawy_wersja": 0,
        }
        wyniki = cp1_analiza(stan)
        assert any(w.status == "FAIL" and "DEEP" in w.opis for w in wyniki)

    def test_brak_macierzy(self):
        stan = {
            "dokumenty": [{"nazwa": "Pozew", "status": "rdzeń", "tryb_odczytu": "DEEP", "analiza_szczegolowa": True}],
            "macierz_twardych_danych": [],
            "os_chronologiczna": [{"data": "2025-01-15"}],
            "rejestr_niespojnosci": [],
            "mapa_sprawy_wersja": 1,
        }
        wyniki = cp1_analiza(stan)
        assert any(w.status == "FAIL" and "macierzy" in w.opis for w in wyniki)


# ─── CP-2 ────────────────────────────────────────────────────────────────────

class TestCP2:
    def test_kompletne_porzadkowanie(self):
        stan = {
            "dekonstrukcja_przeciwnika": [{"twierdzenie": "X", "wniosek": "zarzut Y"}],
            "rejestr_argumentow": [
                {"tresc": "A1", "do_pisma": "TAK", "subsumpcja": {"norma": "art. 471 KC"}, "funkcja": "główny"},
            ],
            "fakty": [{"fakt": "brak zapłaty", "dowod_contra": None}],
        }
        wyniki = cp2_porzadkowanie(stan)
        assert all(w.status in ("PASS", "OSTRZEŻENIE") for w in wyniki)

    def test_brak_dekonstrukcji(self):
        stan = {"dekonstrukcja_przeciwnika": [], "rejestr_argumentow": [], "fakty": []}
        wyniki = cp2_porzadkowanie(stan)
        assert any(w.status == "FAIL" and "dekonstrukcji" in w.opis.lower() for w in wyniki)


# ─── CP-5 ────────────────────────────────────────────────────────────────────

class TestCP5:
    def test_gotowy_do_pisma(self):
        stan = {
            "material_do_pisma": [{"akapit": str(i)} for i in range(10)],
            "rejestr_argumentow": [
                {"tresc": "A1", "do_pisma": "TAK", "funkcja": "główny", "autorytet": "SN III CZP 1/24"},
            ],
            "strategia_zatwierdzona": True,
            "konsolidacja_pass": True,
        }
        wyniki = cp5_przed_pismem(stan)
        assert all(w.status == "PASS" for w in wyniki)

    def test_brak_materialu(self):
        stan = {
            "material_do_pisma": [],
            "rejestr_argumentow": [],
            "strategia_zatwierdzona": True,
            "konsolidacja_pass": True,
        }
        wyniki = cp5_przed_pismem(stan)
        assert any(w.status == "FAIL" and "materiału" in w.opis for w in wyniki)

    def test_argument_bez_autorytetu(self):
        stan = {
            "material_do_pisma": [{"akapit": str(i)} for i in range(10)],
            "rejestr_argumentow": [
                {"tresc": "A1", "do_pisma": "TAK", "funkcja": "główny", "autorytet": None},
            ],
            "strategia_zatwierdzona": True,
            "konsolidacja_pass": True,
        }
        wyniki = cp5_przed_pismem(stan)
        assert any(w.status == "FAIL" and "autorytetu" in w.opis for w in wyniki)


# ─── CP-6 ────────────────────────────────────────────────────────────────────

class TestCP6:
    def test_dobre_pismo(self):
        tekst = """
        Sąd Rejonowy w Katowicach, I Wydział Cywilny
        Sygnatura akt: I C 123/25
        Powód: Jan Kowalski
        Pozwany: XYZ sp. z o.o.

        POZEW O ZAPŁATĘ

        Powód wnosi o zasądzenie od Pozwanego kwoty 87 500 zł z odsetkami.

        """ + "Uzasadnienie. " * 30
        wyniki = cp6_po_pismie({}, tekst)
        assert all(w.status in ("PASS", "OSTRZEŻENIE") for w in wyniki)

    def test_hedging_w_pismie(self):
        tekst = "Wydaje się, że pozwany mógł naruszyć. " * 20
        wyniki = cp6_po_pismie({}, tekst)
        assert any(w.status == "FAIL" for w in wyniki)
