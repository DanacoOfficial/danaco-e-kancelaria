# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy walidacja_zrodel.py: sygnatury w odpowiedziach tylko ze źródeł sesji.

Uruchomienie z katalogu engine: python3 -B -m unittest test_walidacja_zrodel
"""

import json
import unittest

import walidacja_zrodel as w

ZRODLA = [{"id": "O1", "sygnatura": "I CSK 123/20"}, {"id": "O2", "sygnatura": "III CZP 25/19, II CSK 7/2018"}]


class RozpoznawanieSygnatur(unittest.TestCase):
    def test_typowe_sygnatury_polskich_sadow(self):
        for sygnatura in ("I ACa 1234/19", "III CZP 25/19", "II FSK 1234/2020", "I C 12/21", "V Ca 5/20", "SK 5/14", "K 12/18",
                          "KIO 1234/22", "II PK 3/17", "XXV C 456/23", "C-123/20"):
            self.assertEqual(w.znajdz(f"Zob. wyrok {sygnatura}, LEX."), [sygnatura], sygnatura)

    def test_numery_faktur_i_zwykle_ulamki_to_nie_sygnatury(self):
        for tekst in ("Faktura FV 12/2020 nie została zapłacona.", "Pismo Nr 5/2020 z dnia 3 maja.", "Udział 1/2 w nieruchomości.",
                      "Art. 505 § 1 kpc oraz art. 118 kc.", "Kwota 12/20 zł", "Umowa z 12/03/2020."):
            self.assertEqual(w.znajdz(tekst), [], tekst)

    def test_normalizacja_ignoruje_spacje_wielkosc_liter_i_myslniki(self):
        self.assertEqual(w.normalizuj(" I  ACa 12 / 20 "), w.normalizuj("i aca 12/20"))
        self.assertEqual(w.normalizuj("C‑123/20"), w.normalizuj("C-123/20"))


class ZbiorDozwolonych(unittest.TestCase):
    def test_zrodla_opis_i_wypowiedzi_uczestnika(self):
        zbior = w.dozwolone(ZRODLA, "Moja sprawa toczy się pod sygn. akt I C 77/24.")
        for sygnatura in ("I CSK 123/20", "III CZP 25/19", "II CSK 7/2018", "I C 77/24"):
            self.assertIn(w.normalizuj(sygnatura), zbior, sygnatura)
        self.assertNotIn(w.normalizuj("I CSK 999/20"), zbior)

    def test_zle_zrodla_nie_wywracaja(self):
        self.assertEqual(w.dozwolone(None), set())
        self.assertEqual(w.dozwolone([1, "x", {"sygnatura": None}, {"sygnatura": "  "}]), set())


class Wykrywanie(unittest.TestCase):
    def setUp(self):
        self.zbior = w.dozwolone(ZRODLA)

    def test_sygnatura_ze_zrodel_przechodzi_nawet_z_inna_pisownia(self):
        self.assertEqual(w.naruszenia("Powołam wyrok SN z 5 maja 2020 r., I CSK 123/20.", self.zbior), [])
        self.assertEqual(w.znajdz("Zob. I  CSK 123 / 20."), ["I  CSK 123 / 20"])
        self.assertEqual(w.naruszenia("Zob. I  CSK 123 / 20.", self.zbior), [])

    def test_sygnatura_spoza_zrodel_to_naruszenie(self):
        self.assertEqual(w.naruszenia("Wyrok SN z 2019 r., II CSK 999/19, jest tu kluczowy.", self.zbior), ["II CSK 999/19"])
        self.assertEqual(w.naruszenia("Każda sygnatura bez źródeł jest naruszeniem: I CSK 123/20", set()), ["I CSK 123/20"])

    def test_odpowiedz_json_jest_sprawdzana_po_wartosciach(self):
        odpowiedz = json.dumps({"ryzyka": [{"opis": "Zob. III CZP 1/99.", "podstawa": ""}],
                                "kierunki_orzecznicze": [{"przepis": "art. 118 kc", "znaczenie": "x", "sygnatura": "I CSK 123/20"}]})
        self.assertEqual(w.naruszenia(odpowiedz, self.zbior), ["III CZP 1/99"])


class Wycinanie(unittest.TestCase):
    def setUp(self):
        self.zbior = w.dozwolone(ZRODLA)

    def test_wyciecie_z_tekstu_rundy_zachowuje_linie_rol(self):
        tekst = "SĘDZIA: Czy zna Pan wyrok (sygn. akt II CSK 999/19) w tej sprawie?\nPEŁNOMOCNIK PRZECIWNIKA: Zarzucam brak dowodu."
        nowy, wyciete = w.przetworz(tekst, self.zbior)
        self.assertEqual(wyciete, ["II CSK 999/19"])
        self.assertEqual(nowy, "SĘDZIA: Czy zna Pan wyrok w tej sprawie?\nPEŁNOMOCNIK PRZECIWNIKA: Zarzucam brak dowodu.")

    def test_wyciecie_zostawia_sygnatury_ze_zrodel(self):
        tekst = "Wyroki: I CSK 123/20 oraz II CSK 999/19."
        nowy, wyciete = w.przetworz(tekst, self.zbior)
        self.assertEqual(wyciete, ["II CSK 999/19"])
        self.assertIn("I CSK 123/20", nowy)
        self.assertNotIn("999", nowy)

    def test_json_z_naruszeniem_jest_zapisywany_ponownie_a_sygnatura_kierunku_czyszczona(self):
        odpowiedz = json.dumps({"pytania": [{"pytanie": "Co z wyrokiem II CSK 5/10?", "uwaga": ""}],
                                "kierunki_orzecznicze": [{"przepis": "art. 471 kc", "znaczenie": "Linia", "sygnatura": "V CSK 8/11"},
                                                         {"przepis": "art. 118 kc", "znaczenie": "Linia", "sygnatura": "I CSK 123/20"}]},
                               ensure_ascii=False)
        nowy, wyciete = w.przetworz(odpowiedz, self.zbior)
        wynik = json.loads(nowy)
        self.assertEqual(sorted(wyciete), ["II CSK 5/10", "V CSK 8/11"])
        self.assertNotIn("II CSK 5/10", nowy)
        self.assertEqual([k["sygnatura"] for k in wynik["kierunki_orzecznicze"]], ["", "I CSK 123/20"])

    def test_json_bez_naruszen_wraca_bez_zmian(self):
        odpowiedz = '{"scoring":  61, "ryzyka": []}'
        self.assertEqual(w.przetworz(odpowiedz, self.zbior), (odpowiedz, []))

    def test_pole_sygnatura_z_tekstem_bez_wzorca_jest_czyszczone(self):
        odpowiedz = json.dumps({"kierunki_orzecznicze": [{"przepis": "x", "znaczenie": "y", "sygnatura": "orzeczenie SN z 2020 r."}]})
        nowy, wyciete = w.przetworz(odpowiedz, self.zbior)
        self.assertEqual(json.loads(nowy)["kierunki_orzecznicze"][0]["sygnatura"], "")
        self.assertEqual(len(wyciete), 1)

    def test_puste_nawiasy_i_interpunkcja_po_wycieciu(self):
        nowy, _ = w.przetworz("Wyrok SN z 2019 r. (II CSK 999/19), jak wskazano, ma znaczenie.", self.zbior)
        self.assertEqual(nowy, "Wyrok SN z 2019 r., jak wskazano, ma znaczenie.")


if __name__ == "__main__":
    unittest.main()
