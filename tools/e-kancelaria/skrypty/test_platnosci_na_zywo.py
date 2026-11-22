# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy pomocników skryptu test-platnosci-na-zywo.py (bez sieci, bez D1 i bez Stripe).

Uruchomienie: python3 -m unittest discover -s skrypty -p 'test_*.py'
"""
import importlib.util
import os
import re
import unittest
from unittest import mock

KATALOG = os.path.dirname(os.path.abspath(__file__))
KORZEN = os.path.join(KATALOG, "..", "..", "..", "apps", "e-kancelaria")  # tools/e-kancelaria/skrypty → apps/e-kancelaria

spec = importlib.util.spec_from_file_location("test_platnosci", os.path.join(KATALOG, "test-platnosci-na-zywo.py"))
T = importlib.util.module_from_spec(spec)
spec.loader.exec_module(T)


def zrodlo(*czesci):
    with open(os.path.join(KORZEN, *czesci), encoding="utf-8") as f:
        return f.read()


class Zgodnosc(unittest.TestCase):
    """Tabele cen i limitów skryptu muszą odpowiadać Workerowi (lib/oferta.ts i lib/produkty.ts)."""

    def test_ceny_pakietow_i_dokupien_jak_w_workerze(self):
        oferta = zrodlo("worker", "src", "lib", "oferta.ts")
        pakiety = dict(re.findall(r'^\s+"?([a-z-]+)"?: (\d+),$', oferta.split("CENY_PAKIETOW")[1].split("};")[0], re.M))
        self.assertEqual({k: v[0] for k, v in T.PAKIETY.items()}, {k: int(v) * 100 for k, v in pakiety.items()})
        dokupienia = dict(re.findall(r'^\s+"?([a-z-]+)"?: (\d+),$', oferta.split("CENY_DOKUPIEN")[1].split("};")[0], re.M))
        self.assertEqual(T.DOKUPIENIA, {k: int(v) * 100 for k, v in dokupienia.items()})

    def test_produkty_sprzedazy_jak_w_workerze(self):
        produkty = zrodlo("worker", "src", "lib", "produkty.ts")
        # Produkt to obiekt wprost albo opakowany w zVat({ … }) (cena netto z VAT, od 12.10.2026).
        obiekty = set(re.findall(r'^  "([a-z0-9-]+)": (?:zVat\()?\{$', produkty, re.M))
        self.assertEqual(set(T.NOWE) - set(T.KREDYTY_B2B), obiekty)
        for id_, ilosc in T.KREDYTY_B2B.items():
            self.assertEqual(T.NOWE[id_], "kredyty-b2b")
            self.assertRegex(produkty, rf'"{id_}": pakietKredytow\("{id_}", "[^"]+", [\d_]+, \{{ saldo: "kredyty", ilosc: {ilosc:_} \}}')
        def blok_produktu(id_):
            return re.split(rf'"{re.escape(id_)}": (?:zVat\()?\{{', produkty)[1].split("\n  }")[0]

        for id_, limit in T.LIMITY_ABONAMENTU.items():
            blok = blok_produktu(id_)
            oczekiwane = "null" if limit is None else str(limit)
            self.assertIn(f"limitMiesieczny: {oczekiwane}", blok, id_)
        for id_, (sesje, rundy) in T.LIMITY_LEXARENY.items():
            blok = blok_produktu(id_)
            self.assertIn(f"sesji: {sesje}, rund: {rundy}", blok, id_)

    def test_zgody_maja_postac_przyjmowana_przez_workera(self):
        z = T.zgody()
        for klucz in ("regulamin", "owu", "rodo", "zadanieSwiadczenia", "utrataOdstapienia"):
            self.assertIs(z[klucz], True)
        self.assertRegex(z["wersja"], r"^[a-z-]+:\d{4}-\d{2}-\d{2}(;[a-z-]+:\d{4}-\d{2}-\d{2}){0,9}$")

    def test_wszystkie_produkty_maja_rodzaj_i_oczekiwania(self):
        for id_ in T.WSZYSTKIE:
            p = T.Pozycja(id_)
            self.assertTrue(T.oczekiwana_poczta(p), id_)
            self.assertIsInstance(T.oczekiwane_pdf(p), list)


class Plan(unittest.TestCase):
    def test_dokupienia_po_pakietach_i_na_zyczenie(self):
        lista = ["lex-boost", "pro", "lexarena-solo", "rozbudowa-analizy"]
        self.assertEqual(T.plan_testu(lista, True), ["pro", "lexarena-solo", "lex-boost", "rozbudowa-analizy"])
        self.assertEqual(T.plan_testu(lista, False), ["pro", "lexarena-solo"])

    def test_wybor_produktow(self):
        a = T.parser().parse_args(["--produkty", "basic, lexarena-solo"])
        self.assertEqual(T.wybierz_produkty(a), ["basic", "lexarena-solo"])
        self.assertEqual(T.wybierz_produkty(T.parser().parse_args(["--wszystkie"])), T.WSZYSTKIE)
        with self.assertRaises(T.Blad):
            T.wybierz_produkty(T.parser().parse_args(["--produkty", "nie-ma"]))

    def test_poczta_i_pdf_zalezne_od_produktu(self):
        self.assertIn("konsultacja-klient", T.oczekiwana_poczta(T.Pozycja("konsultacja-ekspercka")))
        self.assertEqual(T.oczekiwane_pdf(T.Pozycja("basic")), ["raport"])
        self.assertEqual(T.oczekiwane_pdf(T.Pozycja("pro")), ["raport", "pismo"])
        self.assertEqual(T.oczekiwane_pdf(T.Pozycja("b2b-starter")), [])
        self.assertIn("wynik-gotowy", T.oczekiwana_poczta(T.Pozycja("analiza-vip")))
        self.assertNotIn("wynik-gotowy", T.oczekiwana_poczta(T.Pozycja("lexarena-solo")))

    def test_tryb_sucha_nie_wymaga_sieci_ani_adresu(self):
        with mock.patch("builtins.print"), mock.patch.object(T, "zadanie", side_effect=AssertionError("sieć")):
            self.assertEqual(T.main(["--tryb-sucha", "--wszystkie"]), 0)

    def test_brak_adresu_lub_produktow_to_blad_uzycia(self):
        with mock.patch("builtins.print"):
            self.assertEqual(T.main(["--produkty", "basic"]), 2)
            self.assertEqual(T.main(["--email", "a@example.com"]), 2)


class Bezpieczenstwo(unittest.TestCase):
    def test_d1_przyjmuje_tylko_select(self):
        for sql in ("DELETE FROM cases", "update cases set status='x'", "SELECT 1; DROP TABLE cases", "DROP TABLE cases"):
            with self.assertRaises(T.Blad, msg=sql):
                T.d1(sql)

    def test_lista_sql_odrzuca_znaki_specjalne(self):
        self.assertEqual(T.lista_sql(["abc-1", "x'; DROP TABLE cases;--"]), "'abc-1','xDROPTABLEcases--'")
        self.assertEqual(T.lista_sql([]), "''")

    def test_sekrety_nie_trafiaja_do_komunikatow_bledow(self):
        with mock.patch.object(T.subprocess, "run", return_value=mock.Mock(returncode=1, stdout="", stderr="odmowa")):
            with mock.patch("builtins.open", side_effect=PermissionError):
                with self.assertRaises(T.Blad) as e:
                    T.wczytaj_env("/etc/danaco/secrets/e-kancelaria-app/ekancelaria.env")
        self.assertNotIn("sk_live", str(e.exception))

    def test_env_wczytywany_bez_wypisywania(self):
        tresc = 'STRIPE_SECRET_KEY="sk_test_x"\n# komentarz\nWORKER_SECRET=abc\n'
        with mock.patch.object(T, "czytaj_plik_srodowiska", return_value=tresc):
            self.assertEqual(T.wczytaj_env(), {"STRIPE_SECRET_KEY": "sk_test_x", "WORKER_SECRET": "abc"})


class FalszywyStripe:
    def __init__(self, sesja):
        self.sesja = sesja

    def odczyt(self, sciezka, **parametry):
        return self.sesja


class Zwroty(unittest.TestCase):
    def test_platnosc_sesji_jednorazowej_i_subskrypcji(self):
        self.assertEqual(T.platnosc_sesji(FalszywyStripe({"payment_intent": "pi_1"}), "cs_1"), {"payment_intent": "pi_1"})
        self.assertEqual(T.platnosc_sesji(FalszywyStripe({"payment_intent": None, "invoice": {"payment_intent": "pi_2"}}), "cs_2"), {"payment_intent": "pi_2"})
        self.assertEqual(T.platnosc_sesji(FalszywyStripe({"invoice": {"charge": "ch_3"}}), "cs_3"), {"charge": "ch_3"})
        with self.assertRaises(T.Blad):
            T.platnosc_sesji(FalszywyStripe({"payment_intent": None, "invoice": None}), "cs_4")

    def test_bez_flagi_zwrot_nie_jest_wywolywany(self):
        a = T.parser().parse_args(["--email", "a@example.com", "--produkty", "basic"])
        a.lista = ["basic"]
        test = T.Test(a, {"STRIPE_SECRET_KEY": "sk_test", "WORKER_SECRET": "x"})
        with mock.patch.object(test, "zwroty") as zwroty, mock.patch.object(test, "kontrola_srodowiska", return_value=True), \
                mock.patch.object(test, "utworz", side_effect=lambda p, r=None: setattr(p, "link", "https://pay.test/x")), \
                mock.patch.object(test, "czekaj_na_platnosci"), mock.patch.object(test, "sprawdz"), mock.patch.object(test, "log"):
            test.uruchom()
        zwroty.assert_not_called()


class Kasa(unittest.TestCase):
    def test_produkty_bez_ceny_na_stronie_jak_w_workerze(self):
        """Kontrola środowiska nie zgłasza błędu dla produktu, którego cena celowo nie jest podana (cenaGr: null)."""
        produkty = zrodlo("worker", "src", "lib", "produkty.ts")
        bez_ceny = set(re.findall(r'"([a-z0-9-]+)": \{[^{}]*?cenaGr: null', produkty, re.S))
        self.assertEqual(T.BEZ_CENY_NA_STRONIE, bez_ceny)

    def test_kasa_pakietu_dostaje_token_sprawy(self):
        """Kasa witryny (CheckoutSchema) wymaga accessToken sprawy; bez niego odpowiada 400 i test nie dochodzi do Stripe."""
        a = T.parser().parse_args(["--email", "a@example.com", "--produkty", "basic"])
        a.lista = ["basic"]
        test = T.Test(a, {"STRIPE_SECRET_KEY": "sk_test", "WORKER_SECRET": "x"})
        wyslane = []

        def zadanie(adres, metoda="GET", dane=None, naglowki=None, sekunda=60):
            wyslane.append((adres, dane))
            if adres.endswith("/cases"):
                return 200, {"caseId": "c1", "accessToken": "f" * 64}
            return 200, {"url": "https://checkout.stripe.com/c/pay/cs_test"}

        with mock.patch.object(T, "zadanie", side_effect=zadanie):
            test.utworz(test.pozycje[0])
        kasa = [d for adres, d in wyslane if adres.endswith("/api/stripe/checkout")]
        self.assertEqual(kasa[0]["accessToken"], "f" * 64)
        self.assertEqual(kasa[0]["amount"], 14_900)
        self.assertEqual(test.pozycje[0].link, "https://checkout.stripe.com/c/pay/cs_test")


if __name__ == "__main__":
    unittest.main()
