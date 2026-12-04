# -*- coding: utf-8 -*-
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy generatora PDF: rozbiór wyniku, typografia, skład HTML i serwer HTTP (127.0.0.1, bez sieci)."""
import http.client
import json
import os
import pathlib
import sys
import threading
import unittest

unittest.TestCase.longMessage = False
from http.server import ThreadingHTTPServer

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import generator  # noqa: E402
import rozbior  # noqa: E402
import skladanie  # noqa: E402
from tresc import T, bloki, data_slownie, numer_sprawy  # noqa: E402

KOMPARYCJA = ("[miejscowość], dnia [data] r.\n\nSąd Rejonowy Lublin-Zachód w Lublinie\nVI Wydział Cywilny\n"
              "[adres sądu — z nagłówka nakazu zapłaty]\n\nSygn. akt: [sygnatura]\n\n"
              "Pozwany: [imię i nazwisko], [adres zamieszkania], PESEL: [numer PESEL]\n\n"
              "Powód: [oznaczenie powoda]\n\nWartość przedmiotu sporu: 4 800,00 zł\n\n"
              "SPRZECIW OD NAKAZU ZAPŁATY\nwydanego w elektronicznym postępowaniu upominawczym")
PISMO = {
    "rodzaj": "Sprzeciw od nakazu zapłaty",
    "sad": "Sąd Rejonowy Lublin-Zachód w Lublinie, VI Wydział Cywilny (e-sąd) — sąd, który wydał nakaz.",
    "komparycja": KOMPARYCJA,
    "petitum": "Działając w imieniu własnym, wnoszę o:\n\n1. oddalenie powództwa na podstawie art. 505[29a] KPC;\n\n"
               "2. zasądzenie kosztów procesu.",
    "uzasadnienie": "UZASADNIENIE\n\nI. Stan faktyczny\n\nRoszczenie jest przedawnione (art. 117 § 2[1] KC).\n\n"
                    "II. Wnioski końcowe\n\nWnoszę jak na wstępie.",
    "wnioski_dowodowe": "Wnoszę o:\n\n1. zobowiązanie powoda do przedłożenia umowy.",
    "zalaczniki": "Załączniki:\n1. Odpis sprzeciwu.\n2. Potwierdzenie nadania — do zachowania przez pozwanego.",
    "podpis_section": "Z poważaniem\n\n\n.......................\n[własnoręczny podpis pozwanego]\n[imię i nazwisko]\n\n"
                      "UWAGA ORGANIZACYJNA DLA SKŁADAJĄCEGO:\n— Pismo należy złożyć do 19 października 2026 r.",
    "uwaga_o_pelnomocniku": "Na etapie sprzeciwu sprawa nie wymaga pełnomocnika.",
}
WYNIK = {
    "pismo": PISMO,
    "action": {"title": "Wnieść sprzeciw w całości", "description": "Sprzeciw nie podlega opłacie.", "deadline": "2026-10-19"},
    "findings": [{"number": "I", "legalBasis": "art. 480[2] § 2 pkt 1 KPC", "description": "Termin upływa 19 października.",
                  "ruling": None}],
    "rulings": [{"signature": "II CSKP 1250/24", "court": "Sąd Najwyższy", "date": "2025-04-23",
                 "relevance": "Wykładnia ścieśniająca. Kontrola wierności cytatu narzędziem lex_wiernosc_cytatu: PARAFRAZA."}],
    "layers": [{"name": "Diagnostyka", "items": ["W1 Formalności: sprzeciw dopuszczalny."]}],
    "karta_kontrolna": [{"czynnosc": "Wnieść sprzeciw", "podstawa": "art. 505 § 1 KPC", "status": "krytyczna", "termin": "2026-10-19"}],
    "mapa_sprawy": {"sekcje": [{"numer": 1, "tytul": "Nagłówek sprawy", "pozycje": ["Rola: pozwany"]}, {"tytul": "Pusta", "pozycje": []}]},
    "_meta": {"generatedAt": "2026-10-07T14:49:40Z"},
}
SPRAWA = {"id": "aced3172-bab1-4761-8a73-c6e8c6c44026"}


class Typografia(unittest.TestCase):
    def test_indeksy_gorne_z_zapisu_lex(self):
        self.assertIn("505<span class=\"ind\">²⁹ᵃ</span>", T("art. 505[29a] KPC"))
        self.assertIn("2<span class=\"ind\">¹</span>", T("art. 117 § 2[1] KC"))

    def test_twarde_spacje_i_ucieczka_html(self):
        wynik = T("art. 5 <b> w 2026 r.")
        self.assertIn("art.\u00a05", wynik)
        self.assertIn("&lt;b&gt;", wynik)
        self.assertIn("2026\u00a0r.", wynik)

    def test_numer_sprawy_stabilny(self):
        a = numer_sprawy("abc", "2026-10-07T10:00:00Z")
        self.assertEqual(a, numer_sprawy("abc", "2026-10-07T23:00:00Z"))
        self.assertRegex(a, r"^EK-2026/10/\d{4}$")
        self.assertNotEqual(a, numer_sprawy("abd", "2026-10-07T10:00:00Z"))

    def test_data_slownie(self):
        self.assertEqual(data_slownie("2026-10-19"), "19 października 2026 r.")
        self.assertEqual(data_slownie("bzdura"), "")

    def test_bloki_rozdzielaja_punkty(self):
        b = bloki("Wstęp:\n1. pierwszy;\n2) drugi")
        self.assertEqual([x[0] for x in b], ["p", "li", "li"])


class Rozbior(unittest.TestCase):
    def test_komparycja_z_pola(self):
        k = rozbior.komparycja(KOMPARYCJA, PISMO)
        self.assertEqual(k["miejsce_data"], "[miejscowość], dnia [data] r.")
        self.assertEqual(k["sad"][0], "Sąd Rejonowy Lublin-Zachód w Lublinie")
        self.assertEqual(k["sygnatura"], "[sygnatura]")
        self.assertEqual([r for r, _ in k["strony"]], ["Pozwany", "Powód"])
        self.assertIn("\nPESEL: [numer PESEL]", k["strony"][0][1])
        self.assertEqual(k["wps"], "4 800,00 zł")
        self.assertEqual(k["tytul"], "SPRZECIW OD NAKAZU ZAPŁATY")

    def test_komparycja_wycieta_z_petitum(self):
        pismo = {"rodzaj": "Sprzeciw", "petitum": "[miejscowość], [data]\n\nSąd Rejonowy w Lublinie\n\nSygn. akt: [sygn]\n\n"
                 "Pozwany: [imię]\n\nSPRZECIW POZWANEGO\nod nakazu zapłaty\n\nDziałając w imieniu własnym wnoszę o:\n1. uchylenie."}
        kompar, petitum = rozbior.podziel_petitum(pismo)
        self.assertTrue(petitum.startswith("Działając"))
        k = rozbior.komparycja(kompar, pismo)
        self.assertEqual(k["tytul"], "SPRZECIW POZWANEGO")
        self.assertEqual(k["podtytul"], ["od nakazu zapłaty"])

    def test_braki_jako_luki_w_nawiasach(self):
        k = rozbior.komparycja("", {"rodzaj": "Pozew"})
        self.assertEqual(k["miejsce_data"], "[miejscowość], dnia [data] r.")
        self.assertEqual(k["sygnatura"], "[sygnatura akt]")
        self.assertEqual(k["sad"], ["[oznaczenie sądu]", "[adres sądu]"])

    def test_sad_z_opisowego_pola(self):
        self.assertEqual(rozbior.sad_z_pola(PISMO["sad"]), ["Sąd Rejonowy Lublin-Zachód w Lublinie", "VI Wydział Cywilny"])

    def test_podpis_bez_uwag_organizacyjnych(self):
        formula, pod, zal = rozbior.podpis(PISMO["podpis_section"])
        self.assertEqual(formula, "Z poważaniem")
        self.assertEqual(pod, ["[własnoręczny podpis pozwanego]", "[imię i nazwisko]"])
        self.assertEqual(zal, [])

    def test_zalaczniki_bez_pozycji_zostajacych_u_skladajacego(self):
        self.assertEqual(rozbior.zalaczniki(PISMO["zalaczniki"]), ["Odpis sprzeciwu."])

    def test_uzasadnienie_sekcje(self):
        s = rozbior.uzasadnienie(PISMO["uzasadnienie"])
        self.assertEqual([(x["nr"], x["naglowek"]) for x in s], [("I.", "Stan faktyczny"), ("II.", "Wnioski końcowe")])


class Sklad(unittest.TestCase):
    def test_pismo_html(self):
        h = skladanie.pismo_html(PISMO, SPRAWA, WYNIK)
        for oczekiwane in ("Miejscowość i data", "[miejscowość], dnia ", "Propozycja pisma",
                           "Wygenerowano w e-kancelaria.app", "https://e-kancelaria.app", "²⁹ᵃ", "Uzasadnienie",
                           "Wnioski dowodowe", "Odpis sprzeciwu", numer_sprawy(SPRAWA["id"], "2026-10-07")):
            self.assertIn(oczekiwane, h, oczekiwane)
        for zakazane in ("UWAGA ORGANIZACYJNA", "pełnomocnika", "do zachowania", "nie jest kancelari"):
            self.assertNotIn(zakazane, h)
        naglowek = h[h.index('<div class="naglowek">'):h.index('<div class="firma">')]
        self.assertNotIn("SPRZECIW", naglowek.upper().replace("SYGN", ""), "tytuł w nagłówku stron 2+")
        self.assertIn("sygn.\u00a0akt", naglowek)

    def test_raport_html_pelny(self):
        h = skladanie.raport_html(WYNIK, SPRAWA)
        for oczekiwane in ("Rekomendacja", "Ustalenia", "Karta kontrolna", "Orzecznictwo", "Mapa sprawy",
                           "Diagnostyka", T("19 października 2026 r."), T("II CSKP 1250/24")):
            self.assertIn(oczekiwane, h, oczekiwane)
        self.assertNotIn("Kontrola wierności", h)
        self.assertNotIn("Pusta", h)

    def test_raport_z_samego_tekstu(self):
        h = skladanie.raport_html({"raw": "Analiza w postaci tekstu."}, SPRAWA)
        self.assertIn(T("Analiza w postaci tekstu."), h, "brak tekstu analizy")

    def test_raport_domyslny_bez_zmian_po_dodaniu_tytulu_opcjonalnego(self):
        h = skladanie.raport_html(WYNIK, SPRAWA)
        self.assertIn("<h1>Raport analizy prawnej</h1>", h)
        self.assertIn("Raport analizy prawnej · sprawa", h)
        self.assertIn("Sygnatura", h)
        self.assertEqual(h, skladanie.raport_html(WYNIK, SPRAWA, None, None))

    def test_raport_lexarena_wlasny_tytul_i_metryka(self):
        wynik = {
            "action": {"title": "Scoring szans: 62/100", "description": "Odpowiedzi spójne co do faktów."},
            "findings": [{"number": "1", "description": "Brak dowodu doręczenia.", "legalBasis": "art. 6 KC"}],
            "layers": [{"name": "Skrypt odpowiedzi", "items": ["1. Pytanie: Kiedy? Sugerowana odpowiedź: W 2019 r."]}],
            "metryka_wlasna": [["Data sesji", "8 października 2026 r."], ["Rodzaj sprawy", "Windykacja"]],
            "podtytul": "Symulacja rozprawy sądowej",
            "_meta": {"generatedAt": "2026-10-08T10:00:00Z"},
        }
        h = skladanie.raport_html(wynik, SPRAWA, tytul="Raport LexArena", opis_serwisu="Raport z symulacji rozprawy")
        tresc = h[h.index("<body>"):]
        for oczekiwane in ("<h1>Raport LexArena</h1>", "Raport z symulacji rozprawy · sprawa", "Data sesji", "Rodzaj sprawy",
                           T("8 października 2026 r."), "Scoring szans: 62/100", "Skrypt odpowiedzi", "Symulacja rozprawy sądowej"):
            self.assertIn(oczekiwane, tresc, oczekiwane)
        for zakazane in ("[oznaczenie sądu]", "[sygnatura akt]", "[termin]", "Raport analizy prawnej"):
            self.assertNotIn(zakazane, tresc, zakazane)

    def test_zloz_przekazuje_tytul_do_raportu(self):
        wynik = {"action": {"title": "Wynik", "description": "Opis."}, "_meta": {"generatedAt": "2026-10-08T10:00:00Z"}}
        plik, nazwa = generator.zloz("raport", {"wynik": wynik, "sprawa": SPRAWA, "tytul": "Raport LexArena", "opis_serwisu": "Symulacja"})
        self.assertTrue(plik.startswith(b"%PDF"))
        self.assertTrue(nazwa.startswith("raport-EK-2026-10"))

    def test_zloz_odrzuca_brak_danych(self):
        with self.assertRaises(generator.BladWejscia):
            generator.zloz("pismo", {"sprawa": SPRAWA, "wynik": {"findings": []}})
        with self.assertRaises(generator.BladWejscia):
            generator.zloz("raport", {"sprawa": {}, "wynik": WYNIK})


class Serwer(unittest.TestCase):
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

    def _zadanie(self, metoda, sciezka, tresc=None, sekret=None):
        p = http.client.HTTPConnection("127.0.0.1", self.port, timeout=60)
        nagl = {"Content-Type": "application/json"}
        if sekret:
            nagl["X-Generator-Sekret"] = sekret
        p.request(metoda, sciezka, body=json.dumps(tresc).encode() if tresc is not None else None, headers=nagl)
        r = p.getresponse()
        return r.status, r.getheader("Content-Type"), r.read()

    def test_stan(self):
        kod, _, tresc = self._zadanie("GET", "/stan")
        self.assertEqual(kod, 200)
        self.assertTrue(json.loads(tresc)["ok"])

    def test_bez_sekretu_odmowa(self):
        kod, _, _ = self._zadanie("POST", "/raport", {"wynik": WYNIK, "sprawa": SPRAWA}, "zly")
        self.assertEqual(kod, 401)

    def test_raport_i_pismo_pdf(self):
        for sciezka, tresc in (("/raport", {"wynik": WYNIK, "sprawa": SPRAWA}),
                               ("/pismo", {"pismo": PISMO, "wynik": WYNIK, "sprawa": SPRAWA})):
            kod, typ, plik = self._zadanie("POST", sciezka, tresc, "s" * 40)
            self.assertEqual(kod, 200, plik[:200])
            self.assertEqual(typ, "application/pdf")
            self.assertTrue(plik.startswith(b"%PDF"))

    def test_bledne_dane_422(self):
        kod, _, _ = self._zadanie("POST", "/pismo", {"sprawa": SPRAWA}, "s" * 40)
        self.assertEqual(kod, 422)

    def test_brak_wolnej_pamieci_daje_503_po_czekaniu(self):
        from unittest import mock
        with mock.patch.object(generator, "pamiec_wystarczy", return_value=False), \
                mock.patch.object(generator, "CZEKANIE_S", 0.2):
            kod, _, _ = self._zadanie("POST", "/raport", {"wynik": WYNIK, "sprawa": SPRAWA}, "s" * 40)
        self.assertEqual(kod, 503)

    def test_rownolegle_zlecenia_bez_stalego_limitu(self):
        # Decyzja właściciela 12.10.2026: zlecenia nie są ograniczone semaforem (dawniej 3 naraz); o składzie
        # decyduje wolna pamięć. Pięć równoległych żądań przechodzi, gdy pamięci wystarcza.
        from unittest import mock
        self.assertFalse(hasattr(generator, "ROWNOLEGLE"))
        wyniki = []

        def wolaj():
            wyniki.append(self._zadanie("POST", "/raport", {"wynik": WYNIK, "sprawa": SPRAWA}, "s" * 40)[0])

        with mock.patch.object(generator, "pamiec_wystarczy", return_value=True):
            watki = [threading.Thread(target=wolaj) for _ in range(5)]
            for w in watki:
                w.start()
            for w in watki:
                w.join()
        self.assertEqual(wyniki, [200] * 5)


if __name__ == "__main__":
    unittest.main()
