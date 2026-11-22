# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Test regresyjny S15 — DanacoKoszty w Gate 1 (W5, v8.3.15).

Zamyka lukę W5: DanacoKoszty (455 linii kalkulatora UKSC) istniał, ale
nie był wpięty w Audit. Po v8.3.15 Gate 1 wywołuje DanacoKoszty informacyjnie:

- Brak pola oplata_uiszczona ani wniosek_o_zwolnienie_z_kosztow → ostrzeżenie
- Niezgodność deklarowanej opłaty z kalkulatorem (>5 zł różnicy) → ostrzeżenie
- Profile zwolnione (oświadczenie, subsydiarny akt oskarżenia, sprawy karne) →
  walidacja pomijana

Walidacja informacyjna (`ostrzezenia_oplaty` w wyniku Gate 1) — nie blokuje.
"""
import unittest
import tempfile
import shutil


class TestOplatyGate1(unittest.TestCase):
    """Walidacja opłat UKSC w Gate 1."""

    def test_pozew_cywilny_bez_oplaty_daje_ostrzezenie(self):
        """Pozew cywilny z WPS bez oplata_uiszczona → ostrzeżenie OPLATA_NIEPODANA."""
        from danaco_audit.audit import gate1_dopuszczalnosc
        naglowek = {
            'rezim': 'cywilny',
            'wartosc_przedmiotu_sporu': 50000,
            # BRAK oplata_uiszczona ani wniosek_o_zwolnienie
        }
        draft = {
            'profil_pisma': 'pozew',
            'komparycja': {'oznaczenie_sadu': 'SR Cieszyn'},
        }
        wynik = gate1_dopuszczalnosc(naglowek, draft)
        self.assertTrue(wynik['ok'], "Brak opłaty nie powinien blokować Gate 1")
        self.assertIn('ostrzezenia_oplaty', wynik)
        self.assertTrue(any('OPLATA_NIEPODANA' in o for o in wynik['ostrzezenia_oplaty']))

    def test_pozew_z_uiszczoną_opłatą_zgodna(self):
        """Pozew z opłatą zgodną z kalkulatorem (5% z 50000 = 2500) → bez ostrzeżeń."""
        from danaco_audit.audit import gate1_dopuszczalnosc
        naglowek = {
            'rezim': 'cywilny',
            'wartosc_przedmiotu_sporu': 50000,
            'oplata_uiszczona': 2500,  # 5% × 50 000 = 2 500 zł
        }
        draft = {'profil_pisma': 'pozew', 'komparycja': {'oznaczenie_sadu': 'SR'}}
        wynik = gate1_dopuszczalnosc(naglowek, draft)
        self.assertTrue(wynik['ok'])
        # Nie powinno być ostrzeżeń o niezgodności
        ostrz = wynik.get('ostrzezenia_oplaty', [])
        self.assertFalse(any('OPLATA_NIEZGODNA' in o for o in ostrz))

    def test_pozew_z_błędną_opłatą_daje_ostrzezenie(self):
        """Pozew z opłatą znacząco różną od kalkulatora → OPLATA_NIEZGODNA."""
        from danaco_audit.audit import gate1_dopuszczalnosc
        naglowek = {
            'rezim': 'cywilny',
            'wartosc_przedmiotu_sporu': 50000,
            'oplata_uiszczona': 100,  # powinno być 2500
        }
        draft = {'profil_pisma': 'pozew', 'komparycja': {'oznaczenie_sadu': 'SR'}}
        wynik = gate1_dopuszczalnosc(naglowek, draft)
        self.assertTrue(wynik['ok'])  # nadal OK — to ostrzeżenie informacyjne
        self.assertIn('ostrzezenia_oplaty', wynik)
        self.assertTrue(any('OPLATA_NIEZGODNA' in o for o in wynik['ostrzezenia_oplaty']))

    def test_pozew_z_wnioskiem_o_zwolnienie_bez_ostrzezenia(self):
        """Pozew z wnioskiem o zwolnienie z kosztów → bez ostrzeżeń."""
        from danaco_audit.audit import gate1_dopuszczalnosc
        naglowek = {
            'rezim': 'cywilny',
            'wartosc_przedmiotu_sporu': 50000,
            'wniosek_o_zwolnienie_z_kosztow': True,
        }
        draft = {'profil_pisma': 'pozew', 'komparycja': {'oznaczenie_sadu': 'SR'}}
        wynik = gate1_dopuszczalnosc(naglowek, draft)
        self.assertTrue(wynik['ok'])
        # Brak OPLATA_NIEPODANA — wniosek o zwolnienie wystarcza
        ostrz = wynik.get('ostrzezenia_oplaty', [])
        self.assertFalse(any('OPLATA_NIEPODANA' in o for o in ostrz))

    def test_sprawa_karna_pomija_walidacje_oplaty(self):
        """Sprawy karne — pomijanie walidacji opłaty stosunkowej."""
        from danaco_audit.audit import gate1_dopuszczalnosc
        naglowek = {'rezim': 'karny'}
        draft = {'profil_pisma': 'apelacja',
                 'komparycja': {'oznaczenie_sadu': 'SO Bielsko'}}
        wynik = gate1_dopuszczalnosc(naglowek, draft)
        self.assertTrue(wynik['ok'])
        # Karne — bez ostrzeżeń o opłacie stosunkowej
        ostrz = wynik.get('ostrzezenia_oplaty', [])
        self.assertEqual(len(ostrz), 0)

    def test_oswiadczenie_pomija_walidacje(self):
        """Profil oswiadczenie — bez opłaty stosunkowej."""
        from danaco_audit.audit import gate1_dopuszczalnosc
        naglowek = {'rezim': 'cywilny', 'wartosc_przedmiotu_sporu': 50000}
        draft = {'profil_pisma': 'oswiadczenie',
                 'komparycja': {'oznaczenie_sadu': 'SR'}}
        wynik = gate1_dopuszczalnosc(naglowek, draft)
        self.assertTrue(wynik['ok'])
        ostrz = wynik.get('ostrzezenia_oplaty', [])
        self.assertEqual(len(ostrz), 0)


if __name__ == '__main__':
    unittest.main()
