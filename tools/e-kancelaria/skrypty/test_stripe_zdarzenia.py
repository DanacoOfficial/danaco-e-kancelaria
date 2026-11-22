# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy skryptu stripe-dodaj-zdarzenia-webhooka.py (bez sieci)."""
import importlib.util
import os
import unittest
from unittest import mock

KATALOG = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("zdarzenia", os.path.join(KATALOG, "stripe-dodaj-zdarzenia-webhooka.py"))
Z = importlib.util.module_from_spec(spec)
spec.loader.exec_module(Z)

PUNKT = {"id": "we_1", "url": Z.ADRES_PUNKTU, "status": "enabled",
         "enabled_events": ["checkout.session.completed", "charge.refunded", "charge.dispute.created", "charge.dispute.closed",
                            "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed"]}


class Brakujace(unittest.TestCase):
    def test_lista_potrzebnych_zawiera_zdarzenia_abonamentow_i_zakupu(self):
        for z in ("invoice.paid", "invoice.payment_failed", "customer.subscription.updated", "customer.subscription.deleted",
                  "checkout.session.completed", "charge.refunded"):
            self.assertIn(z, Z.POTRZEBNE)

    def test_lista_zgodna_ze_zdarzeniami_stripe_obslugiwanymi_przez_workera(self):
        """Brak checkout.session.expired: porzucona kasa nie zwalniała od razu rezerwacji adresu (Worker obsługuje zdarzenie)."""
        import re
        with open(os.path.join(KATALOG, "..", "..", "..", "apps", "e-kancelaria", "worker", "src", "routes", "webhook.ts"), encoding="utf-8") as f:
            zrodlo = f.read()
        blok = re.search(r"const OBSLUGIWANE = new Set\(\[(.*?)\]\);", zrodlo, re.S).group(1)
        stripe = {z for z in re.findall(r'"([a-z_.]+)"', blok) if not z.startswith("ekancelaria.")}
        self.assertEqual(stripe, set(Z.POTRZEBNE))

    def test_brakujace_i_gwiazdka(self):
        self.assertEqual(Z.brakujace(PUNKT["enabled_events"]),
                         ["checkout.session.expired", "invoice.paid", "invoice.payment_failed", "customer.subscription.updated", "customer.subscription.deleted"])
        self.assertEqual(Z.brakujace(["*"]), [])
        self.assertEqual(Z.brakujace(Z.POTRZEBNE), [])


class Przebieg(unittest.TestCase):
    def uruchom(self, argv):
        wywolania = []

        def stripe(klucz, sciezka, metoda="GET", dane=None):
            wywolania.append((metoda, sciezka, dane))
            if sciezka.startswith("webhook_endpoints?"):
                return {"data": [PUNKT]}
            if metoda == "POST":
                return {}
            return {**PUNKT, "enabled_events": list(PUNKT["enabled_events"]) + [e for e in Z.POTRZEBNE if e not in PUNKT["enabled_events"]]}
        with mock.patch.object(Z, "klucz_stripe", return_value="sk_test"), mock.patch.object(Z, "stripe", side_effect=stripe), mock.patch("builtins.print"):
            return Z.main(argv), wywolania

    def test_podglad_nie_zmienia_stripe(self):
        kod, wywolania = self.uruchom([])
        self.assertEqual(kod, 0)
        self.assertEqual([w[0] for w in wywolania], ["GET"])

    def test_wykonaj_dopisuje_brakujace_i_niczego_nie_usuwa(self):
        kod, wywolania = self.uruchom(["--wykonaj"])
        self.assertEqual(kod, 0)
        zapis = [w for w in wywolania if w[0] == "POST"]
        self.assertEqual(len(zapis), 1)
        wyslane = zapis[0][2]["enabled_events[]"]
        self.assertTrue(set(PUNKT["enabled_events"]) <= set(wyslane))
        self.assertTrue(set(Z.POTRZEBNE) <= set(wyslane))


if __name__ == "__main__":
    unittest.main()
