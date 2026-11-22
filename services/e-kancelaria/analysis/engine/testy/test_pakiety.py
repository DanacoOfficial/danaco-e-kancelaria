# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy zakresu pakietów, scalania przebiegów i kontroli kompletności wyniku."""

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pakiety  # noqa: E402


def _wynik(warstwy=(), **pola):
    return {"findings": [], "action": {"title": "Złóż sprzeciw", "description": "x"},
            "layers": [{"name": n, "items": [f"{n} {i}" for i in range(ile)]} for n, ile in warstwy],
            "rulings": [], **pola}


class ZakresPakietow(unittest.TestCase):
    def test_pakiety_rozne(self):
        elementy = {p: set(pakiety.zakres({"plan": p}).elementy) for p in pakiety.PLANY}
        self.assertLess(elementy["basic"], elementy["standard"])
        self.assertLess(elementy["standard"], elementy["pro"] | elementy["standard"])
        self.assertIn("warianty", elementy["standard"])
        self.assertNotIn("warianty", elementy["basic"])
        self.assertIn("linia", elementy["enterprise"])
        self.assertNotIn("pismo", elementy["enterprise"])
        self.assertIn("pismo", elementy["pro"])
        self.assertTrue({"mapa", "karta", "pytania_sedziego", "prognoza", "pismo", "linia"} <= elementy["pakiet-sprawy"])
        self.assertEqual(elementy["konsultacja-ekspercka"], elementy["pakiet-sprawy"])

    def test_wersja_pelna_zastepuje_zarys(self):
        e = pakiety.zakres({"plan": "pakiet-sprawy"}).elementy
        self.assertIn("ofensywne_pelne", e)
        self.assertNotIn("ofensywne_zarys", e)
        self.assertIn("dekonstrukcja_poglebiona", e)
        self.assertNotIn("dekonstrukcja", e)

    def test_drugi_przebieg_i_priorytet(self):
        self.assertFalse(pakiety.zakres({"plan": "basic"}).drugi_przebieg)
        self.assertTrue(pakiety.zakres({"plan": "pro"}).drugi_przebieg)
        self.assertTrue(pakiety.zakres({"plan": "basic", "dodatki": ["lex-boost"]}).drugi_przebieg)
        self.assertTrue(pakiety.zakres({"plan": "pakiet-sprawy"}).priorytet)
        self.assertTrue(pakiety.zakres({"plan": "konsultacja-ekspercka"}).priorytet)
        for p in ("basic", "standard", "pro", "enterprise"):
            self.assertFalse(pakiety.zakres({"plan": p}).priorytet, p)

    def test_dodatki_tylko_dozwolone(self):
        # Lex Boost+ nie jest dostępny dla Analizy (basic); Lex Boost nie dla Enterprise.
        self.assertEqual(pakiety.zakres({"plan": "basic", "dodatki": ["lex-boost-plus"]}).dodatki, ())
        self.assertEqual(pakiety.zakres({"plan": "enterprise", "dodatki": ["lex-boost"]}).dodatki, ())
        z = pakiety.zakres({"plan": "standard", "dodatki": ["lex-boost-plus"]})
        self.assertEqual(set(z.dodatki), {"lex-boost-plus", "lex-boost"})
        self.assertTrue(z.glebokosc_max)
        self.assertTrue({"taktyka", "kolejnosc_dowodow", "pytania_sedziego"} <= set(z.elementy))

    def test_lex_boost_plus_nie_daje_pisma(self):
        self.assertFalse(pakiety.zakres({"plan": "standard", "dodatki": ["lex-boost-plus"]}).z_pismem)

    def test_nieznany_plan_to_basic(self):
        self.assertEqual(pakiety.zakres({"plan": "xyz"}).plan, "basic")

    def test_dokupienie_i_rozbudowa(self):
        z = pakiety.zakres({"plan": "lex-boost", "rodzic": {"plan": "pro", "dodatki": []}})
        self.assertEqual(z.plan, "pro")
        self.assertIn("lex-boost", z.dodatki)
        r = pakiety.zakres({"plan": "rozbudowa-analizy", "rodzic": {"plan": "pakiet-sprawy"}})
        self.assertTrue(r.rozbudowa)
        self.assertFalse(r.priorytet)
        self.assertIn("rozbudowa", r.elementy)
        self.assertIn("mapa", r.elementy)

    def test_polecenie_zawiera_elementy(self):
        tekst = "\n".join(pakiety.polecenie_zakresu(pakiety.zakres({"plan": "pakiet-sprawy"})))
        self.assertIn("DOKŁADNIE 21", tekst)
        self.assertIn("Warianty strategii A / B / C", tekst)
        tekst_basic = "\n".join(pakiety.polecenie_zakresu(pakiety.zakres({"plan": "basic"})))
        self.assertIn("`pismo` ma wartość null", tekst_basic)


