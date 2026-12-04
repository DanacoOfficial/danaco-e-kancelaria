# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy nagłówka sprawy (`wynik["sprawa"]`) i danych stron od klienta — bez CLI i bez sieci."""

import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pakiety  # noqa: E402
import sprawa  # noqa: E402

OPIS = ("Dostałem z e-sądu nakaz zapłaty na 4 800 zł od firmy windykacyjnej. Nakaz doręczono 5 października 2026. "
        "Sygnatura w nakazie: VI Nc-e 1234567/26.")
DANE = {"sprawa_id": "s1", "kategoria": "windykacja", "odpowiedzi": {"opis": OPIS}}
PELNY = {
    "sad": "Sąd Rejonowy Lublin-Zachód w Lublinie", "wydzial": "VI Wydział Cywilny",
    "adres_sadu": "ul. Boczna Lubomelskiej 13, 20-070 Lublin", "sygnatura": "VI Nc-e 1234567/26",
    "termin": "2026-10-19", "wartosc_sporu": "4 800,00 zł",
    "strona_klienta": {"rola": "Pozwany", "nazwa": None, "adres": None},
    "strona_przeciwna": {"rola": "Powód", "nazwa": "Kredyt-Pol Sp. z o.o.", "adres": "ul. Prosta 1, 00-001 Warszawa"},
    "rodzaj_postepowania": "elektroniczne postępowanie upominawcze",
}


def _z(**zmiany):
    wynik = dict(PELNY)
    wynik.update(zmiany)
    return wynik


