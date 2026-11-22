# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
import json
import os
import shutil
import tempfile
import time
import unittest
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO

import retencja_ekancelaria as r

DZIEN = 86400
TERAZ = 1_800_000_000.0


class BazaTestow(unittest.TestCase):
    def setUp(self):
        self.fs = tempfile.mkdtemp(prefix="retencja-test-")
        self.addCleanup(shutil.rmtree, self.fs, ignore_errors=True)

    def sc(self, *czesci):
        return os.path.join(self.fs, *czesci)

    def plik(self, sciezka, dni, tresc="dane klienta", teraz=TERAZ):
        pelna = self.sc(sciezka)
        os.makedirs(os.path.dirname(pelna), exist_ok=True)
        with open(pelna, "w") as f:
            f.write(tresc)
        t = teraz - dni * DZIEN
        os.utime(pelna, (t, t))
        return pelna

    def uruchom(self, wykonaj, dni=30, dni_dzienniki=90):
        return r.uruchom(r.cele_domyslne(dni, dni_dzienniki, fs=self.fs), wykonaj, TERAZ)

    @staticmethod
    def wynik(wyniki, nazwa):
        return next(w for w in wyniki if w["cel"] == nazwa)


class WynikiIPrzebiegi(BazaTestow):
    def test_usuwa_pliki_starsze_niz_okres_i_zostawia_nowsze(self):
        stary = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki/stary.json", 31)
        nowy = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki/nowy.json", 29)
        przebieg = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/przebiegi/p1-pelny.log", 45)
        w = self.uruchom(True)
        self.assertFalse(os.path.exists(stary))
        self.assertTrue(os.path.exists(nowy))
        self.assertFalse(os.path.exists(przebieg))
        self.assertEqual(self.wynik(w, "wyniki_engine")["usuniete"], 1)
        self.assertEqual(self.wynik(w, "przebiegi_engine")["usuniete"], 1)

    def test_stan_proxy_usuwany_po_okresie_tresci(self):
        stary = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/analysis-proxy/odrzucone/sprawa-p1.json", 31)
        dostawa = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/analysis-proxy/dostawy/sprawa-p2.json", 40)
        swiezy = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/analysis-proxy/przyjete/sprawa-p3.json", 1)
        w = self.uruchom(True)
        self.assertFalse(os.path.exists(stary))
        self.assertFalse(os.path.exists(dostawa))
        self.assertTrue(os.path.exists(swiezy))
        self.assertEqual(self.wynik(w, "proxy_odrzucone")["usuniete"], 1)

    def test_granica_okresu_30_dni_wlacznie_zostaje(self):
        zostaje = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki/granica.json", 30)
        self.uruchom(True)
        self.assertTrue(os.path.exists(zostaje))

    def test_tryb_probny_niczego_nie_usuwa_ale_liczy(self):
        stary = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki/stary.json", 60, "x" * 100)
        w = self.uruchom(False)
        self.assertTrue(os.path.exists(stary))
        cel = self.wynik(w, "wyniki_engine")
        self.assertEqual((cel["kandydaci"], cel["usuniete"], cel["bajty"]), (1, 0, 100))
        self.assertEqual(cel["wpisy"], ["stary.json"])

    def test_okres_jest_konfigurowalny(self):
        plik = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki/a.json", 10)
        self.uruchom(True, dni=7)
        self.assertFalse(os.path.exists(plik))

    def test_katalogi_w_katalogu_plikow_i_odwrotnie_sa_pomijane(self):
        podkatalog = self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki/podkatalog")
        os.makedirs(podkatalog)
        os.utime(podkatalog, (TERAZ - 99 * DZIEN,) * 2)
        plik_w_sprawach = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/crs/sprawy/luzny-plik.txt", 99)
        self.uruchom(True)
        self.assertTrue(os.path.isdir(podkatalog))
        self.assertTrue(os.path.exists(plik_w_sprawach))


