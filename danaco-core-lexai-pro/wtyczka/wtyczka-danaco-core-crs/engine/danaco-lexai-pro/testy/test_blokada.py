# -*- coding: utf-8 -*-
"""Testy wspólnej blokady plikowej danaco_wspolne/blokada.py (faza 1 to-be §7.1/§8.1):
protokół O_CREAT|O_EXCL, przejmowanie osieroconych blokad, retry z backoffem
i jitterem, integralność sekcji read-modify-write pod konkurencją wątków i procesów."""
import json
import os
import time
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Process

import pytest

from danaco_wspolne.blokada import BlokadaPliku, BlokadaZajeta, sciezka_blokady


# ── protokół podstawowy ──────────────────────────────────────────────────────

def test_zajmij_i_zwolnij(tmp_path):
    plik = tmp_path / "stan.json"
    with BlokadaPliku(plik) as b:
        assert b.lock.exists()
        assert b.lock == sciezka_blokady(plik)
        # plik blokady niesie pid (diagnostyka osieroconych blokad)
        assert str(os.getpid()) in b.lock.read_text(encoding="utf-8")
    assert not b.lock.exists(), "blokada nie została zwolniona po wyjściu z with"


def test_druga_blokada_czeka_i_dostaje_odmowe(tmp_path):
    plik = tmp_path / "stan.json"
    with BlokadaPliku(plik):
        druga = BlokadaPliku(plik, timeout_s=0.05, proby=2, backoff_start_s=0.01)
        assert druga.zajmij() is False, "druga blokada nie może wejść w zajętą sekcję"
        with pytest.raises(BlokadaZajeta):
            with BlokadaPliku(plik, timeout_s=0.05, proby=2, backoff_start_s=0.01):
                pass


def test_przejecie_osieroconej_blokady(tmp_path):
    plik = tmp_path / "stan.json"
    lock = sciezka_blokady(plik)
    lock.write_text("999999 2026-01-01T00:00:00", encoding="utf-8")
    stary = time.time() - 120
    os.utime(lock, (stary, stary))   # blokada „po procesie, który padł"
    with BlokadaPliku(plik, timeout_s=1.0, stale_s=30.0) as b:
        assert b.lock.exists()
        # przejęta blokada należy do nas — wpis z naszym pid
        assert str(os.getpid()) in b.lock.read_text(encoding="utf-8")
    assert not lock.exists()


def test_swieza_blokada_nie_jest_przejmowana(tmp_path):
    plik = tmp_path / "stan.json"
    lock = sciezka_blokady(plik)
    lock.write_text("123 teraz", encoding="utf-8")   # świeży mtime — żywy właściciel
    b = BlokadaPliku(plik, timeout_s=0.05, stale_s=30.0, proby=1)
    assert b.zajmij() is False
    assert lock.read_text(encoding="utf-8") == "123 teraz", "cudza blokada naruszona"


# ── retry z wykładniczym backoffem ───────────────────────────────────────────

def test_backoff_rozklada_proby_w_czasie(tmp_path):
    """3 rundy z backoffem 0,1 s → 0,2 s: łączny czas ≥ suma minimalnych pauz
    (jitter to 50–100% odstępu), a po zwolnieniu blokady kolejna próba wchodzi."""
    plik = tmp_path / "stan.json"
    with BlokadaPliku(plik):
        b = BlokadaPliku(plik, timeout_s=0.02, proby=3, backoff_start_s=0.1)
        t0 = time.monotonic()
        assert b.zajmij() is False
        czas = time.monotonic() - t0
        # 2 pauzy między 3 rundami: min 0,1*0,5 + 0,2*0,5 = 0,15 s (+ 3×timeout rundy)
        assert czas >= 0.15, f"backoff nie rozłożył prób w czasie ({czas:.3f}s)"
    # blokada zwolniona — teraz zdobycie od ręki
    with BlokadaPliku(plik, timeout_s=0.2, proby=1):
        pass


def test_backoff_ma_sufit(tmp_path):
    b = BlokadaPliku(tmp_path / "x", proby=10, backoff_start_s=0.5, backoff_max_s=2.0)
    assert b.backoff_max_s == 2.0 and b.proby == 10


# ── konkurencja: wątki i procesy (sekcja read-modify-write) ──────────────────