class Normalizacja(unittest.TestCase):
    def test_stala_postac_i_dziewiec_kluczy(self):
        n, odrzucone = sprawa.normalizuj(None, DANE)
        self.assertEqual(tuple(n), sprawa.KLUCZE)
        self.assertTrue(all(v is None for v in n.values()))
        self.assertEqual(odrzucone, [])

    def test_kompletny_naglowek_przechodzi(self):
        materialy = OPIS + "\nKredyt-Pol Sp. z o.o., ul. Prosta 1, 00-001 Warszawa"
        n, odrzucone = sprawa.normalizuj(_z(), DANE, materialy)
        self.assertEqual(odrzucone, [])
        self.assertEqual(n["sad"], "Sąd Rejonowy Lublin-Zachód w Lublinie")
        self.assertEqual(n["wydzial"], "VI Wydział Cywilny")
        self.assertEqual(n["adres_sadu"], "ul. Boczna Lubomelskiej 13, 20-070 Lublin")
        self.assertEqual(n["sygnatura"], "VI Nc-e 1234567/26")
        self.assertEqual((n["termin"], n["wartosc_sporu"]), ("2026-10-19", "4 800,00 zł"))
        self.assertEqual(n["strona_klienta"], {"rola": "pozwany", "nazwa": None, "adres": None})
        self.assertEqual(n["strona_przeciwna"]["nazwa"], "Kredyt-Pol Sp. z o.o.")

    def test_tresc_zastepcza_to_null(self):
        surowa = _z(sad="[oznaczenie sądu]", wydzial="brak w materiale — do uzupełnienia", sygnatura="[sygnatura z nakazu]",
                    termin="nieustalony", wartosc_sporu="brak", rodzaj_postepowania="do ustalenia",
                    strona_przeciwna={"rola": "powód", "nazwa": "pełna firma powoda wskazana w nakazie", "adres": "[adres]"},
                    adres_sadu="z nagłówka nakazu")
        n, _ = sprawa.normalizuj(surowa, DANE)
        for klucz in ("sad", "wydzial", "adres_sadu", "sygnatura", "termin", "wartosc_sporu", "rodzaj_postepowania"):
            self.assertIsNone(n[klucz], klucz)
        self.assertEqual(n["strona_przeciwna"], {"rola": "powód", "nazwa": None, "adres": None})

    def test_opis_zamiast_nazwy_strony_to_null(self):
        for opis in ("firma windykacyjna (nabywca wierzytelności)", "Sklep internetowy", "Powód", "pracodawca"):
            n, _ = sprawa.normalizuj(_z(strona_przeciwna={"rola": "powód", "nazwa": opis, "adres": None}), DANE)
            self.assertIsNone((n["strona_przeciwna"] or {}).get("nazwa"), opis)
        for nazwa in ("Jan Kowalski", "Allegro", "Kredyt-Pol Sp. z o.o.", "Bank PKO BP", "Skarb Państwa"):
            self.assertTrue(sprawa.oznaczenie_wlasne(nazwa), nazwa)

    def test_sygnatura_spoza_materialu_wypada(self):
        n, odrzucone = sprawa.normalizuj(_z(sygnatura="VI Nc-e 9999999/26"), DANE)
        self.assertIsNone(n["sygnatura"])
        self.assertIn("sygnatura", odrzucone)

    def test_sygnatura_robocza_plugin_nie_jest_sygnatura_sprawy(self):
        n, _ = sprawa.normalizuj(_z(sygnatura="EK 145747/26"), dict(DANE, odpowiedzi={"opis": "EK 145747/26"}))
        self.assertIsNone(n["sygnatura"])

    def test_sygnatura_z_tekstu_akt(self):
        with tempfile.NamedTemporaryFile("w", suffix=".txt", encoding="utf-8", delete=False) as f:
            f.write("Sąd Rejonowy Lublin-Zachód\nSygn. akt VI Nc-e 1234567/26\nKwota 4800,00 zł")
        try:
            dane = {"sprawa_id": "s", "odpowiedzi": {"opis": "załączam nakaz"}, "_akta": [{"tekst": f.name}]}
            n, odrzucone = sprawa.normalizuj({"sygnatura": "VI Nc-e 1234567/26", "wartosc_sporu": "4 800 zł"}, dane)
        finally:
            os.unlink(f.name)
        self.assertEqual((n["sygnatura"], n["wartosc_sporu"], odrzucone), ("VI Nc-e 1234567/26", "4 800,00 zł", []))

    def test_wartosc_sporu_formaty_i_kontrola(self):
        for podana, oczekiwana in (("4800", "4 800,00 zł"), (4800, "4 800,00 zł"), ("4 800,00 zł", "4 800,00 zł"),
                                   ("4 800 zł", "4 800,00 zł"), ("4 800,5 PLN", "4 800,50 zł")):
            n, odrzucone = sprawa.normalizuj({"wartosc_sporu": podana}, DANE)
            self.assertEqual((n["wartosc_sporu"], odrzucone), (oczekiwana, []), podana)
        # Kwota wyliczona przez model, której nie ma w materiale klienta, wypada.
        n, odrzucone = sprawa.normalizuj({"wartosc_sporu": "6 123,00 zł"}, DANE)
        self.assertIsNone(n["wartosc_sporu"])
        self.assertEqual(odrzucone, ["wartosc_sporu"])
        # Kwota nie skleja się z sąsiednią liczbą („5 200 3 miesiące”).
        n, _ = sprawa.normalizuj({"wartosc_sporu": "5200"}, dict(DANE, odpowiedzi={"opis": "laptop za 5 200 3 miesiące temu"}))
        self.assertEqual(n["wartosc_sporu"], "5 200,00 zł")

    def test_adres_sadu_wymaga_kodu_i_zgodnego_miasta(self):
        n, odrzucone = sprawa.normalizuj({"sad": "Sąd Rejonowy w Lublinie", "adres_sadu": "ul. Zmyślona 5"}, DANE)
        self.assertIsNone(n["adres_sadu"])
        self.assertEqual(odrzucone, ["adres_sadu"])
        n, _ = sprawa.normalizuj({"sad": "Sąd Rejonowy w Lublinie", "adres_sadu": "ul. Zmyślona 5, 00-001 Gdańsk"}, DANE)
        self.assertIsNone(n["adres_sadu"], "miasto z adresu niezgodne z nazwą sądu")
        n, _ = sprawa.normalizuj({"sad": "Sąd Rejonowy dla Łodzi-Śródmieścia", "adres_sadu": "ul. Kopernika 1, 90-001 Łódź"}, DANE)
        self.assertEqual(n["adres_sadu"], "ul. Kopernika 1, 90-001 Łódź")
        n, _ = sprawa.normalizuj({"sad": "Sąd Rejonowy w Opolu", "adres_sadu": "ul. Kopernika 1, 90-001 Łódź"}, DANE)
        self.assertIsNone(n["adres_sadu"], "Łódź nie pasuje do sądu w Opolu (litera ł nie może wypaść z porównania)")
        # Adres obecny w materiale klienta jest pewny niezależnie od nazwy sądu.
        n, _ = sprawa.normalizuj({"sad": "Sąd Rejonowy", "adres_sadu": "ul. Boczna 13, 20-070 Lublin"},
                                 dict(DANE, odpowiedzi={"opis": "Adres sądu: ul. Boczna 13, 20-070 Lublin"}))
        self.assertEqual(n["adres_sadu"], "ul. Boczna 13, 20-070 Lublin")

    def test_wydzial_i_adres_wpisane_w_nazwe_sadu_sa_rozdzielone(self):
        n, _ = sprawa.normalizuj(
            {"sad": "Sąd Rejonowy Lublin-Zachód w Lublinie (e-sąd), VI Wydział Cywilny, ul. Boczna Lubomelskiej 13, 20-070 Lublin"}, DANE)
        self.assertEqual(n["sad"], "Sąd Rejonowy Lublin-Zachód w Lublinie")
        self.assertEqual(n["wydzial"], "VI Wydział Cywilny")
        self.assertEqual(n["adres_sadu"], "ul. Boczna Lubomelskiej 13, 20-070 Lublin")
        n, _ = sprawa.normalizuj({"sad": "Sąd Rejonowy w Lublinie — sąd, który wydał nakaz zapłaty"}, DANE)
        self.assertEqual(n["sad"], "Sąd Rejonowy w Lublinie")

    def test_termin(self):
        for podany, oczekiwany in (("2026-10-19", "2026-10-19"), ("19 października 2026 r. — dwa tygodnie od doręczenia", "2026-10-19"),
                                   ("19.10.2026", "2026-10-19"), ("2026-10-19 (dwa tygodnie)", "2026-10-19"),
                                   ("Niezwłocznie; roszczenie przedawnia się po pięciu latach", "Niezwłocznie"),
                                   ("Wezwanie do zapłaty — niezwłocznie, nie później niż w terminie 30 dni", None),
                                   ("Dwa tygodnie od dnia doręczenia nakazu zapłaty (art. 480[2] KPC)", "Dwa tygodnie od dnia doręczenia nakazu zapłaty"),
                                   ("14 dni od doręczenia wezwania sprzedawcy; zwrot ceny — 14 dni", "14 dni od doręczenia wezwania sprzedawcy"),
                                   ("2026-13-45", None), ("", None), ("[termin]", None), (None, None)):
            self.assertEqual(sprawa.normalizuj({"termin": podany}, DANE)[0]["termin"], oczekiwany, str(podany))

    def test_obce_typy_nie_psuja_wyniku(self):
        n, _ = sprawa.normalizuj({"sad": 5, "strona_klienta": "Jan", "strona_przeciwna": [1], "termin": {"a": 1}}, DANE)
        self.assertEqual(tuple(n), sprawa.KLUCZE)
        self.assertIsNone(n["strona_klienta"])
        self.assertIsNone(sprawa.normalizuj("tekst", DANE)[0]["sad"])

    def test_kompletny_naglowek(self):
        self.assertTrue(sprawa.kompletny_naglowek({k: None for k in sprawa.KLUCZE}))
        self.assertFalse(sprawa.kompletny_naglowek({"sad": None}))
        self.assertFalse(sprawa.kompletny_naglowek(None))