class KatalogiSpraw(BazaTestow):
    def test_katalog_sprawy_usuwany_gdy_wszystkie_pliki_stare(self):
        self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/crs/sprawy/ekancelaria-aaa/dane/a.json", 40)
        self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/crs/sprawy/ekancelaria-aaa/b.md", 41)
        w = self.uruchom(True)
        self.assertFalse(os.path.exists(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/crs/sprawy/ekancelaria-aaa")))
        self.assertEqual(self.wynik(w, "sprawy_crs")["usuniete"], 1)

    def test_akta_po_przerwanym_biegu_production_i_staging(self):
        for korzen, cel in (("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/crs/akta", "akta_crs"),
                            ("danaco-server/danaco-projects/danaco-e-kancelaria/environments/staging/data/engine/crs/akta", "akta_crs_staging")):
            self.plik(f"{korzen}/ekancelaria-stara/D-01.pdf", 31)
            swiezy = self.plik(f"{korzen}/ekancelaria-biezaca/D-01.pdf", 0)
            w = self.uruchom(True)
            self.assertFalse(os.path.exists(self.sc(korzen, "ekancelaria-stara")), cel)
            self.assertTrue(os.path.exists(swiezy), cel)
            self.assertEqual(self.wynik(w, cel)["usuniete"], 1, cel)

    def test_katalog_z_swiezym_plikiem_zostaje_w_calosci(self):
        self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/crs/sprawy/ekancelaria-bbb/stary.json", 90)
        nowy = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/crs/sprawy/ekancelaria-bbb/biezacy.json", 1)
        stary = self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/crs/sprawy/ekancelaria-bbb/stary.json")
        self.uruchom(True)
        self.assertTrue(os.path.exists(nowy))
        self.assertTrue(os.path.exists(stary))


class TranskryptyCli(BazaTestow):
    def profil(self, nazwa="konto@example.com"):
        self.plik(f"danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/{nazwa}/oauth-token", 200, "tajny")
        self.plik(f"danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/{nazwa}/.claude.json", 200, "{}")

    def test_usuwa_stare_transkrypty_i_puste_katalogi_ale_nie_token_ani_ustawienia(self):
        self.profil()
        stary = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/konto@example.com/projects/-sprawa-1/sesja.jsonl", 40)
        nowy = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/konto@example.com/projects/-sprawa-2/sesja.jsonl", 2)
        self.uruchom(True)
        self.assertFalse(os.path.exists(stary))
        self.assertFalse(os.path.isdir(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/konto@example.com/projects/-sprawa-1")))
        self.assertTrue(os.path.exists(nowy))
        self.assertTrue(os.path.exists(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/konto@example.com/oauth-token")))
        self.assertTrue(os.path.exists(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/konto@example.com/.claude.json")))
        self.assertTrue(os.path.isdir(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/konto@example.com/projects")))

    def test_katalog_bez_oauth_token_nie_jest_profilem(self):
        stary = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/etap3b/projects/x/sesja.jsonl", 90)
        self.uruchom(True)
        self.assertTrue(os.path.exists(stary))


class DziennikiICzcionki(BazaTestow):
    def test_dzienniki_caddy_90_dni_a_aktywny_plik_nigdy(self):
        katalog = "danaco-server/danaco-services/logs/danaco-e-kancelaria/production/caddy"
        aktywny = self.plik(f"{katalog}/e-kancelaria.access.log", 200)
        stary = self.plik(f"{katalog}/e-kancelaria.access-2026-06-01T10-00-00.000-size.log.gz", 91)
        nowy = self.plik(f"{katalog}/e-kancelaria.access-2026-09-01T10-00-00.000-size.log.gz", 89)
        obcy = self.plik(f"{katalog}/inny-dziennik.log", 200)
        self.uruchom(True)
        self.assertTrue(os.path.exists(aktywny))
        self.assertFalse(os.path.exists(stary))
        self.assertTrue(os.path.exists(nowy))
        self.assertTrue(os.path.exists(obcy))

    def test_dzienniki_nie_podlegaja_okresowi_trescii(self):
        katalog = "danaco-server/danaco-services/logs/danaco-e-kancelaria/production/caddy"
        plik = self.plik(f"{katalog}/e-kancelaria.access-2026-09-01T10-00-00.000-size.log.gz", 40)
        self.uruchom(True, dni=30, dni_dzienniki=90)
        self.assertTrue(os.path.exists(plik))

    def test_pdf_po_30_dniach(self):
        stary = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/witryna/dokumenty-pdf/id-raport-abc.pdf", 31)
        nowy = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/witryna/dokumenty-pdf/id-pismo-def.pdf", 3)
        self.uruchom(True)
        self.assertFalse(os.path.exists(stary))
        self.assertTrue(os.path.exists(nowy))

    def test_pdf_w_katalogach_spraw_i_znaczniki_usuniecia_po_30_dniach(self):
        katalog = "danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/witryna/dokumenty-pdf"
        stary = self.plik(f"{katalog}/0d3b1c7e-1111-4222-8333-444455556666/raport-abc.pdf", 31)
        nowy = self.plik(f"{katalog}/9a8b7c6d-1111-4222-8333-444455556666/pismo-def.pdf", 3)
        znacznik = self.plik(f"{katalog}/.usuniete/0d3b1c7e-1111-4222-8333-444455556666", 40)
        w = self.uruchom(True)
        self.assertFalse(os.path.exists(stary))
        self.assertFalse(os.path.exists(os.path.dirname(stary)))
        self.assertFalse(os.path.exists(znacznik))
        self.assertTrue(os.path.exists(nowy))
        self.assertEqual(self.wynik(w, "dokumenty_pdf")["usuniete"], 2)


class Bezpieczenstwo(BazaTestow):
    def test_dowiazania_symboliczne_sa_pomijane_a_cel_dowiazania_nietykany(self):
        poza = self.plik("poza/wazny.txt", 500)
        katalog = self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki")
        os.makedirs(katalog)
        os.symlink(poza, os.path.join(katalog, "dowiazanie.json"))
        os.symlink(os.path.dirname(poza), self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/crs-link"))
        self.uruchom(True)
        self.assertTrue(os.path.exists(poza))
        self.assertTrue(os.path.islink(os.path.join(katalog, "dowiazanie.json")))

    def test_katalog_celu_bedacy_dowiazaniem_nie_jest_przetwarzany(self):
        poza = self.plik("poza/wynik.json", 500)
        os.makedirs(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine"), exist_ok=True)
        os.symlink(os.path.dirname(poza), self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki"))
        self.uruchom(True)
        self.assertTrue(os.path.exists(poza))

    def test_wpis_wskazujacy_poza_katalog_celu_nie_jest_usuwany(self):
        # Dowiązanie w ścieżce katalogu nadrzędnego: wpis po rozwinięciu leży poza celem.
        poza = self.plik("poza/dokumenty-pdf/stary.pdf", 500)
        os.makedirs(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data"), exist_ok=True)
        os.symlink(self.sc("poza"), self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/witryna"))
        self.uruchom(True)
        self.assertTrue(os.path.exists(poza))
        self.assertTrue(r.w_katalogu(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/x"), os.path.realpath(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine"))))
        self.assertFalse(r.w_katalogu(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine-inny/x"), os.path.realpath(self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine"))))

    def test_brak_katalogow_celu_nie_jest_bledem(self):
        w = self.uruchom(True)
        self.assertTrue(all(x["kandydaci"] == 0 and not x["bledy"] for x in w))

    def test_drugi_przebieg_nie_ma_nic_do_zrobienia(self):
        self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki/a.json", 99)
        self.uruchom(True)
        self.assertEqual(self.wynik(self.uruchom(True), "wyniki_engine")["kandydaci"], 0)

    def test_blad_uprawnien_jest_raportowany_i_nie_przerywa_pozostalych(self):
        if os.geteuid() == 0:
            self.skipTest("root omija uprawnienia katalogu")
        zablokowany = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki/a.json", 99)
        os.chmod(os.path.dirname(zablokowany), 0o500)
        self.addCleanup(os.chmod, os.path.dirname(zablokowany), 0o700)
        inny = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/witryna/dokumenty-pdf/x.pdf", 99)
        w = self.uruchom(True)
        self.assertTrue(self.wynik(w, "wyniki_engine")["bledy"])
        self.assertFalse(os.path.exists(inny))


class WierszPolecen(BazaTestow):
    def test_domyslnie_tryb_probny_i_kod_zero(self):
        stary = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki/a.json", 99, teraz=time.time())
        out = StringIO()
        with redirect_stdout(out):
            kod = r.main(["--json", "--fs", self.fs])
        self.assertEqual(kod, 0)
        wynik = json.loads(out.getvalue())
        self.assertEqual(wynik["tryb"], "proba")
        self.assertTrue(os.path.exists(stary))
        self.assertEqual(self.wynik(wynik["wyniki"], "wyniki_engine")["kandydaci"], 1)

    def test_wykonaj_usuwa_i_wypisuje_podsumowanie(self):
        stary = self.plik("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki/a.json", 99, teraz=time.time())
        out = StringIO()
        with redirect_stdout(out):
            kod = r.main(["--wykonaj", "--fs", self.fs])
        self.assertEqual(kod, 0)
        self.assertFalse(os.path.exists(stary))
        self.assertIn("[wyniki_engine] kandydaci=1 usuniete=1", out.getvalue())

    def test_niedostepny_katalog_celu_daje_kod_1(self):
        if os.geteuid() == 0:
            self.skipTest("root omija uprawnienia katalogu")
        katalog = self.sc("danaco-server/danaco-projects/danaco-e-kancelaria/environments/production/data/engine/wyniki")
        os.makedirs(katalog)
        os.chmod(katalog, 0)
        self.addCleanup(os.chmod, katalog, 0o700)
        with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
            self.assertEqual(r.main(["--fs", self.fs]), 1)

    def test_nieprawidlowy_okres(self):
        self.assertEqual(r.main(["--dni", "0"]), 2)

    def test_okres_krotszy_niz_7_dni_jest_odrzucony(self):
        with redirect_stderr(StringIO()):
            self.assertEqual(r.main(["--dni", "6", "--wykonaj", "--fs", self.fs]), 2)
            self.assertEqual(r.main(["--dni-dzienniki", "6", "--wykonaj", "--fs", self.fs]), 2)
        with redirect_stdout(StringIO()):
            self.assertEqual(r.main(["--dni", "7", "--fs", self.fs]), 0)

    def test_okresy_domyslne_zgodne_z_polityka_prywatnosci(self):
        self.assertEqual((r.DNI_TRESC, r.DNI_DZIENNIKI), (30, 90))


if __name__ == "__main__":
    unittest.main()
