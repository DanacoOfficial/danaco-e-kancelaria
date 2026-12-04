# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Pełna baza Danaco LEX zamiast wbudowanej mini-bazy (e-kancelaria, 07.10.2026).

Zastępuje testy R0 (separacja archiwów bazy_publiczne/bazy_chronione) i S1
(układ katalogów SA/karne mini-bazy) — tych baz we wtyczce już nie ma.
Testy oznaczone `na_zywo` pytają proxy lex-baza-prawa (127.0.0.1:8013).
"""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from danaco_audit.walidatory_lex import waliduj_orzecznictwo, waliduj_przepisy  # noqa: E402
from danaco_lex.navigator import LexNavigator, LexNiedostepny, _KlientMcp  # noqa: E402

KORZEN = Path(__file__).resolve().parents[2]


class FakeIdx:
    def __init__(self, dane):
        self.dane = dane

    def load(self, nazwa):
        return self.dane.get(nazwa)


def _nav_martwy():
    return LexNavigator(klient=_KlientMcp(url="http://127.0.0.1:1/mcp", limit_s=2))


def test_brak_mini_bazy_we_wtyczce():
    assert not (KORZEN / "danaco-tools" / "danaco-lex").exists()
    assert not list(KORZEN.glob("*.tar.gz"))


def test_niedostepna_baza_bez_zapasu():
    nav = _nav_martwy()
    assert nav.status_baz()["tryb"] == "brak_baz"
    with pytest.raises(LexNiedostepny):
        nav.pokaz_artykul("KC", "415")


def test_walidatory_blokuja_przy_niedostepnej_bazie():
    nav = _nav_martwy()
    idx = FakeIdx({"wzmocnienia": {"lista": [{"typ": "orzeczenie", "sygnatura": "III CZP 57/04"}]},
                   "subsumpcje": {"lista": [{"norma_prawna": "art. 505 k.p.c."}]}})
    assert [p["severity"] for p in waliduj_orzecznictwo(idx, nav)] == ["BLOK"]
    assert [p["severity"] for p in waliduj_przepisy(idx, nav)] == ["BLOK"]


@pytest.fixture(scope="module")
def nav():
    n = LexNavigator()
    if n.status_baz()["tryb"] != "pelny":
        pytest.skip("proxy lex-baza-prawa nie odpowiada")
    return n


def test_na_zywo_artykul(nav):
    tekst = nav.pokaz_artykul("KPC", "505 § 1")
    assert "Od nakazu zapłaty pozwany może wnieść sprzeciw" in tekst
    assert nav.trace_zawiera("pokaz_artykul", "KPC:505")


def test_na_zywo_nieistniejacy_artykul(nav):
    assert "nie znaleziono" in nav.pokaz_artykul("KPC", "99999").lower()


def test_na_zywo_wzmocnij_preferuje_sn(nav):
    wzm = nav.wzmocnij("art. 505 k.p.c.", max_orzeczen=3, max_linii=0)
    assert len(wzm) == 3
    assert all(w["typ"] == "orzeczenie" and w["status"] == "aktualna" for w in wzm)
    assert wzm[0]["sad"] == "Sąd Najwyższy"
    assert nav.trace_zawiera("wzmocnij.orzeczenie", wzm[0]["sygnatura"])


def test_na_zywo_walidator_sygnatur(nav):
    idx = FakeIdx({"wzmocnienia": {"lista": [
        {"typ": "orzeczenie", "sygnatura": "III CZP 57/04",
         "teza": "Nakaz zapłaty traci moc jedynie w części zaskarżonej sprzeciwem."},
        {"typ": "orzeczenie", "sygnatura": "I CSK 999/99"},
    ]}})
    problemy = waliduj_orzecznictwo(idx, nav)
    assert [(p["kod"], p["sygnatura"], p["severity"]) for p in problemy] == [("NOT_FOUND", "I CSK 999/99", "OSTRZ")]


def test_na_zywo_walidator_przepisow(nav):
    idx = FakeIdx({"subsumpcje": {"lista": [{"norma_prawna": "art. 505 § 1 k.p.c."},
                                             {"norma_prawna": "art. 99999 k.c."}]}})
    problemy = waliduj_przepisy(idx, nav)
    assert [(p["kod"], p["norma"]) for p in problemy] == [("NORMA_NOT_FOUND", "art. 99999 k.c.")]