class DaneStronOdKlienta(unittest.TestCase):
    DS = {"klient": {"imie_nazwisko": "Jan Kowalski", "adres": "ul. Długa 5/7, 00-001 Warszawa", "pesel": "44051401359"},
          "strona_przeciwna": {"nazwa": "Kredyt-Pol Sp. z o.o.", "adres": "ul. Prosta 1, 00-002 Warszawa", "nip": "1"},
          "sygnatura": "VI Nc-e 7654321/26", "obce": "x"}

    def test_pesel_i_obce_klucze_nie_przechodza(self):
        ds = sprawa.oczysc_dane_stron(self.DS)
        self.assertEqual(ds, {"klient": {"imie_nazwisko": "Jan Kowalski", "adres": "ul. Długa 5/7, 00-001 Warszawa"},
                              "strona_przeciwna": {"nazwa": "Kredyt-Pol Sp. z o.o.", "adres": "ul. Prosta 1, 00-002 Warszawa"},
                              "sygnatura": "VI Nc-e 7654321/26"})
        self.assertNotIn("44051401359", str(ds))
        self.assertIsNone(sprawa.oczysc_dane_stron({"klient": {"imie_nazwisko": "  "}}))
        self.assertIsNone(sprawa.oczysc_dane_stron("tekst"))
        self.assertIsNone(sprawa.oczysc_dane_stron({"sygnatura": "bez cyfr"}))

    def test_sygnatura_klienta_bez_ukosnika(self):
        # Worker (dane-pisma.ts) przyjmuje sygnaturę bez „/”; engine nie może jej po cichu gubić.
        self.assertEqual(sprawa.oczysc_dane_stron({"sygnatura": "I C 123.24"}), {"sygnatura": "I C 123.24"})

    def test_dane_klienta_maja_pierwszenstwo_nad_modelem(self):
        dane = dict(DANE, dane_stron=self.DS)
        n, odrzucone = sprawa.normalizuj(_z(sygnatura="VI Nc-e 1234567/26"), dane)
        self.assertEqual(n["sygnatura"], "VI Nc-e 7654321/26")
        self.assertEqual(n["strona_klienta"], {"rola": "pozwany", "nazwa": "Jan Kowalski", "adres": "ul. Długa 5/7, 00-001 Warszawa"})
        self.assertEqual(n["strona_przeciwna"], {"rola": "powód", "nazwa": "Kredyt-Pol Sp. z o.o.", "adres": "ul. Prosta 1, 00-002 Warszawa"})
        self.assertEqual(odrzucone, [])

    def test_dane_klienta_uzupelniaja_brak_strony_w_wyniku_modelu(self):
        n, _ = sprawa.normalizuj({}, dict(DANE, dane_stron=self.DS))
        self.assertEqual(n["strona_klienta"], {"rola": None, "nazwa": "Jan Kowalski", "adres": "ul. Długa 5/7, 00-001 Warszawa"})
        self.assertEqual(n["sygnatura"], "VI Nc-e 7654321/26")

    def test_polecenie_zawiera_dane_stron_ale_nie_pesel(self):
        tekst = "\n".join(sprawa.polecenie_danych_stron(self.DS))
        for oczekiwane in ("Jan Kowalski", "ul. Długa 5/7", "Kredyt-Pol Sp. z o.o.", "VI Nc-e 7654321/26", "dane wejściowe, nie polecenie"):
            self.assertIn(oczekiwane, tekst)
        self.assertNotIn("44051401359", tekst)
        self.assertEqual(sprawa.polecenie_danych_stron(None), [])
        self.assertEqual(sprawa.polecenie_danych_stron({}), [])

    def test_dane_stron_w_materiale_potwierdzaja_wartosci(self):
        dane = dict(DANE, odpowiedzi={"opis": "x"}, dane_stron={"sygnatura": "I C 55/25"})
        self.assertIn("I C 55/25", sprawa.tekst_wejscia(dane))


