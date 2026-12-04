# -*- coding: utf-8 -*-
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy nagłówka sprawy w dokumentach PDF: dane klienta, wynik.sprawa, komparycja z tekstu i luki w nawiasach."""
import copy
import html
import http.client
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
from datetime import date
from unittest import mock

unittest.TestCase.longMessage = False
from http.server import ThreadingHTTPServer

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import generator  # noqa: E402
import naglowek  # noqa: E402
import rozbior  # noqa: E402
import skladanie  # noqa: E402

PESEL = "44051401359"
DANE = {
    "klient": {"imie_nazwisko": "Jan Kowalski", "adres": "ul. Długa 5/7, 00-001 Warszawa", "miejscowosc": "Warszawa", "pesel": PESEL},
    "strona_przeciwna": {"nazwa": "Kredyt-Pol Sp. z o.o.", "adres": "ul. Prosta 1, 00-002 Warszawa"},
    "sygnatura": "VI Nc-e 1234567/26",
}
SPRAWA = {
    "sad": "Sąd Rejonowy Lublin-Zachód w Lublinie", "wydzial": "VI Wydział Cywilny",
    "adres_sadu": "ul. Boczna Lubomelskiej 13, 20-070 Lublin", "sygnatura": None, "termin": "2026-10-19",
    "wartosc_sporu": "4 800,00 zł", "strona_klienta": {"rola": "pozwany", "nazwa": None, "adres": None},
    "strona_przeciwna": {"rola": "powód", "nazwa": None, "adres": None},
    "rodzaj_postepowania": "elektroniczne postępowanie upominawcze",
}
KOMPARYCJA = ("[miejscowość], dnia [data] r.\n\nSąd Rejonowy Lublin-Zachód w Lublinie\nVI Wydział Cywilny\n[adres sądu — z nagłówka nakazu zapłaty]\n\n"
              "Sygn. akt: [sygnatura z nakazu zapłaty, np. VI Nc-e .../26]\n\n"
              "Pozwany: [imię i nazwisko], [adres zamieszkania], PESEL: [numer PESEL]\n\n"
              "Powód: [pełna firma powoda], [adres siedziby powoda]\n\nWartość przedmiotu sporu: 4 800,00 zł\n\n"
              "SPRZECIW OD NAKAZU ZAPŁATY\nwydanego w elektronicznym postępowaniu upominawczym")
PISMO = {
    "rodzaj": "Sprzeciw od nakazu zapłaty", "komparycja": KOMPARYCJA,
    "petitum": "Działając w imieniu własnym, w sprawie o sygn. akt [sygnatura], wnoszę o uchylenie nakazu doręczonego w dniu [data doręczenia].\n\n"
               "Pozwany: [imię i nazwisko pozwanego], zam. [adres zamieszkania], PESEL [......].\n\nPowód: [oznaczenie powoda wskazane w nakazie zapłaty].",
    "uzasadnienie": "UZASADNIENIE\n\nI. Stan faktyczny\n\nPowód [pełna firma powoda] dochodzi roszczenia w sprawie [sygnatura z nakazu zapłaty].\n\n"
                    "Świadek: [imię i nazwisko świadka].",
    "wnioski_dowodowe": "Wnoszę o dopuszczenie dowodu z umowy w sprawie [sygnatura].",
    "zalaczniki": "Załączniki:\n1. Odpis sprzeciwu dla [pełna firma powoda].",
    "podpis_section": "Z poważaniem\n\n.......................\n[własnoręczny podpis pozwanego]\n[imię i nazwisko pozwanego]",
}


_DATA = mock.patch.object(naglowek, "dzisiaj", return_value=date(2026, 10, 7))


def setUpModule():
    _DATA.start()


def tearDownModule():
    _DATA.stop()


def wynik(**zmiany):
    w = {"pismo": copy.deepcopy(PISMO), "sprawa": copy.deepcopy(SPRAWA),
         "action": {"title": "Wnieść sprzeciw", "description": "Termin nieprzywracalny.", "deadline": "2026-10-19"},
         "findings": [], "rulings": [], "layers": [], "_meta": {"generatedAt": "2026-10-07T14:49:40Z"}}
    w.update(zmiany)
    return w


def tekst_html(h):
    h = re.sub(r"<style.*?</style>", "", h, flags=re.S)
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", h)).replace(" ", " ").split())


class Zbieranie(unittest.TestCase):
    def test_dane_klienta_maja_pierwszenstwo_przed_wynikiem_engine(self):
        s = copy.deepcopy(SPRAWA)
        s["sygnatura"] = "I C 1/25"
        s["strona_przeciwna"]["nazwa"] = "Inna Spółka"
        h = naglowek.zbierz({"sprawa": s}, DANE)
        self.assertEqual(h.sygnatura, "VI Nc-e 1234567/26")
        self.assertEqual((h.klient.nazwa, h.klient.pesel, h.klient.rola), ("Jan Kowalski", PESEL, "pozwany"))
        self.assertEqual(h.przeciwna.nazwa, "Kredyt-Pol Sp. z o.o.")
        self.assertEqual((h.sad, h.wydzial, h.wps, h.miejscowosc), ("Sąd Rejonowy Lublin-Zachód w Lublinie", "VI Wydział Cywilny", "4 800,00 zł", "Warszawa"))
        self.assertEqual(h.linie_sadu(), ["Sąd Rejonowy Lublin-Zachód w Lublinie", "VI Wydział Cywilny", "ul. Boczna Lubomelskiej 13, 20-070 Lublin"])

    def test_nieznany_adres_sadu_to_luka_a_brak_sadu_to_brak_linii(self):
        h = naglowek.zbierz({"sprawa": dict(SPRAWA, adres_sadu=None)})
        self.assertEqual(h.linie_sadu()[-1], "[adres sądu]")
        self.assertEqual(naglowek.zbierz({"sprawa": dict(SPRAWA, sad=None)}).linie_sadu(), [])

    def test_luki_i_obce_typy_w_danych_wejsciowych_sa_ignorowane(self):
        h = naglowek.zbierz({"sprawa": {"sad": "[oznaczenie sądu]", "sygnatura": 5, "termin": None}},
                            {"klient": {"imie_nazwisko": "[imię]", "pesel": "123", "adres": ["x"]}, "sygnatura": {"a": 1}})
        self.assertEqual((h.sad, h.sygnatura, h.klient.nazwa, h.klient.pesel, h.klient.adres), ("", "", "", "", ""))
        self.assertFalse(h.klient.znana())
        self.assertEqual(naglowek.zbierz(None, "tekst").sygnatura, "")

    def test_wynik_sprzed_naglowka_sprawy_czytany_z_tresci(self):
        stary = {"layers": [{"name": "Właściwy sąd", "items": [
            "Sprzeciw wnosi się do sądu, który wydał nakaz: Sąd Rejonowy Lublin-Zachód w Lublinie, VI Wydział Cywilny (e-sąd), "
            "ul. Boczna Lubomelskiej 13, 20-070 Lublin — sąd prowadzący e-postępowanie.", "sąd rejonowy miejsca zamieszkania pozwanego"]},
            {"name": "Formalności", "items": ["Sygnatura: sygn. akt VI Nc-e 1234567/26, nakaz z 5 października."]}],
            "mapa_sprawy": {"sekcje": [{"numer": 1, "tytul": "Nagłówek sprawy", "pozycje": ["Rola procesowa klienta: pozwany, konsument.",
                                                                                              "Wartość przedmiotu sporu: 4 800 zł."]}]}}
        h = naglowek.zbierz(stary)
        self.assertEqual((h.sad, h.wydzial, h.adres_sadu), ("Sąd Rejonowy Lublin-Zachód w Lublinie", "VI Wydział Cywilny", "ul. Boczna Lubomelskiej 13, 20-070 Lublin"))
        self.assertEqual((h.sygnatura, h.wps, h.klient.rola), ("VI Nc-e 1234567/26", "4 800 zł", "pozwany"))
        # Wynik z polem `sprawa` nie jest zgadywany z treści: nieznane zostaje nieznane.
        self.assertEqual(naglowek.zbierz(dict(stary, sprawa={k: None for k in SPRAWA})).sad, "")
        # Ogólnik „sąd rejonowy” bez nazwy miejscowości nie jest oznaczeniem sądu.
        self.assertEqual(naglowek.zbierz({"layers": [{"name": "Formalności", "items": ["Sąd Rejonowy, Wydział Pracy — według siedziby."]}]}).sad, "")


class MiejsceIData(unittest.TestCase):
    def miejsce(self, dane=None, kompar=KOMPARYCJA, sprawa=SPRAWA, dzien=None):
        h = naglowek.zbierz({"sprawa": sprawa}, dane)
        return naglowek.zastosuj_do_komparycji(rozbior.komparycja(kompar, {"rodzaj": "Sprzeciw"}), h, dzien)["miejsce_data"]

    def test_data_zawsze_miejscowosc_z_danych_klienta(self):
        self.assertEqual(self.miejsce(DANE), "Warszawa, dnia 7 października 2026 r.")
        self.assertEqual(self.miejsce(DANE, dzien=date(2026, 12, 24)), "Warszawa, dnia 24 grudnia 2026 r.")

    def test_bez_miejscowosci_zostaje_luka_a_data_jest(self):
        self.assertEqual(self.miejsce(None), "[miejscowość], dnia 7 października 2026 r.")
        self.assertEqual(self.miejsce({"klient": {"imie_nazwisko": "Jan Kowalski"}}), "[miejscowość], dnia 7 października 2026 r.")

    def test_miejscowosc_z_pol_formularza_albo_z_adresu(self):
        pola = {"klient": {"adres": "ul. Długa 5/7", "kod_pocztowy": "00-001", "miejscowosc": "Kraków"}}
        self.assertEqual(self.miejsce(pola), "Kraków, dnia 7 października 2026 r.")
        # Klient wpisał cały adres w jedno pole: miejscowość wynika z kodu pocztowego.
        self.assertEqual(self.miejsce({"klient": {"adres": "ul. Długa 5/7, 31-001 Kraków"}}), "Kraków, dnia 7 października 2026 r.")
        # Adres klienta z nagłówka sprawy (engine) też wystarcza.
        s = dict(SPRAWA, strona_klienta={"rola": "pozwany", "nazwa": "Jan Kowalski", "adres": "ul. Długa 5/7, 20-001 Lublin"})
        self.assertEqual(self.miejsce(None, sprawa=s), "Lublin, dnia 7 października 2026 r.")

    def test_data_i_miejscowosc_zastepuja_to_co_wpisal_model(self):
        for tekst in ("Lublin, dnia 5 października 2026 r.", "[miejscowość], [data]", "Warszawa, dnia [data sporządzenia]"):
            kompar = KOMPARYCJA.replace("[miejscowość], dnia [data] r.", tekst)
            self.assertEqual(self.miejsce(None, kompar=kompar), "[miejscowość], dnia 7 października 2026 r.", tekst)

    def test_adres_klienta_w_komparycji_skladany_z_pol_formularza(self):
        dane = {"klient": {"imie_nazwisko": "Jan Kowalski", "adres": "ul. Długa 5/7", "kod_pocztowy": "00-001", "miejscowosc": "Warszawa"}}
        h = naglowek.zbierz({"sprawa": SPRAWA}, dane)
        self.assertEqual(h.klient.adres, "ul. Długa 5/7, 00-001 Warszawa")
        k = naglowek.zastosuj_do_komparycji(rozbior.komparycja(KOMPARYCJA, {}), h)
        self.assertIn("ul. Długa 5/7, 00-001 Warszawa", k["strony"][0][1])
        # Kod i miejscowość nie dublują się, gdy klient wpisał je już w polu adresu.
        dane["klient"]["adres"] = "ul. Długa 5/7, 00-001 Warszawa"
        self.assertEqual(naglowek.zbierz({}, dane).klient.adres, "ul. Długa 5/7, 00-001 Warszawa")

    def test_data_dnia_dzisiejszego_domyslnie(self):
        with mock.patch.object(naglowek, "dzisiaj", return_value=date(2027, 1, 2)):
            self.assertEqual(self.miejsce(DANE), "Warszawa, dnia 2 stycznia 2027 r.")


class Termin(unittest.TestCase):
    def test_zrodla_w_kolejnosci(self):
        h = naglowek.Naglowek(termin="2026-10-19")
        self.assertEqual(naglowek.termin({"action": {"deadline": "2026-11-01"}}, h), "19 października 2026 r.")
        self.assertEqual(naglowek.termin({"action": {"deadline": "2026-11-01 (dwa tygodnie od doręczenia)"}}, naglowek.Naglowek()), "1 listopada 2026 r.")
        self.assertEqual(naglowek.termin({"action": {"deadline": "19.10.2026 — termin zawity"}}, naglowek.Naglowek()), "19 października 2026 r.")
        self.assertEqual(naglowek.termin({"action": {"deadline": "19 października 2026 r. (21 dni od doręczenia)"}}, naglowek.Naglowek()), "19 października 2026 r.")
        self.assertEqual(naglowek.termin({"action": {"deadline": "Dwa tygodnie od dnia doręczenia nakazu (art. 480[2] KPC)"}}, naglowek.Naglowek()),
                         "Dwa tygodnie od dnia doręczenia nakazu")
        self.assertEqual(naglowek.termin({"action": {"deadline": None}, "karta_kontrolna": [{"czynnosc": "x", "termin": "brak"}, {"termin": "2026-10-12 (zalecane)"}]},
                                         naglowek.Naglowek()), "12 października 2026 r.")

    def test_opis_czynnosci_nie_jest_terminem(self):
        w = {"action": {"deadline": "Wezwanie do zapłaty — niezwłocznie, nie później niż w terminie 30 dni"}}
        self.assertEqual(naglowek.termin(w, naglowek.Naglowek()), "")
        self.assertEqual(naglowek.termin({}, naglowek.Naglowek()), "")
        self.assertEqual(naglowek.termin({"action": {"deadline": "brak danych — do ustalenia"}}, naglowek.Naglowek()), "")


class Komparycja(unittest.TestCase):
    def k(self, dane=DANE, sprawa=SPRAWA, kompar=KOMPARYCJA):
        h = naglowek.zbierz({"sprawa": sprawa}, dane)
        return naglowek.zastosuj_do_komparycji(rozbior.komparycja(kompar, {"rodzaj": "Sprzeciw"}), h)

    def test_komparycja_z_danymi_klienta(self):
        k = self.k()
        self.assertEqual(k["sad"], ["Sąd Rejonowy Lublin-Zachód w Lublinie", "VI Wydział Cywilny", "ul. Boczna Lubomelskiej 13, 20-070 Lublin"])
        self.assertEqual(k["sygnatura"], "VI Nc-e 1234567/26")
        self.assertEqual(k["miejsce_data"], "Warszawa, dnia 7 października 2026 r.")
        self.assertEqual(k["strony"], [
            ("Pozwany", f"Jan Kowalski\nul. Długa 5/7, 00-001 Warszawa\nPESEL: {PESEL}"),
            ("Powód", "Kredyt-Pol Sp. z o.o.\nul. Prosta 1, 00-002 Warszawa")])
        self.assertEqual(k["wps"], "4 800,00 zł")

    def test_bez_danych_klienta_luki_zostaja_w_nawiasach(self):
        k = self.k(dane=None, sprawa=dict(SPRAWA, adres_sadu=None))
        self.assertEqual(k["sygnatura"], "[sygnatura akt]")
        self.assertEqual(k["sad"][-1], "[adres sądu]")
        self.assertEqual(k["miejsce_data"], "[miejscowość], dnia 7 października 2026 r.")
        self.assertIn("[imię i nazwisko]", k["strony"][0][1])
        self.assertIn("[numer PESEL]", k["strony"][0][1])
        self.assertIn("[pełna firma powoda]", k["strony"][1][1])

    def test_dane_czesciowe_pesel_pomijany_gdy_nie_podano_i_nie_byl_w_tekscie(self):
        dane = {"klient": {"imie_nazwisko": "Jan Kowalski"}}
        k = self.k(dane=dane)
        self.assertEqual(k["strony"][0][1], "Jan Kowalski\n[adres zamieszkania]\nPESEL: [numer PESEL]")
        k2 = self.k(dane=dane, kompar=KOMPARYCJA.replace(", PESEL: [numer PESEL]", ""))
        self.assertEqual(k2["strony"][0][1], "Jan Kowalski\n[adres zamieszkania]")

    def test_role_dopasowane_po_nazwie_a_nie_po_kolejnosci(self):
        kompar = KOMPARYCJA.replace("Pozwany: [imię i nazwisko], [adres zamieszkania], PESEL: [numer PESEL]\n\nPowód: [pełna firma powoda], [adres siedziby powoda]",
                                    "Powód: [pełna firma powoda]\n\nPozwany: [imię i nazwisko], [adres zamieszkania]")
        k = self.k(kompar=kompar)
        self.assertEqual([r for r, _ in k["strony"]], ["Powód", "Pozwany"])
        self.assertTrue(k["strony"][0][1].startswith("Kredyt-Pol"))
        self.assertTrue(k["strony"][1][1].startswith("Jan Kowalski"))

    def test_brak_wierszy_stron_w_tekscie_tworzy_je_z_danych(self):
        k = self.k(kompar="Sąd Rejonowy w Lublinie\n\nSPRZECIW")
        self.assertEqual([r for r, _ in k["strony"]], ["Pozwany", "Powód"])
        # Bez roli w wyniku engine i bez wierszy w tekście: role neutralne, nic nie jest zgadywane.
        k2 = self.k(sprawa=dict(SPRAWA, strona_klienta=None, strona_przeciwna=None), kompar="Sąd Rejonowy w Lublinie\n\nSPRZECIW")
        self.assertEqual([r for r, _ in k2["strony"]], ["Strona", "Strona przeciwna"])

    def test_bez_roli_klienta_nic_nie_jest_nadpisywane_po_kolejnosci(self):
        # INT-07-05: klient pozwany, komparycja zaczyna się od powoda, wynik engine bez roli klienta.
        kompar = KOMPARYCJA.replace("Pozwany: [imię i nazwisko], [adres zamieszkania], PESEL: [numer PESEL]\n\nPowód: [pełna firma powoda], [adres siedziby powoda]",
                                    "Powód: [pełna firma powoda]\n\nPozwany: [imię i nazwisko], [adres zamieszkania]")
        sprawa = dict(SPRAWA, strona_klienta=None, strona_przeciwna=None)
        k = self.k(sprawa=sprawa, kompar=kompar)
        self.assertEqual([r for r, _ in k["strony"]], ["Powód", "Pozwany"])
        self.assertFalse(any("Jan Kowalski" in dane for _, dane in k["strony"]))
        self.assertIn("[pełna firma powoda]", k["strony"][0][1])

    def test_bez_danych_stron_wiersze_z_tekstu_nietkniete(self):
        h = naglowek.zbierz({"sprawa": SPRAWA}, None)
        k0 = rozbior.komparycja(KOMPARYCJA, {})
        self.assertEqual(naglowek.zloz_strony(k0["strony"], h), k0["strony"])


class LukiWTresci(unittest.TestCase):
    H = naglowek.zbierz({"sprawa": SPRAWA}, DANE)

    def w(self, t, h=None, rola="pozwany"):
        return naglowek.wypelnij_luki(t, h or self.H, rola)

    def test_podstawienia(self):
        self.assertEqual(self.w("w sprawie [sygnatura] oraz [sygnatura z nakazu zapłaty, np. VI Nc-e .../26]"),
                         "w sprawie VI Nc-e 1234567/26 oraz VI Nc-e 1234567/26")
        self.assertEqual(self.w("[imię i nazwisko pozwanego], [imię i nazwisko], [adres zamieszkania], PESEL [......], [numer PESEL]"),
                         f"Jan Kowalski, Jan Kowalski, ul. Długa 5/7, 00-001 Warszawa, PESEL: {PESEL}, {PESEL}")
        self.assertEqual(self.w("[pełna nazwa i adres wierzyciela wskazanego w nakazie zapłaty]"), "Kredyt-Pol Sp. z o.o., ul. Prosta 1, 00-002 Warszawa")
        self.assertEqual(self.w("[oznaczenie powoda wskazane w nakazie] / [pełna firma powoda] / [adres siedziby powoda]"),
                         "Kredyt-Pol Sp. z o.o. / Kredyt-Pol Sp. z o.o. / ul. Prosta 1, 00-002 Warszawa")

    def test_nieznane_i_cudze_uzupelnienia_zostaja(self):
        t = "[data doręczenia], [miejscowość], [własnoręczny podpis pozwanego], [imię i nazwisko świadka], [adres sądu]"
        self.assertEqual(self.w(t), t)
        # Strona przeciwna: uzupełnienie o powodzie znamy tylko wtedy, gdy powód to strona przeciwna klienta.
        self.assertEqual(self.w("[imię i nazwisko powoda]"), "Kredyt-Pol Sp. z o.o.")
        h_powod = naglowek.zbierz({"sprawa": dict(SPRAWA, strona_klienta={"rola": "powód", "nazwa": None, "adres": None},
                                                  strona_przeciwna={"rola": "pozwany", "nazwa": None, "adres": None})}, DANE)
        self.assertEqual(self.w("[pełna firma powoda]", h=h_powod, rola="powód"), "[pełna firma powoda]")
        self.assertEqual(self.w("Powód: [pełna firma powoda]."), "Powód: Kredyt-Pol Sp. z o.o.")

    def test_rola_klienta_decyduje_o_imieniu_w_nawiasie(self):
        self.assertEqual(self.w("[imię i nazwisko powoda]", rola="powód"), "Jan Kowalski")
        self.assertEqual(self.w("[imię i nazwisko pozwanego]", rola="powód"), "[imię i nazwisko pozwanego]")

    def test_bez_danych_tekst_bez_zmian(self):
        t = "[sygnatura], [imię i nazwisko], [adres zamieszkania], [numer PESEL]"
        self.assertEqual(self.w(t, h=naglowek.zbierz({"sprawa": SPRAWA}, None)), t.replace("[sygnatura]", "[sygnatura]"))
        self.assertEqual(self.w("bez nawiasów"), "bez nawiasów")
        self.assertEqual(self.w(""), "")


class Dokumenty(unittest.TestCase):
    def test_pismo_html_z_danymi_klienta(self):
        h = skladanie.pismo_html(PISMO, {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}, wynik(), DANE)
        t = tekst_html(h)
        for oczekiwane in ("Jan Kowalski", "ul. Długa 5/7, 00-001 Warszawa", f"PESEL: {PESEL}", "Kredyt-Pol Sp. z o.o.", "ul. Prosta 1, 00-002 Warszawa",
                           "VI Nc-e 1234567/26", "Sąd Rejonowy Lublin-Zachód w Lublinie", "VI Wydział Cywilny", "ul. Boczna Lubomelskiej 13, 20-070 Lublin",
                           "Warszawa, dnia 7 października 2026 r.", "4 800,00 zł", "w sprawie o sygn. akt VI Nc-e 1234567/26", "doręczonego w dniu [data doręczenia]"):
            self.assertIn(oczekiwane, t, oczekiwane)
        for zakazane in ("[imię i nazwisko]", "[imię i nazwisko pozwanego]", "[adres zamieszkania]", "[numer PESEL]", "[sygnatura",
                         "[pełna firma powoda]", "[adres sądu]", "[oznaczenie powoda"):
            self.assertNotIn(zakazane, t, zakazane)
        self.assertIn("[imię i nazwisko świadka]", t)
        self.assertIn("[własnoręczny podpis pozwanego]", t)
        # Układ nietknięty: te same klasy i elementy co w zatwierdzonym wzorze.
        for klasa in ('class="strony"', 'class="glowa"', 'class="syg"', 'class="belka"', 'class="podpis"', 'class="zalaczniki"', 'class="stopka"'):
            self.assertIn(klasa, h, klasa)

    def test_pismo_html_ma_date_wygenerowania_i_miejscowosc(self):
        t = tekst_html(skladanie.pismo_html(PISMO, {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}, wynik(), DANE))
        self.assertIn("Miejscowość i data Warszawa, dnia 7 października 2026 r.", t)
        t = tekst_html(skladanie.pismo_html(PISMO, {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}, wynik(sprawa=None)))
        self.assertIn("Miejscowość i data [miejscowość], dnia 7 października 2026 r.", t)
        self.assertNotIn("[data]", t)

    def test_pismo_bez_danych_zostawia_luki_w_nawiasach(self):
        t = tekst_html(skladanie.pismo_html(PISMO, {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}, wynik(sprawa=None)))
        for oczekiwane in ("[imię i nazwisko]", "[adres zamieszkania]", "[numer PESEL]", "[sygnatura akt]", "[adres sądu — z nagłówka nakazu zapłaty]"):
            self.assertIn(oczekiwane, t, oczekiwane)

    def test_pesel_nie_trafia_do_raportu(self):
        t = tekst_html(skladanie.raport_html(wynik(), {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}, DANE))
        self.assertNotIn(PESEL, t)

    def test_raport_html_z_naglowka_sprawy(self):
        t = tekst_html(skladanie.raport_html(wynik(), {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}, DANE))
        for oczekiwane in ("Sąd Rejonowy Lublin-Zachód w Lublinie, VI Wydział Cywilny", "VI Nc-e 1234567/26", "19 października 2026 r.",
                           "Wartość sporu 4 800,00 zł"):
            self.assertIn(oczekiwane, t, oczekiwane)
        for zakazane in ("[oznaczenie sądu]", "[sygnatura akt]", "[termin]"):
            self.assertNotIn(zakazane, t, zakazane)

    def test_raport_bez_pisma_i_bez_danych_zna_sad_z_naglowka(self):
        w = wynik(pismo=None)
        t = tekst_html(skladanie.raport_html(w, {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}))
        self.assertIn("Sąd Rejonowy Lublin-Zachód w Lublinie, VI Wydział Cywilny", t)
        self.assertIn("Analiza prawna sprawy — elektroniczne postępowanie upominawcze", t)
        self.assertIn("[sygnatura akt]", t)
        self.assertNotIn("[oznaczenie sądu]", t)
        self.assertNotIn("[termin]", t)

    def test_raport_nie_zna_terminu_to_luka(self):
        t = tekst_html(skladanie.raport_html({"findings": [], "sprawa": {k: None for k in SPRAWA}, "_meta": {}}, {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}))
        for luka in ("[oznaczenie sądu]", "[sygnatura akt]", "[termin]"):
            self.assertIn(luka, t, luka)

    def test_dane_pisma_nie_sa_wymagane(self):
        for rodzaj in ("pismo", "raport"):
            plik, nazwa = generator.zloz(rodzaj, {"sprawa": {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}, "wynik": wynik()})
            self.assertTrue(plik.startswith(b"%PDF"), rodzaj)


class SerwerZDanymiPisma(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        os.environ["GENERATOR_PDF_SEKRET"] = "s" * 40
        cls.serwer = ThreadingHTTPServer(("127.0.0.1", 0), generator.Obsluga)
        cls.port = cls.serwer.server_address[1]
        threading.Thread(target=cls.serwer.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.serwer.shutdown()
        cls.serwer.server_close()

    def pdf(self, sciezka, tresc):
        p = http.client.HTTPConnection("127.0.0.1", self.port, timeout=60)
        p.request("POST", sciezka, body=json.dumps(tresc).encode(), headers={"Content-Type": "application/json", "X-Generator-Sekret": "s" * 40})
        r = p.getresponse()
        return r.status, r.read()

    @unittest.skipUnless(shutil.which("pdftotext"), "brak pdftotext")
    def test_pdf_pisma_zawiera_dane_klienta_w_warstwie_tekstu(self):
        kod, plik = self.pdf("/pismo", {"pismo": PISMO, "wynik": wynik(), "dane_pisma": DANE, "sprawa": {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}})
        self.assertEqual(kod, 200)
        with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
            f.write(plik)
            f.flush()
            tekst = subprocess.run(["pdftotext", "-layout", f.name, "-"], capture_output=True, text=True).stdout
        spaced = " ".join(tekst.split()).lower()
        for oczekiwane in ("Jan Kowalski", PESEL, "Kredyt-Pol Sp. z o.o.", "VI Nc-e 1234567/26", "Sąd Rejonowy Lublin-Zachód w Lublinie"):
            self.assertIn(oczekiwane.lower(), spaced, oczekiwane)

    def test_raport_i_pismo_przyjmuja_dane_pisma(self):
        for sciezka in ("/pismo", "/raport"):
            kod, plik = self.pdf(sciezka, {"pismo": PISMO, "wynik": wynik(), "dane_pisma": DANE, "sprawa": {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}})
            self.assertEqual((kod, plik[:4]), (200, b"%PDF"), sciezka)

    def test_zle_dane_pisma_nie_psuja_skladu(self):
        for zle in ("tekst", 5, ["x"], {"klient": "Jan", "strona_przeciwna": 5, "sygnatura": {"a": 1}}):
            kod, plik = self.pdf("/pismo", {"pismo": PISMO, "wynik": wynik(), "dane_pisma": zle, "sprawa": {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}})
            self.assertEqual((kod, plik[:4]), (200, b"%PDF"), str(zle))


if __name__ == "__main__":
    unittest.main()


class AdresSaduZKomparycji(unittest.TestCase):
    """Adres sądu z tekstu pisma zostaje, gdy pasuje do sądu; obcy albo luka — nie."""

    def test_adres_zgodny_z_sadem_zostaje(self):
        h = naglowek.Naglowek(sad="Sąd Rejonowy Lublin-Zachód w Lublinie", wydzial="VI Wydział Cywilny")
        k = naglowek.zastosuj_do_komparycji(
            {"sad": ["Sąd Rejonowy Lublin-Zachód w Lublinie", "ul. Boczna Lubomelskiej 13, 20-070 Lublin"], "strony": []}, h)
        self.assertEqual(k["sad"][-1], "ul. Boczna Lubomelskiej 13, 20-070 Lublin")

    def test_adres_innego_miasta_i_luka_nie_przechodza(self):
        h = naglowek.Naglowek(sad="Sąd Rejonowy w Lublinie")
        for linia in ("ul. Długa 5, 00-001 Warszawa", "[adres sądu]"):
            k = naglowek.zastosuj_do_komparycji({"sad": ["Sąd Rejonowy w Lublinie", linia], "strony": []}, h)
            self.assertEqual(k["sad"][-1], "[adres sądu]")

    def test_adres_z_naglowka_ma_pierwszenstwo(self):
        h = naglowek.Naglowek(sad="Sąd Rejonowy w Lublinie", adres_sadu="ul. Krakowskie Przedmieście 43, 20-076 Lublin")
        k = naglowek.zastosuj_do_komparycji({"sad": ["Sąd Rejonowy w Lublinie", "ul. Inna 1, 20-001 Lublin"], "strony": []}, h)
        self.assertEqual(k["sad"][-1], "ul. Krakowskie Przedmieście 43, 20-076 Lublin")
