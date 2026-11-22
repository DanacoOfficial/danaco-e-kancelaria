# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy wyslij_poczte: naglowek Reply-To z adresu nadawcy formularza (BACK-12)."""

import unittest
from unittest import mock

from test_server import S


def _wyslij(dane):
    wyslane = []
    with mock.patch.object(S, "POCZTA_SMTP_HASLO", "haslo"), \
            mock.patch.object(S.os.path, "isfile", return_value=False), \
            mock.patch.object(S, "_wyslij_smtp", side_effect=lambda cialo: wyslane.append(cialo) or {"ok": True}):
        wynik = S.wyslij_poczte(dane)
    return wynik, (wyslane[0] if wyslane else "")


class TestReplyTo(unittest.TestCase):
    def test_poprawny_adres_dodaje_naglowek(self):
        wynik, cialo = _wyslij({"formularz": "kontakt-b2b", "temat": "t", "pola": {"a": "b"}, "reply_to": "jan@firma.pl"})
        self.assertTrue(wynik["ok"])
        self.assertIn("\nReply-To: jan@firma.pl\n", cialo)

    def test_adres_z_nowa_linia_jest_pomijany(self):
        for zly in ("jan@firma.pl\nBcc: x@y.pl", "jan@firma.pl\r\nBcc: x@y.pl", "bez-malpy", "a@" + "b" * 260 + ".pl", "", None, 5):
            wynik, cialo = _wyslij({"formularz": "f", "temat": "t", "pola": {"a": "b"}, "reply_to": zly})
            self.assertTrue(wynik["ok"])
            self.assertNotIn("Reply-To", cialo, zly)
            self.assertNotIn("Bcc:", cialo)

    def test_bez_reply_to_naglowka_nie_ma(self):
        _, cialo = _wyslij({"formularz": "f", "temat": "t", "pola": {"a": "b"}})
        self.assertNotIn("Reply-To", cialo)


if __name__ == "__main__":
    unittest.main()
