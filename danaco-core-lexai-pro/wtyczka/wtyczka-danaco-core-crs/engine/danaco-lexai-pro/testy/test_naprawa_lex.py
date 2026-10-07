# -*- coding: utf-8 -*-
"""Testy regresyjne KLASTER LEX — wiernosc_cytatu (Gate 8).

W-lex-1: jedna sygnatura ma WIELE orzeczen z roznymi tezami (w bazie 124 grupy
duplikatow sygnatur, 105 z roznymi tezami). Wczesniej fetchone() bralo pierwszy
wiersz -> falszywy NACIAGANY wobec innego orzeczenia ORAZ przepuszczenie cytatu
naciaganego, ktory trafial w inna teze tej samej sygnatury. Naprawa: MAX cosinus
po WSZYSTKICH wierszach sygnatury + flaga niejednoznacznosc=True.

W-lex-2: istnienie sygnatury sprawdzane PRZED warstwa semantyczna — sygnatura
spoza bazy = NIE_ZNALEZIONO niezaleznie od stanu LSA (Gate 8 nie przepuszcza
na zdegradowanej bazie bez wektorow).

Test buduje syntetyczna baze (orzeczenia + semantyka_wektory) i mockuje
_sem.wektor_zapytania, by izolowac dokladnie logike selekcji MAX/kolejnosci
bramek — niezaleznie od tego, ktore sygnatury sa zduplikowane w realnym lex.db.
"""
import sqlite3
import sys
from pathlib import Path

import numpy as np
import pytest

_LEX = Path(__file__).resolve().parent.parent.parent / "danaco-lex"
sys.path.insert(0, str(_LEX))

import lex_query  # noqa: E402
from lex_query import LexNavigator  # noqa: E402


def _vec(*vals):
    return np.array(vals, dtype=np.float32).tobytes()


@pytest.fixture
def nav_syn(tmp_path, monkeypatch):
    """Nawigator nad mala syntetyczna baza z DWOMA orzeczeniami tej samej
    sygnatury 'I CSK 1/20' o roznych tezach/wektorach + jednym osobnym."""
    db = tmp_path / "lex_syn.db"
    con = sqlite3.connect(str(db))
    con.executescript(
        """
        CREATE TABLE orzeczenia (id INTEGER PRIMARY KEY, sygnatura TEXT,
                                 data_wyroku TEXT, lex_nr TEXT, teza TEXT);
        CREATE TABLE semantyka_wektory (typ TEXT, ref_id INTEGER, vec BLOB);
        """
    )
    # dwa orzeczenia tej samej sygnatury, rozne tezy -> rozne wektory
    con.execute("INSERT INTO orzeczenia VALUES (1,'I CSK 1/20','2020-01-01','LEX-A','teza A')")
    con.execute("INSERT INTO orzeczenia VALUES (2,'I CSK 1/20','2020-02-02','LEX-B','teza B')")
    con.execute("INSERT INTO orzeczenia VALUES (3,'II AKa 9/19','2019-03-03','LEX-C','teza C')")
    # wektor wiersza 1 prostopadly do zapytania (sim~0), wiersza 2 zgodny (sim~1)
    con.execute("INSERT INTO semantyka_wektory VALUES ('orzeczenie',1,?)", (_vec(0.0, 1.0),))
    con.execute("INSERT INTO semantyka_wektory VALUES ('orzeczenie',2,?)", (_vec(1.0, 0.0),))
    con.execute("INSERT INTO semantyka_wektory VALUES ('orzeczenie',3,?)", (_vec(1.0, 0.0),))
    con.commit()
    con.close()

    nav = LexNavigator(str(db))
    # _ma_semantyke wykrywa tabele semantyka_wektory? Nie — szuka 'semantyka_wektory'
    # w sqlite_master jako warunek; ustawiamy jawnie dla determinizmu.
    nav._ma_semantyke = True
    # zapytanie wskazuje kierunek (1,0) => zgodne z wierszem 2 (sim=1), nie z 1 (sim=0)
    monkeypatch.setattr(lex_query._sem, "wektor_zapytania",
                        lambda con, fraza: np.array([1.0, 0.0], dtype=np.float32))
    yield nav
    nav.close()


def test_w_lex_1_max_po_wszystkich_wierszach_sygnatury(nav_syn):
    """Pierwszy wiersz sygnatury daje sim~0 (NACIAGANY), drugi sim~1 (WIERNY).
    Naprawa ma wybrac MAX -> WIERNY, a nie pierwszy wiersz (fetchone)."""
    r = nav_syn.wiernosc_cytatu("dowolna teza pisma", "I CSK 1/20")
    assert r["status"] == "WIERNY", r
    assert r["podobienstwo"] >= 0.99, r
    # MAX wskazal wiersz 2 (LEX-B), nie wiersz 1 (LEX-A)
    assert r["lex_nr"] == "LEX-B", r
    assert r["orzeczen_dopasowanych"] == 2 and r["orzeczen_ocenionych"] == 2, r


def test_w_lex_1_flaga_niejednoznacznosci(nav_syn):
    """Sygnatura z >1 orzeczeniem niesie ostrzezenie niejednoznacznosc=True."""
    r = nav_syn.wiernosc_cytatu("dowolna teza pisma", "I CSK 1/20")
    assert r.get("niejednoznacznosc") is True, r
    # sygnatura jednoznaczna (1 orzeczenie) NIE ma flagi
    r1 = nav_syn.wiernosc_cytatu("dowolna teza pisma", "II AKa 9/19")
    assert "niejednoznacznosc" not in r1, r1


def test_w_lex_2_nieistniejaca_sygnatura_przed_semantyka(nav_syn):
    """Sygnatura spoza bazy = NIE_ZNALEZIONO (Gate 8 BLOK), niezaleznie od LSA."""
    r = nav_syn.wiernosc_cytatu("dowolna teza pisma", "XXX 999/99")
    assert r["status"] == "NIE_ZNALEZIONO", r
    assert r["podobienstwo"] is None, r


def test_w_lex_2_nie_znaleziono_wygrywa_z_brakiem_semantyki(nav_syn):
    """Nawet gdy baza nie ma warstwy semantycznej, brak sygnatury daje
    NIE_ZNALEZIONO (sprawdzane PRZED bramka semantyki), nie BRAK_SEMANTYKI."""
    nav_syn._ma_semantyke = False
    r = nav_syn.wiernosc_cytatu("dowolna teza pisma", "XXX 999/99")
    assert r["status"] == "NIE_ZNALEZIONO", r
    # istniejaca sygnatura przy braku semantyki -> BRAK_SEMANTYKI (nie pozorny PASS)
    r2 = nav_syn.wiernosc_cytatu("dowolna teza pisma", "I CSK 1/20")
    assert r2["status"] == "BRAK_SEMANTYKI", r2