def _inkrementuj(plik, blokada_kwargs, ile):
    for _ in range(ile):
        with BlokadaPliku(plik, **blokada_kwargs):
            stan = json.loads(plik.read_text(encoding="utf-8"))
            stan["licznik"] += 1
            plik.write_text(json.dumps(stan), encoding="utf-8")


def test_konkurencja_watkow_nie_gubi_zapisow(tmp_path):
    plik = tmp_path / "licznik.json"
    plik.write_text(json.dumps({"licznik": 0}), encoding="utf-8")
    kw = {"timeout_s": 5.0, "backoff_start_s": 0.05}
    with ThreadPoolExecutor(max_workers=2) as pula:
        f1 = pula.submit(_inkrementuj, plik, kw, 25)
        f2 = pula.submit(_inkrementuj, plik, kw, 25)
        f1.result(timeout=30); f2.result(timeout=30)
    assert json.loads(plik.read_text(encoding="utf-8"))["licznik"] == 50, \
        "lost update — sekcja read-modify-write nie była wyłączna"


def _proces_inkrementuje(sciezka_str, ile):
    from pathlib import Path
    _inkrementuj(Path(sciezka_str), {"timeout_s": 5.0, "backoff_start_s": 0.05}, ile)


def test_konkurencja_procesow_nie_gubi_zapisow(tmp_path):
    plik = tmp_path / "licznik.json"
    plik.write_text(json.dumps({"licznik": 0}), encoding="utf-8")
    procesy = [Process(target=_proces_inkrementuje, args=(str(plik), 15))
               for _ in range(2)]
    for p in procesy:
        p.start()
    for p in procesy:
        p.join(timeout=60)
        assert p.exitcode == 0
    assert json.loads(plik.read_text(encoding="utf-8"))["licznik"] == 30


# ── poprawka B1: atomowe przejęcie osieroconej blokady + własność tokenu ─────

def _przejmij_w_wyscigu(plik, bariera):
    b = BlokadaPliku(plik, timeout_s=1.0, stale_s=30.0, proby=1)
    bariera.wait()
    return b, b.zajmij()


def test_wyscig_przejecia_osieroconej_tylko_jeden_wchodzi(tmp_path):
    """Poprawka B1: sekwencja stat→unlink→O_EXCL pozwalała dwóm konkurentom
    wejść naraz (drugi unlink kasował świeżą blokadę pierwszego); przejęcie
    przez os.replace na unikalną nazwę dopuszcza dokładnie jednego zwycięzcę."""
    from threading import Barrier
    plik = tmp_path / "stan.json"
    lock = sciezka_blokady(plik)
    lock.write_text("999999 deadbeef 2026-01-01T00:00:00", encoding="utf-8")
    stary = time.time() - 120
    os.utime(lock, (stary, stary))            # blokada osierocona
    bariera = Barrier(4)
    with ThreadPoolExecutor(max_workers=4) as pula:
        wyniki = [f.result(timeout=30)
                  for f in [pula.submit(_przejmij_w_wyscigu, plik, bariera)
                            for _ in range(4)]]
    zwyciezcy = [b for b, ok in wyniki if ok]
    assert len(zwyciezcy) == 1, f"wyścig przejęcia wpuścił {len(zwyciezcy)} konkurentów"
    # po przejęciu nie zostają pliki tymczasowe `.przejecie-*`
    assert not list(tmp_path.glob("*.przejecie-*"))
    zwyciezcy[0].zwolnij()
    assert not lock.exists()


def test_zwolnij_nie_kasuje_przejetej_blokady(tmp_path):
    """W1-lite: zwolnij() kasuje plik blokady TYLKO gdy nadal zawiera nasz
    token — blokada przejęta w międzyczasie (po naszym osieroceniu) nie jest
    kasowana nowemu właścicielowi."""
    plik = tmp_path / "stan.json"
    b = BlokadaPliku(plik)
    assert b.zajmij()
    # symulacja przejęcia przez inny proces: cudzy token w pliku blokady
    b.lock.write_text("777 cudzy-token 2026-06-12T00:00:00", encoding="utf-8")
    b.zwolnij()
    assert b.lock.exists(), "skasowano cudzą (przejętą) blokadę"
    assert "cudzy-token" in b.lock.read_text(encoding="utf-8")
