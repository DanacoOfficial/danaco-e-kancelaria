# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy kolejki z pierwszeństwem pakietów priorytetowych i przebiegu pakietu
w engine (bieg CLI zastąpiony mock — bez kont i bez modelu)."""

import os
import queue
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

os.environ.setdefault("ENGINE_PROFILE", "/tmp/k1,/tmp/k2,/tmp/k3,/tmp/k4")
os.environ["ENGINE_PLUGIN"] = os.path.dirname(os.path.abspath(__file__))
os.environ["ENGINE_LIMIT_CZASU"] = "1800"
# Katalog spraw poza drzewem produkcji: testy nie mogą zapisywać w environments/production/data.
os.environ.setdefault("ENGINE_SPRAWY_CRS", tempfile.mkdtemp(prefix="engine-testy-crs-"))

from kolejka import KolejkaPriorytetowa  # noqa: E402


def _czekaj_na(warunek, limit_s=5.0):
    koniec = time.monotonic() + limit_s
    while not warunek():
        if time.monotonic() > koniec:
            raise AssertionError("warunek niespełniony w czasie")


class Kolejka(unittest.TestCase):
    def test_priorytet_wyprzedza_zwykle(self):
        k = KolejkaPriorytetowa(1, 0)
        k.zajmij(False)
        kolejnosc = queue.Queue()

        def bieg(nazwa, priorytet):
            with k.miejsce(priorytet):
                kolejnosc.put(nazwa)

        zwykly = threading.Thread(target=bieg, args=("zwykly", False))
        zwykly.start()
        _czekaj_na(lambda: k.stan()["czeka"] == 1)
        prio = threading.Thread(target=bieg, args=("priorytet", True))
        prio.start()
        _czekaj_na(lambda: k.stan()["czeka_priorytet"] == 1)
        k.zwolnij(False)
        zwykly.join(5)
        prio.join(5)
        self.assertEqual([kolejnosc.get_nowait(), kolejnosc.get_nowait()], ["priorytet", "zwykly"])

    def test_rezerwa_dla_priorytetu(self):
        k = KolejkaPriorytetowa(1, 1)
        k.zajmij(False)
        weszlo = threading.Event()

        def prio():
            with k.miejsce(True):
                weszlo.set()
                _czekaj_na(lambda: k.stan()["czeka"] == 1)

        t = threading.Thread(target=prio)
        t.start()
        _czekaj_na(weszlo.is_set)
        self.assertEqual(k.stan()["w_toku"], 2)
        zwykly_wszedl = threading.Event()
        z = threading.Thread(target=lambda: (k.zajmij(False), zwykly_wszedl.set(), k.zwolnij(False)))
        z.start()
        t.join(5)
        self.assertFalse(zwykly_wszedl.is_set())
        k.zwolnij(False)
        z.join(5)
        self.assertTrue(zwykly_wszedl.is_set())
        self.assertEqual(k.stan()["w_toku"], 0)

    def test_fifo_w_klasie(self):
        k = KolejkaPriorytetowa(1, 0)
        k.zajmij(False)
        kolejnosc = queue.Queue()
        watki = []
        for i in range(3):
            t = threading.Thread(target=lambda n=i: (k.zajmij(True), kolejnosc.put(n), k.zwolnij(True)))
            t.start()
            watki.append(t)
            _czekaj_na(lambda n=i: k.stan()["czeka"] == n + 1)
        k.zwolnij(False)
        for t in watki:
            t.join(5)
        self.assertEqual([kolejnosc.get_nowait() for _ in range(3)], [0, 1, 2])


    def test_czekanie_w_kolejce_ma_limit(self):
        # AI-06: zlecenie nie czeka w kolejce dłużej, niż wywołujący na nie poczeka.
        k = KolejkaPriorytetowa(1, 0)
        k.zajmij(False)
        with self.assertRaises(TimeoutError):
            k.zajmij(False, czekanie_s=0.05)
        self.assertEqual(k.stan()["czeka"], 0)
        k.zwolnij(False)
        with k.miejsce(False, czekanie_s=0.05):
            self.assertEqual(k.stan()["w_toku"], 1)

    def test_limit_zero_to_brak_limitu(self):
        # Produkcja od 12.10.2026: limit 0 — każde zlecenie wchodzi od razu, bez czekania.
        k = KolejkaPriorytetowa(0, 1)
        for i in range(200):
            k.zajmij(i % 2 == 0, czekanie_s=0)
        stan = k.stan()
        self.assertEqual((stan["w_toku"], stan["w_toku_priorytet"], stan["czeka"]), (200, 100, 0))
        self.assertIsNone(stan["limit"])


class PrzebiegPakietu(unittest.TestCase):
    """uruchom_pakiet z mock uruchom_cli: kolejność biegów, konta, scalanie."""

    @classmethod
    def setUpClass(cls):
        os.environ.setdefault("ENGINE_PROFILE", "/tmp/k1,/tmp/k2,/tmp/k3,/tmp/k4")
        os.environ["ENGINE_PLUGIN"] = os.path.dirname(os.path.abspath(__file__))
        os.environ["ENGINE_LIMIT_CZASU"] = "1800"
        import server as serwer
        cls.serwer = serwer

    def setUp(self):
        self.wywolania = []
        self.zamek = threading.Lock()
        self.oryginal = self.serwer.uruchom_cli
        self.serwer.uruchom_cli = self._mock

    def tearDown(self):
        self.serwer.uruchom_cli = self.oryginal

    def _mock(self, dane, wymuszony_profil="", tryb="", limit_s=0, z=None, tekst="", z_pismem=None, etykieta="glowny"):
        profil = wymuszony_profil or self.serwer.nastepny_profil()
        if z_pismem is None:
            z_pismem = z.z_pismem
        with self.zamek:
            self.wywolania.append((etykieta, profil, tryb))
        import pakiety
        wynik = {"findings": [{"number": "I", "legalBasis": "art. 505 KPC", "description": "d"}],
                 "action": {"title": "Sprzeciw", "description": "d"},
                 "rulings": [{"signature": f"III CZP {len(self.wywolania)}/20", "relevance": "r"}],
                 "layers": [{"name": pakiety.E[k].warstwa, "items": ["x"] * pakiety.E[k].min_pozycji}
                            for k in (z.elementy if z else ()) if pakiety.E[k].warstwa], "_meta": {}}
        wynik["sprawa"] = {k: None for k in __import__("sprawa").KLUCZE}
        if etykieta == "drugi":
            wynik["findings"].append({"number": "II", "legalBasis": "art. 6 KC", "description": "d"})
        if z_pismem:
            wynik["pismo"] = {"rodzaj": "Sprzeciw", "petitum": "p", "uzasadnienie": "u"}
        if etykieta.startswith("priorytet-mapa-"):
            numery = pakiety.SEKCJE_CZESCI_MAPY[etykieta[len("priorytet-"):]]
            wynik["mapa_sprawy"] = {"sekcje": [{"numer": i, "tytul": pakiety.SEKCJE_MAPY[i - 1], "pozycje": ["x"]} for i in numery]}
        if "sala" in etykieta or etykieta == "uzupelnienie":
            wynik["karta_kontrolna"] = [{"czynnosc": "Sprzeciw", "termin": "14 dni", "status": "do wykonania"}]
        return {"ok": True, "wynik": wynik, "czas_ms": 1, "model": "m", "konto": os.path.basename(profil), "profil": profil}

    def test_brak_pisma_po_uzupelnieniu_nie_jest_sukcesem(self):
        # ARCH-01: pakiet z pismem bez pisma (także po uzupełnieniu) wraca błędem z braki=["pismo"].
        oryginal = self.serwer.uruchom_cli

        def bez_pisma(dane, **opcje):
            wynik = self._mock(dane, **opcje)
            wynik["wynik"]["pismo"] = None
            return wynik
        self.serwer.uruchom_cli = bez_pisma
        try:
            w = self.serwer.uruchom_pakiet({"plan": "pro", "kategoria": "windykacja", "sprawa_id": "a1"})
        finally:
            self.serwer.uruchom_cli = oryginal
        self.assertFalse(w["ok"])
        self.assertEqual(w["kod"], "niekompletny_zakres")
        self.assertIn("pismo", w["wynik"]["_meta"]["pakiet"]["braki"])

    def test_nieudany_drugi_przebieg_zakupionego_dodatku_nie_jest_sukcesem(self):
        # ARCH-01: Lex Boost dokupiony do gotowego wyniku — wynik rodzica nie dowodzi wykonania nowej pracy.
        def drugi_nieudany(dane, **opcje):
            if opcje.get("etykieta") == "drugi":
                return {"ok": False, "kod": "przekroczony_czas", "czas_ms": 1}
            return self._mock(dane, **opcje)
        oryginal = self.serwer.uruchom_cli
        self.serwer.uruchom_cli = drugi_nieudany
        rodzic = self._mock({}, z=self.serwer.pakiety.zakres({"plan": "standard"}))["wynik"]
        try:
            w = self.serwer.uruchom_pakiet({"plan": "lex-boost", "kategoria": "windykacja", "sprawa_id": "a2",
                                            "rodzic": {"plan": "standard", "dodatki": [], "wynik": rodzic, "odpowiedzi": {}}})
        finally:
            self.serwer.uruchom_cli = oryginal
        self.assertFalse(w["ok"])
        self.assertIn("drugi_przebieg", w["braki"])

    def test_negatywny_audyt_scalonego_wyniku_nie_jest_sukcesem(self):
        from unittest import mock
        with mock.patch.object(self.serwer, "audyt_scalonego", return_value={"ok": False, "kod": "audyt_niedostepny"}):
            w = self.serwer.uruchom_pakiet({"plan": "pakiet-sprawy", "kategoria": "windykacja", "sprawa_id": "a3"})
        self.assertFalse(w["ok"])
        self.assertEqual(w["braki"], ["audyt"])

    def test_basic_jeden_bieg(self):
        w = self.serwer.uruchom_pakiet({"plan": "basic", "kategoria": "windykacja", "sprawa_id": "t1"})
        self.assertTrue(w["ok"])
        self.assertEqual([e for e, _, _ in self.wywolania], ["glowny"])
        self.assertEqual(w["wynik"]["_meta"]["pakiet"]["braki"], [])

    def test_pro_drugi_przebieg_na_innym_koncie(self):
        w = self.serwer.uruchom_pakiet({"plan": "pro", "kategoria": "windykacja", "sprawa_id": "t2"})
        etykiety = {e: p for e, p, _ in self.wywolania}
        self.assertIn("drugi", etykiety)
        self.assertNotEqual(etykiety["drugi"], etykiety["glowny"])
        self.assertEqual(w["wynik"]["_meta"]["drugi_przebieg"], "ok")
        self.assertEqual(len(w["wynik"]["findings"]), 2)
        self.assertTrue(w["wynik"]["pismo"])

    def test_priorytet_rownolegle_na_wszystkich_kontach(self):
        from unittest import mock
        with mock.patch.object(self.serwer, "audyt_scalonego", return_value={"ok": True}):
            w = self.serwer.uruchom_pakiet({"plan": "pakiet-sprawy", "kategoria": "windykacja", "sprawa_id": "t3"})
        etykiety = [e for e, _, _ in self.wywolania]
        self.assertEqual(sorted(etykiety), sorted(["drugi"] + [f"priorytet-{n}" for n, _ in __import__("pakiety").CZESCI_PRIORYTETU]))
        self.assertEqual(len({p for _, p, _ in self.wywolania}), 4)
        self.assertTrue(all(t == "metodyka" for _, _, t in self.wywolania))
        wynik = w["wynik"]
        self.assertEqual(wynik["_meta"]["pakiet"]["braki"], [])
        self.assertIn("audyt_plugin", wynik["_meta"])
        self.assertEqual(len(wynik["mapa_sprawy"]["sekcje"]), 21)
        self.assertTrue(wynik["pismo"])

    def test_naglowek_sprawy_w_wyniku_kazdego_pakietu_z_danymi_klienta(self):
        dane_stron = {"klient": {"imie_nazwisko": "Jan Kowalski", "adres": "ul. Długa 5/7, 00-001 Warszawa", "pesel": "44051401359"},
                      "strona_przeciwna": {"nazwa": "Kredyt-Pol Sp. z o.o."}, "sygnatura": "VI Nc-e 7654321/26"}
        for plan in ("basic", "standard", "pro", "enterprise", "pakiet-sprawy", "konsultacja-ekspercka"):
            self.wywolania.clear()
            w = self.serwer.uruchom_pakiet({"plan": plan, "kategoria": "windykacja", "sprawa_id": f"n-{plan}",
                                            "odpowiedzi": {"opis": "nakaz na 4 800 zł"}, "dane_stron": dane_stron})
            n = w["wynik"]["sprawa"]
            self.assertEqual(tuple(n), __import__("sprawa").KLUCZE, plan)
            self.assertEqual(n["sygnatura"], "VI Nc-e 7654321/26", plan)
            self.assertEqual(n["strona_klienta"]["nazwa"], "Jan Kowalski", plan)
            self.assertEqual(n["strona_przeciwna"]["nazwa"], "Kredyt-Pol Sp. z o.o.", plan)
            self.assertNotIn("44051401359", str(w["wynik"]), plan)
            self.assertNotIn("naglowek", w["wynik"]["_meta"]["pakiet"]["braki"], plan)

    def test_brak_naglowka_w_wyniku_modelu_uruchamia_uzupelnienie(self):
        wzorzec = self._mock

        def bez_naglowka(dane, *a, **k):
            odp = wzorzec(dane, *a, **k)
            if k.get("etykieta", "glowny") == "glowny":
                odp["wynik"].pop("sprawa")
            else:
                odp["wynik"]["sprawa"] = dict.fromkeys(__import__("sprawa").KLUCZE)
                odp["wynik"]["sprawa"]["sad"] = "Sąd Rejonowy w Lublinie"
            return odp

        self.serwer.uruchom_cli = bez_naglowka
        w = self.serwer.uruchom_pakiet({"plan": "basic", "kategoria": "windykacja", "sprawa_id": "n-uzup"})
        self.assertEqual([e for e, _, _ in self.wywolania], ["glowny", "uzupelnienie"])
        self.assertEqual(w["wynik"]["_meta"]["uzupelnienie"]["braki"], ["naglowek"])
        self.assertEqual(w["wynik"]["sprawa"]["sad"], "Sąd Rejonowy w Lublinie")
        self.assertEqual(w["wynik"]["_meta"]["pakiet"]["braki"], [])

    def test_naglowek_odrzuca_dane_spoza_materialu_klienta(self):
        wzorzec = self._mock

        def zmyslony(dane, *a, **k):
            odp = wzorzec(dane, *a, **k)
            odp["wynik"]["sprawa"] = dict.fromkeys(__import__("sprawa").KLUCZE)
            odp["wynik"]["sprawa"].update(sygnatura="I C 999/26", wartosc_sporu="9 999,00 zł", sad="Sąd Rejonowy w Lublinie")
            return odp

        self.serwer.uruchom_cli = zmyslony
        w = self.serwer.uruchom_pakiet({"plan": "basic", "kategoria": "windykacja", "sprawa_id": "n-zm",
                                        "odpowiedzi": {"opis": "nakaz na 4 800 zł"}})
        n = w["wynik"]["sprawa"]
        self.assertEqual((n["sad"], n["sygnatura"], n["wartosc_sporu"]), ("Sąd Rejonowy w Lublinie", None, None))
        self.assertEqual(sorted(w["wynik"]["_meta"]["sprawa_odrzucone"]), ["sygnatura", "wartosc_sporu"])

    def test_polecenie_zawiera_dane_stron_ale_nie_pesel(self):
        tekst = self.serwer.zbuduj_polecenie({"plan": "pro", "kategoria": "windykacja", "sprawa_id": "n-pol", "dane_stron": {
            "klient": {"imie_nazwisko": "Jan Kowalski", "adres": "ul. Długa 5/7, 00-001 Warszawa", "pesel": "44051401359"}}})
        self.assertIn("DANE STRON PODANE PRZEZ KLIENTA", tekst)
        self.assertIn("Jan Kowalski; ul. Długa 5/7", tekst)
        self.assertIn("Pole `sprawa`", tekst)
        self.assertNotIn("44051401359", tekst)
        bez = self.serwer.zbuduj_polecenie({"plan": "pro", "kategoria": "windykacja", "sprawa_id": "n-pol2"})
        self.assertNotIn("DANE STRON PODANE", bez)

    def test_schemat_wyniku_ma_naglowek_z_kompletem_kluczy(self):
        schemat = self.serwer.SCHEMAT["properties"]["sprawa"]
        self.assertEqual(tuple(schemat["required"]), __import__("sprawa").KLUCZE)
        self.assertEqual(set(schemat["properties"]["strona_klienta"]["properties"]), {"rola", "nazwa", "adres"})
        self.assertNotIn("sprawa", self.serwer.SCHEMAT["required"])

    def test_dokupiony_lex_boost_plus(self):
        rodzic = {"plan": "pro", "dodatki": [], "wynik": {"findings": [], "action": {"title": "a"}, "layers": [], "rulings": []}}
        w = self.serwer.uruchom_pakiet({"plan": "lex-boost-plus", "kategoria": "windykacja", "sprawa_id": "t4", "rodzic": rodzic})
        etykiety = [e for e, _, _ in self.wywolania]
        self.assertNotIn("glowny", etykiety)
        self.assertIn("drugi", etykiety)
        self.assertIn("uzupelnienie", etykiety)
        self.assertTrue(w["ok"])


class AudytScalonego(unittest.TestCase):
    def test_sygnatury_spoza_bazy_usuwane(self):
        import json
        import types
        from unittest import mock
        import server as serwer
        raport = {"ok": False, "gate3": {"ok": False, "opis": "x"}, "pismo": {"ok": True},
                  "sygnatury_spoza_bazy": ["XIV ZZZ 1/99"]}
        wynik = {"rulings": [{"signature": "III CZP 57/04"}, {"signature": "XIV ZZZ 1/99"}]}
        with mock.patch.object(serwer, "KATALOG_SPRAW_CRS", os.path.join(os.path.dirname(__file__), "_tmp_crs")), \
                mock.patch.object(serwer.subprocess, "run", return_value=types.SimpleNamespace(stdout=json.dumps(raport))):
            meta = serwer.audyt_scalonego("t-audyt", wynik)
        self.assertEqual([r["signature"] for r in wynik["rulings"]], ["III CZP 57/04"])
        self.assertEqual(meta["usuniete_sygnatury"], ["XIV ZZZ 1/99"])
        self.assertFalse(meta["gate3"])
        import shutil
        shutil.rmtree(os.path.join(os.path.dirname(__file__), "_tmp_crs"), ignore_errors=True)

    def test_sygnatury_spoza_bazy_nie_blokuja(self):
        """Sygnatura spoza bazy LEX to ostrzeżenie: audyt pozytywny, brak braku zakresu "audyt"."""
        import json
        import shutil
        import types
        from unittest import mock
        import server as serwer
        ostrzezenie = "[NOT_FOUND] treść: pismo.uzasadnienie: Sygnatura 'I CSK 999/99' nie występuje w pełnej bazie"
        raport = {"ok": True, "gate3": {"ok": True, "ostrzezenia": [ostrzezenie]}, "pismo": {"ok": True},
                  "sygnatury_spoza_bazy": ["I CSK 999/99"]}
        wynik = {"rulings": [{"signature": "I CSK 999/99"}]}
        katalog = os.path.join(os.path.dirname(__file__), "_tmp_crs_ostrz")
        with mock.patch.object(serwer, "KATALOG_SPRAW_CRS", katalog), \
                mock.patch.object(serwer.subprocess, "run", return_value=types.SimpleNamespace(stdout=json.dumps(raport))):
            meta = serwer.audyt_scalonego("t-audyt-ostrz", wynik)
        shutil.rmtree(katalog, ignore_errors=True)
        self.assertTrue(meta["ok"])
        self.assertTrue(meta["gate3"])
        self.assertEqual(meta["ostrzezenia"], 1)
        self.assertEqual(meta["uwagi"], [])
        self.assertFalse(serwer.audyt_negatywny({"audyt_plugin": meta}))


if __name__ == "__main__":
    unittest.main()