class KontrolaWyniku(unittest.TestCase):
    def test_braki_i_uzupelnienie(self):
        z = pakiety.zakres({"plan": "standard"})
        wynik = _wynik([("Trzy przebiegi analizy", 3), ("Diagnostyka 7 warstw", 7), ("Oś chronologiczna", 2),
                        ("Podstawa prawna", 2)])
        braki = pakiety.braki(wynik, z)
        self.assertIn("warianty", braki)
        self.assertIn("dekonstrukcja", braki)
        dodatek = _wynik([("Warianty strategii A/B/C", 3)])
        uzup = pakiety.uzupelnij(wynik, dodatek, braki)
        self.assertNotIn("warianty", pakiety.braki(uzup, z))

    def test_skrocona_nazwa_warstwy(self):
        z = pakiety.zakres({"plan": "enterprise"})
        w = _wynik([("Dekonstrukcja stanowiska przeciwnika", 3)])
        self.assertNotIn("dekonstrukcja_poglebiona", pakiety.braki(w, z))
        self.assertIn("podstawy", pakiety.braki(_wynik([("Podstawy", 1)]), z))

    def test_mapa_21_sekcji(self):
        z = pakiety.zakres({"plan": "pakiet-sprawy"})
        niepelna = {"sekcje": [{"tytul": t, "pozycje": ["x"]} for t in pakiety.SEKCJE_MAPY[:20]]}
        self.assertIn("mapa", pakiety.braki(_wynik(mapa_sprawy=niepelna), z))
        pelna = {"sekcje": [{"tytul": t, "pozycje": ["x"]} for t in reversed(pakiety.SEKCJE_MAPY)]}
        uporzadkowana = pakiety.uporzadkuj_mape(pelna)
        self.assertEqual([s["numer"] for s in uporzadkowana["sekcje"]], list(range(1, 22)))
        self.assertEqual(uporzadkowana["sekcje"][0]["tytul"], "Nagłówek sprawy")
        self.assertNotIn("mapa", pakiety.braki(_wynik(mapa_sprawy=uporzadkowana), z))

    def test_pismo_wymagane_w_pro(self):
        z = pakiety.zakres({"plan": "pro"})
        self.assertIn("pismo", pakiety.braki(_wynik(pismo=None), z))
        self.assertNotIn("pismo", pakiety.braki(_wynik(pismo={"petitum": "a", "uzasadnienie": "b"}), z))


class ScalaniePrzebiegow(unittest.TestCase):
    def test_scalanie(self):
        p1 = {"findings": [{"number": "I", "legalBasis": "art. 505 § 1 KPC", "description": "termin"},
                           {"number": "II", "legalBasis": "art. 117 KC", "description": "przedawnienie"}],
              "action": {"title": "Sprzeciw"}, "layers": [{"name": "Strategia", "items": ["A"]}],
              "rulings": [{"signature": "III CZP 1/20", "relevance": "x"}]}
        p2 = {"findings": [{"number": "I", "legalBasis": "Art. 505 §1 kpc", "description": "termin 14 dni"},
                           {"number": "II", "legalBasis": "art. 6 KC", "description": "ciężar dowodu"}],
              "action": {"title": "Sprzeciw"}, "layers": [],
              "rulings": [{"signature": "III CZP 1/20", "relevance": "x"}, {"signature": "I CSK 5/19", "relevance": "y"}]}
        w = pakiety.scal_przebiegi(p1, p2)
        self.assertEqual([f["number"] for f in w["findings"]], ["I", "II", "III"])
        self.assertEqual(w["findings"][2]["legalBasis"], "art. 6 KC")
        self.assertEqual(len(w["rulings"]), 2)
        warstwa = [l for l in w["layers"] if l["name"] == pakiety.NAZWA_DRUGIEGO][0]
        tekst = "\n".join(warstwa["items"])
        self.assertIn("Potwierdzone w obu przebiegach: art. 505 § 1 KPC", tekst)
        self.assertIn("I CSK 5/19", tekst)
        self.assertIn("bez potwierdzenia w drugim", tekst)

    def test_podstawa_bez_artykulu_nie_potwierdza(self):
        p1 = {"findings": [{"number": "I", "legalBasis": "zasady ogólne", "description": "x"}], "rulings": [], "layers": []}
        p2 = {"findings": [{"number": "I", "legalBasis": "orzecznictwo", "description": "y"}], "rulings": [], "layers": []}
        tekst = "\n".join(pakiety.scal_przebiegi(p1, p2)["layers"][-1]["items"])
        self.assertNotIn("Potwierdzone w obu przebiegach", tekst)
        self.assertIn("bez potwierdzenia w drugim", tekst)

    def test_bez_drugiego(self):
        p1 = _wynik()
        self.assertEqual(pakiety.scal_przebiegi(p1, None), p1)



class TestNumeracjiSekcjiPisma(unittest.TestCase):
    def test_tytul_numerowany_w_drafcie_nie_dubluje_numeru(self):
        draft = {"petitum": ["oddalenie powództwa"],
                 "uzasadnienie": [{"tytul": "I. Sprzeciw wniesiony w terminie", "tresc": "Treść."},
                                  {"tytul": "2) Przedawnienie", "tresc": "Treść."},
                                  {"tytul": "Koszty", "tresc": "Treść."}]}
        tekst = pakiety.pismo_z_draftu(draft)["uzasadnienie"]
        self.assertIn("I. Sprzeciw wniesiony w terminie", tekst)
        self.assertNotIn("I. I.", tekst)
        self.assertIn("II. Przedawnienie", tekst)
        self.assertIn("III. Koszty", tekst)