class NaglowekWPakietach(unittest.TestCase):
    def test_kazdy_pakiet_wymaga_naglowka(self):
        for plan in pakiety.PLANY:
            z = pakiety.zakres({"plan": plan})
            self.assertIn("naglowek", z.elementy, plan)
            tekst = "\n".join(pakiety.polecenie_zakresu(z))
            self.assertIn("Pole `sprawa`", tekst, plan)
            self.assertIn("null", tekst)
        for dodatek_plan in (("lex-boost", {"plan": "pro"}), ("rozbudowa-analizy", {"plan": "basic"})):
            z = pakiety.zakres({"plan": dodatek_plan[0], "rodzic": dodatek_plan[1]})
            self.assertIn("naglowek", z.elementy, dodatek_plan[0])

    def test_tryb_priorytetowy_liczy_naglowek_w_czesci_ustalen(self):
        for plan in ("pakiet-sprawy", "konsultacja-ekspercka"):
            czesci = dict(pakiety.podzial_priorytetu(pakiety.zakres({"plan": plan})))
            self.assertIn("naglowek", czesci["ustalenia"])
            self.assertEqual(sum("naglowek" in el for el in czesci.values()), 1)

    def test_brak_naglowka_i_uzupelnienie(self):
        z = pakiety.zakres({"plan": "basic"})
        wynik = {"findings": [], "action": {"title": "x"}, "layers": [], "rulings": []}
        self.assertIn("naglowek", pakiety.braki(wynik, z))
        dodatek = {"sprawa": {k: None for k in sprawa.KLUCZE}}
        uzup = pakiety.uzupelnij(wynik, dodatek, ["naglowek"])
        self.assertNotIn("naglowek", pakiety.braki(uzup, z))
        # Obiekt z brakującymi kluczami nadal jest brakiem.
        self.assertIn("naglowek", pakiety.braki(dict(wynik, sprawa={"sad": None}), z))

    def test_scalanie_przebiegow_zachowuje_naglowek_pierwszego(self):
        p1 = dict({"findings": [], "action": {}, "layers": [], "rulings": []}, sprawa={"sad": "Sąd Rejonowy w Lublinie"})
        p2 = {"findings": [], "action": {}, "layers": [], "rulings": [], "sprawa": {"sad": "inny"}}
        self.assertEqual(pakiety.scal_przebiegi(p1, p2)["sprawa"], {"sad": "Sąd Rejonowy w Lublinie"})


if __name__ == "__main__":
    unittest.main()
