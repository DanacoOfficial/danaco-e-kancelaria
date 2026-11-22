# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy konta.py: pomiar zużycia kont i pula slotów (bez sieci, bez Claude Code CLI).

Uruchomienie: python3 -m unittest discover -s engine -p 'test_*.py' -v
Czekanie na zdarzenia w wątkach idzie przez kolejki i limity czasu, nie przez uśpienie.
"""

import json
import os
import queue
import tempfile
import threading
import unittest
from unittest import mock

import konta

KATALOG = os.path.dirname(os.path.abspath(__file__))
KONTA = ["/p/a", "/p/b", "/p/c"]


class Zegar:
    def __init__(self, teraz: float = 1_791_374_400.0):
        self.teraz = teraz

    def __call__(self) -> float:
        return self.teraz


class TestZuzyciaKont(unittest.TestCase):
    def setUp(self):
        self.zegar = Zegar()
        self.zuzycie = konta.ZuzycieKont("", zegar=self.zegar)

    def test_okna_czasowe_i_rodzaje_wynikow(self):
        z = self.zuzycie
        self.zegar.teraz -= 2 * 86400
        z.bieg("a", "ok", 100, "glowny")
        self.zegar.teraz += 2 * 86400 - 1800
        z.bieg("a", "limit", 3, "glowny")
        z.cooldown("a", "limit", 7200)
        self.zegar.teraz += 1500
        z.bieg("a", "ok", 200.4, "drugi")
        z.bieg("a", "konto", 2)
        z.bieg("a", "przerwany", 420)
        z.bieg("b", "ok", 50)
        p = z.podsumowanie("a")["okna"]
        self.assertEqual(p["1h"], {"biegi": 4, "ok": 1, "czas_s": 625, "limity": 1, "odmowy_konta": 1,
                                   "bledy": 0, "przerwane": 1, "cooldowns": 1})
        self.assertEqual((p["24h"]["biegi"], p["7d"]["biegi"]), (4, 5))
        self.assertEqual(z.podsumowanie("b")["okna"]["1h"]["biegi"], 1)
        self.assertEqual(z.podsumowanie("nieznane")["okna"]["7d"]["biegi"], 0)

    def test_ostatni_bieg_i_ostatni_limit(self):
        z = self.zuzycie
        self.assertEqual(z.podsumowanie("a")["ostatni_bieg"], None)
        z.bieg("a", "limit", 1)
        self.zegar.teraz += 60
        z.bieg("a", "ok", 1)
        p = z.podsumowanie("a")
        self.assertEqual(p["ostatni_limit"], "2026-10-07T12:00:00Z")
        self.assertEqual(p["ostatni_bieg"], "2026-10-07T12:01:00Z")

    def test_nieznany_wynik_liczy_sie_jako_blad(self):
        self.zuzycie.bieg("a", "cokolwiek", 1)
        self.assertEqual(self.zuzycie.podsumowanie("a")["okna"]["1h"]["bledy"], 1)

    def test_plik_zachowuje_zdarzenia_po_restarcie_i_wyrzuca_stare(self):
        with tempfile.TemporaryDirectory() as katalog:
            plik = os.path.join(katalog, "zuzycie.jsonl")
            z1 = konta.ZuzycieKont(plik, zegar=self.zegar)
            self.zegar.teraz -= 8 * 86400
            z1.bieg("a", "ok", 10)
            self.zegar.teraz += 8 * 86400
            z1.bieg("a", "limit", 5, "glowny", "pelny")
            z1.cooldown("a", "limit", 3600)
            with open(plik, "a", encoding="utf-8") as f:
                f.write("to nie jest json\n")
            z2 = konta.ZuzycieKont(plik, zegar=self.zegar)
            self.assertEqual(z2.wczytaj(), 2)
            okna = z2.podsumowanie("a")["okna"]
            self.assertEqual((okna["7d"]["biegi"], okna["7d"]["limity"], okna["7d"]["cooldowns"]), (1, 1, 1))
            with open(plik, encoding="utf-8") as f:
                wiersze = [json.loads(w) for w in f]
            self.assertEqual([w["z"] for w in wiersze], ["bieg", "cooldown"])
            self.assertEqual(oct(os.stat(plik).st_mode & 0o777), "0o600")

    def test_brak_pliku_i_zapis_do_niedostepnego_katalogu_nie_przerywaja(self):
        z = konta.ZuzycieKont("/nieistniejacy-katalog/zuzycie.jsonl", zegar=self.zegar)
        self.assertEqual(z.wczytaj(), 0)
        z.bieg("a", "ok", 1)
        self.assertEqual(z.podsumowanie("a")["okna"]["1h"]["biegi"], 1)


class TestObciazeniaICooldown(unittest.TestCase):
    def test_czas_w_oknie_i_cooldowns_trwajace(self):
        zegar = Zegar()
        z = konta.ZuzycieKont("", zegar=zegar)
        z.bieg("a", "ok", 600)
        zegar.teraz += 7200
        z.bieg("a", "ok", 40)
        z.cooldown("b", "limit", 3600)
        z.cooldown("c", "limit", 10)
        zegar.teraz += 60
        self.assertEqual(z.czas("a", 3600), 40)
        self.assertEqual(z.czas("a", 18000), 640)
        self.assertEqual(set(z.cooldowns()), {"b"})
        self.assertEqual(z.cooldowns()["b"], (zegar.teraz - 60 + 3600, "limit"))

    def test_cooldowns_z_pliku_innej_instancji(self):
        with tempfile.TemporaryDirectory() as katalog:
            plik = os.path.join(katalog, "z.jsonl")
            with open(plik, "w", encoding="utf-8") as f:
                f.write(json.dumps({"t": 100.0, "k": "a", "z": "cooldown", "w": "konto", "s": 500}) + "\n")
                f.write("uszkodzony wiersz\n")
            self.assertEqual(konta.cooldowns_z_pliku(plik, 200.0), {"a": (600.0, "konto")})
            self.assertEqual(konta.cooldowns_z_pliku(plik, 700.0), {})
            self.assertEqual(konta.cooldowns_z_pliku(os.path.join(katalog, "brak"), 0.0), {})


def pula(sloty=2, rezerwa=1, glowne=None, zarezerwowane=(), cooldown=None):
    wyczerpane = set() if cooldown is None else cooldown
    return konta.PulaSlotow(glowne or KONTA, list(zarezerwowane), sloty, rezerwa, lambda p: p in wyczerpane)


class TestPuliSlotow(unittest.TestCase):
    def test_rozklada_biegi_po_kontach_i_oddaje_sloty(self):
        p = pula(sloty=2)
        miejsca = [p.zajmij() for _ in range(3)]
        self.assertEqual({m.profil for m in miejsca}, set(KONTA))
        self.assertEqual(p.stan()["sloty_wolne"], 3)
        miejsca[0].zwolnij()
        miejsca[0].zwolnij()
        self.assertEqual(p.stan()["sloty_wolne"], 4)

    def test_przy_rownych_slotach_wybiera_konto_najmniej_obciazone(self):
        obciazenie = {KONTA[0]: 900.0, KONTA[1]: 5.0, KONTA[2]: 300.0}
        p = konta.PulaSlotow(KONTA, [], 2, 1, lambda _: False, obciazenie=lambda k: obciazenie[k])
        self.assertEqual(p.zajmij().profil, KONTA[1])
        self.assertEqual(p.zajmij().profil, KONTA[2])

    def test_preferowane_konto_gdy_ma_wolny_slot(self):
        p = pula()
        self.assertEqual(p.zajmij(preferowane=KONTA[2]).profil, KONTA[2])

    def test_pelne_konta_wstrzymuja_bieg_priorytetowy_do_zwolnienia_slotu(self):
        p = pula(sloty=1, rezerwa=1, glowne=KONTA[:2])
        pierwszy = p.zajmij()
        drugi = p.zajmij()
        zajete = queue.Queue()
        watek = threading.Thread(target=lambda: zajete.put(p.zajmij(priorytet=True).profil))
        watek.start()
        self.assertTrue(self._czeka(p, priorytet=1))
        self.assertTrue(zajete.empty())
        drugi.zwolnij()
        self.assertEqual(zajete.get(timeout=5), drugi.profil)
        watek.join(5)
        pierwszy.zwolnij()

    def test_zwykly_bieg_ponad_sloty_nie_startuje_po_terminie(self):
        # AI-05: limit slotów jest twardy także dla zwykłych biegów (czat, LexArena, analiza).
        p = pula(sloty=1, rezerwa=1, glowne=KONTA[:2])
        miejsca = [p.zajmij() for _ in range(2)]
        self.assertEqual({m.profil for m in miejsca}, set(KONTA[:2]))
        with self.assertRaises(konta.BrakMiejsca) as blad:
            p.zajmij(czekanie_s=0.05)
        self.assertEqual(blad.exception.powod, "zajete")
        self.assertEqual(p.stan()["zwykle_w_toku"], 2)

    def test_zwolniony_slot_wpuszcza_czekajacy_zwykly_bieg(self):
        p = pula(sloty=1, glowne=KONTA[:1])
        pierwszy = p.zajmij()
        wynik = queue.Queue()
        watek = threading.Thread(target=lambda: wynik.put(p.zajmij(czekanie_s=5).profil))
        watek.start()
        pierwszy.zwolnij()
        self.assertEqual(wynik.get(timeout=5), KONTA[0])
        watek.join(5)

    @staticmethod
    def _czeka(p, priorytet=0, limit_s=5.0):
        zdarzenie = threading.Event()
        koniec = threading.Event()
        threading.Timer(limit_s, koniec.set).start()
        while not koniec.is_set():
            if p.stan()["czeka_priorytet"] == priorytet:
                return True
            zdarzenie.wait(0.005)
        return False

    def test_limit_priorytetu_to_sloty_dostepnych_kont_minus_rezerwa(self):
        self.assertEqual(pula(sloty=3, rezerwa=2).limit_priorytetu(), 7)
        self.assertEqual(pula(sloty=3, rezerwa=2, cooldown={KONTA[0]}).limit_priorytetu(), 4)
        self.assertEqual(pula(sloty=3, rezerwa=2, cooldown={KONTA[0], KONTA[1]}).limit_priorytetu(), 1)
        self.assertEqual(pula(sloty=3, rezerwa=2, glowne=KONTA[:1]).limit_priorytetu(), 1)
        self.assertEqual(pula(sloty=3, rezerwa=2, cooldown=set(KONTA)).limit_priorytetu(), 1)

    def test_rezerwa_zwyklych_to_co_najmniej_jeden_slot(self):
        self.assertEqual(pula(sloty=2, rezerwa=0).stan()["rezerwa_zwyklych"], 1)

    def test_priorytet_nie_zajmuje_slotow_rezerwy_zwyklych(self):
        p = pula(sloty=2, rezerwa=2)
        priorytetowe = [p.zajmij(priorytet=True) for _ in range(p.limit_priorytetu())]
        self.assertEqual(len(priorytetowe), 4)
        self.assertEqual(p.stan()["sloty_wolne"], 2)
        wynik = queue.Queue()
        czeka = threading.Thread(target=lambda: wynik.put(p.zajmij(priorytet=True).profil))
        czeka.start()
        self.assertTrue(self._czeka(p, priorytet=1))
        zwykle = [p.zajmij(), p.zajmij()]
        self.assertEqual(p.stan()["zwykle_w_toku"], 2)
        self.assertTrue(wynik.empty())
        priorytetowe[0].zwolnij()
        wynik.get(timeout=5)
        czeka.join(5)
        self.assertEqual(p.stan()["priorytet_w_toku"], 4)
        self.assertEqual(len(zwykle), 2)

    def test_priorytet_ustepuje_rosnacej_liczbie_biegow_zwyklych(self):
        p = pula(sloty=2, rezerwa=1)
        zwykle = [p.zajmij() for _ in range(4)]
        self.assertEqual((p.limit_priorytetu(), p.stan()["limit_priorytetu_teraz"]), (5, 2))
        self.assertEqual([p.zajmij(priorytet=True) is not None for _ in range(2)], [True, True])
        czeka = threading.Thread(target=lambda: p.zajmij(priorytet=True))
        czeka.start()
        self.assertTrue(self._czeka(p, priorytet=1))
        zwykle[0].zwolnij()
        czeka.join(5)
        stan = p.stan()
        self.assertEqual((stan["priorytet_w_toku"], stan["zwykle_w_toku"], stan["sloty_wolne"]), (3, 3, 0))

    def test_cooldown_konta_wylacza_je_z_puli(self):
        wyczerpane = {KONTA[0], KONTA[1]}
        p = pula(sloty=1, cooldown=wyczerpane)
        self.assertEqual(p.zajmij().profil, KONTA[2])
        wyczerpane.clear()
        self.assertIn(p.zajmij().profil, KONTA[:2])

    def test_rezerwa_kont_dopiero_gdy_glowne_na_cooldown(self):
        p = pula(glowne=KONTA[:2], zarezerwowane=["/p/rez"], cooldown={KONTA[0], KONTA[1]})
        self.assertEqual(p.zajmij().profil, "/p/rez")
        self.assertIn(pula(glowne=KONTA[:2], zarezerwowane=["/p/rez"]).zajmij().profil, KONTA[:2])

    def test_wszystkie_konta_na_cooldown_odmawiaja_od_razu(self):
        # AI-05: bez konta poza cooldown bieg nie startuje (wcześniej szedł na konto z cooldown).
        p = pula(sloty=1, cooldown=set(KONTA))
        for priorytet in (True, False):
            with self.assertRaises(konta.BrakMiejsca) as blad:
                p.zajmij(priorytet=priorytet, czekanie_s=5)
            self.assertEqual(blad.exception.powod, "cooldown")
        self.assertEqual(p.stan()["zwykle_w_toku"] + p.stan()["priorytet_w_toku"], 0)

    def test_po_limicie_czekania_bieg_priorytetowy_nie_startuje(self):
        p = pula(sloty=1, glowne=KONTA[:1])
        p.zajmij()
        with self.assertRaises(konta.BrakMiejsca):
            p.zajmij(priorytet=True, czekanie_s=0.05)
        self.assertEqual(p.stan()["priorytet_w_toku"], 0)

    def test_menedzer_kontekstu_oddaje_slot_takze_przy_wyjatku(self):
        p = pula(sloty=1, glowne=KONTA[:1])
        with self.assertRaises(RuntimeError):
            with p.zajmij():
                raise RuntimeError("bieg przerwany")
        self.assertEqual(p.stan()["sloty_wolne"], 1)


class TestPuliBezLimitu(unittest.TestCase):
    """Ustawienie produkcyjne od 12.10.2026: sloty_na_konto = 0, ograniczają tylko cooldowns i pamięć."""

    def test_dowolna_liczba_biegow_startuje_od_razu(self):
        p = pula(sloty=0)
        miejsca = [p.zajmij(czekanie_s=0) for _ in range(50)]
        miejsca += [p.zajmij(priorytet=True, czekanie_s=0) for _ in range(50)]
        stan = p.stan()
        self.assertTrue(stan["bez_limitu"])
        self.assertIsNone(stan["sloty_wolne"])
        self.assertIsNone(p.limit_priorytetu())
        self.assertEqual((stan["zwykle_w_toku"], stan["priorytet_w_toku"]), (50, 50))
        self.assertEqual({m.profil for m in miejsca}, set(KONTA))

    def test_brak_pamieci_wstrzymuje_bieg_do_terminu(self):
        p = konta.PulaSlotow(KONTA, [], 0, 1, lambda _: False, pamiec_wystarczy=lambda: False)
        with self.assertRaises(konta.BrakMiejsca) as brak:
            p.zajmij(czekanie_s=0)
        self.assertEqual(brak.exception.powod, "pamiec")

    def test_wolna_pamiec_po_chwili_wpuszcza_bieg(self):
        stan = {"wolne": False}
        p = konta.PulaSlotow(KONTA, [], 0, 1, lambda _: False, pamiec_wystarczy=lambda: stan["wolne"])
        threading.Timer(0.3, lambda: stan.update(wolne=True)).start()
        self.assertIn(p.zajmij(czekanie_s=5).profil, KONTA)

    def test_wyczerpane_konta_odmawiaja_mimo_braku_limitu(self):
        p = pula(sloty=0, cooldown=set(KONTA))
        with self.assertRaises(konta.BrakMiejsca) as brak:
            p.zajmij(czekanie_s=5)
        self.assertEqual(brak.exception.powod, "cooldown")


if __name__ == "__main__":
    unittest.main()