if __name__ == "__main__":
    unittest.main()


class PismoZProjektu(unittest.TestCase):
    PROJEKT = {
        "rodzaj": "Sprzeciw od nakazu zapłaty",
        "komparycja": {"miejscowosc_data": "[miejscowość], dnia [data] r.",
                       "oznaczenie_sadu": "Sąd Rejonowy Lublin-Zachód w Lublinie\nVI Wydział Cywilny\nul. Boczna Lubomelskiej 13, 20-070 Lublin",
                       "sygnatura": "EK PRZEDSIO/26", "strony": "Powód: Windykacja S.A.\nPozwany: [imię i nazwisko]",
                       "wartosc_przedmiotu_sporu": "4 800 zł", "oznaczenie_pisma": "SPRZECIW OD NAKAZU ZAPŁATY"},
        "petitum": [{"tresc": "uchylenie nakazu zapłaty w całości"}, {"tresc": "oddalenie powództwa w całości"}],
        "uzasadnienie": [{"tytul": "Zarzut przedawnienia", "tresc": "a" * 120}, {"tytul": "Brak legitymacji", "tresc": "b" * 120}],
        "wnioski_dowodowe": ["dowód z umowy cesji"],
        "zalaczniki": ["odpis sprzeciwu"],
        "podpis_section": "[własnoręczny podpis]",
    }

    def test_pismo_w_postaci_dla_generatora(self):
        p = pakiety.pismo_z_draftu(self.PROJEKT, {"sygnatura": None})
        self.assertEqual(p["rodzaj"], "Sprzeciw od nakazu zapłaty")
        self.assertEqual(p["sygnatura"], "[sygnatura akt]")
        linie = p["komparycja"].split("\n")
        self.assertEqual(linie[0], "[miejscowość], dnia [data] r.")
        self.assertIn("Sygn. akt: [sygnatura akt]", linie)
        self.assertIn("Powód: Windykacja S.A.", linie)
        self.assertIn("Wartość przedmiotu sporu: 4 800 zł", linie)
        self.assertEqual(linie[-1], "SPRZECIW OD NAKAZU ZAPŁATY")
        self.assertTrue(p["petitum"].startswith("Wnoszę o:"))
        self.assertIn("2) oddalenie powództwa w całości", p["petitum"])
        self.assertIn("I. Zarzut przedawnienia", p["uzasadnienie"])
        self.assertIn("II. Brak legitymacji", p["uzasadnienie"])
        self.assertEqual(p["zalaczniki"], "Załączniki:\n1. odpis sprzeciwu")
        self.assertEqual(p["wnioski_dowodowe"], "1. dowód z umowy cesji")
        self.assertEqual(pakiety.braki({"pismo": p}, pakiety.zakres({"plan": "pro"}))
                         .count("pismo"), 0)

    def test_strony_spoza_materialu_klienta_jako_luka(self):
        """Nazwa strony, której nie ma w materiale klienta, nie trafia do komparycji (jak sygnatura)."""
        projekt = dict(self.PROJEKT, komparycja=dict(self.PROJEKT["komparycja"],
                       strony="Powód: Wymyślona Windykacja S.A., ul. Fikcyjna 1\nPozwany: Jan Kowalski, ul. Prosta 2"))
        linie = pakiety.pismo_z_draftu(projekt, {}, "Nakaz zapłaty doręczony Janowi Kowalskiemu. Pozwany: Jan  Kowalski")["komparycja"].split("\n")
        self.assertIn("Powód: [imię i nazwisko albo nazwa], [adres]", linie)
        self.assertIn("Pozwany: Jan Kowalski, ul. Prosta 2", linie)
        self.assertNotIn("Wymyślona", "\n".join(linie))
        # Bez materiału (wywołanie bez kontroli) wiersze zostają jak w projekcie.
        self.assertIn("Powód: Wymyślona Windykacja S.A., ul. Fikcyjna 1", pakiety.pismo_z_draftu(projekt, {})["komparycja"])

    def test_sygnatura_z_naglowka_sprawy_i_brak_projektu(self):
        self.assertEqual(pakiety.pismo_z_draftu(self.PROJEKT, {"sygnatura": "VI Nc-e 123/26"})["sygnatura"], "VI Nc-e 123/26")
        self.assertIsNone(pakiety.pismo_z_draftu({"petitum": []}))
        self.assertIsNone(pakiety.pismo_z_draftu(None))

    def test_zakres_bez_mapy_i_karty_wymaga_null(self):
        tekst = "\n".join(pakiety.polecenie_zakresu(pakiety.zakres({"plan": "basic"})))
        self.assertIn("`mapa_sprawy` ma wartość null", tekst)
        self.assertIn("`karta_kontrolna` ma wartość null", tekst)
        tekst = "\n".join(pakiety.polecenie_zakresu(pakiety.zakres({"plan": "pakiet-sprawy"})))
        self.assertNotIn("`mapa_sprawy` ma wartość null", tekst)
