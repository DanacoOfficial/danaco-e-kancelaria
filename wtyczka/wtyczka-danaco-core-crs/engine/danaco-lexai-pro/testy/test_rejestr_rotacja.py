# -*- coding: utf-8 -*-
"""
Rotacja dziennika `.danaco-log` (faza 3) — doktryna nieusuwalności.

Po przekroczeniu progu DZIENNIK_PROG_ARCHIWIZACJI_BAJTOW bieżący plik jest
przemianowywany na `.danaco-log.archiwum-NNN` (nic nie jest usuwane), a nowy
dziennik otwiera wpis DZIENNIK_ZARCHIWIZOWANY z nazwą archiwum i sumą SHA-256.
Test pracuje na małym progu (monkeypatch stałej w danaco_wspolne.progi).
"""
import hashlib
import json

from danaco_wspolne import progi
from rejestr import PLIK_LOG, DanacoRejestr


def _wpisy_pliku(plik):
    return [json.loads(l) for l in
            plik.read_text(encoding="utf-8").splitlines() if l.strip()]


def _sprawa_z_malym_progiem(tmp_path, monkeypatch, prog=600):
    monkeypatch.setattr(progi, "DZIENNIK_PROG_ARCHIWIZACJI_BAJTOW", prog)
    r = DanacoRejestr(str(tmp_path), "I C 7/26")
    r.init(metryka={"rezim": "cywilny"})
    return r


def test_rotacja_tworzy_archiwum_z_poprawna_suma(tmp_path, monkeypatch):
    r = _sprawa_z_malym_progiem(tmp_path, monkeypatch)
    for i in range(30):
        r.dopisz_log(f"ZDARZENIE_{i:02d}", etap="Test", szczegoly={"i": i})
    archiwa = sorted(r._baza.glob(PLIK_LOG + ".archiwum-*"))
    assert archiwa, "próg przekroczony, a archiwum nie powstało"
    # każdy wpis archiwizacyjny niesie nazwę istniejącego archiwum i poprawny SHA-256
    arch_wpisy = [w for w in r.odczytaj_log()
                  if w["zdarzenie"] == "DZIENNIK_ZARCHIWIZOWANY"]
    assert len(arch_wpisy) == len(archiwa)
    for w in arch_wpisy:
        plik = r._baza / w["szczegoly"]["archiwum"]
        assert plik.exists(), "archiwum z wpisu nie istnieje — naruszona nieusuwalność"
        assert w["szczegoly"]["sha256"] == hashlib.sha256(plik.read_bytes()).hexdigest()


def test_rotacja_nie_gubi_zadnego_wpisu(tmp_path, monkeypatch):
    r = _sprawa_z_malym_progiem(tmp_path, monkeypatch)
    for i in range(30):
        r.dopisz_log(f"ZDARZENIE_{i:02d}", etap="Test", szczegoly={"i": i})
    wszystkie = r.odczytaj_log()
    arch_wpisy = [w for w in wszystkie if w["zdarzenie"] == "DZIENNIK_ZARCHIWIZOWANY"]
    # suma wpisów = SPRAWA_OTWARTA (init) + 30 zdarzeń + wpisy archiwizacyjne
    assert len(wszystkie) == 1 + 30 + len(arch_wpisy)
    # kolejność zdarzeń merytorycznych zachowana w sklejonym strumieniu
    nry = [w["szczegoly"]["i"] for w in wszystkie
           if w["zdarzenie"].startswith("ZDARZENIE_")]
    assert nry == list(range(30))
    # suma wpisów = wpisy w archiwach + wpisy w pliku bieżącym (nic nie znika)
    na_dysku = sum(len(_wpisy_pliku(p)) for p in
                   sorted(r._baza.glob(PLIK_LOG + ".archiwum-*")))
    na_dysku += len(_wpisy_pliku(r.sciezka_log))
    assert na_dysku == len(wszystkie)


def test_pierwszy_wpis_nowego_pliku_to_archiwizacja(tmp_path, monkeypatch):
    r = _sprawa_z_malym_progiem(tmp_path, monkeypatch)
    for i in range(30):
        r.dopisz_log(f"ZDARZENIE_{i:02d}", etap="Test", szczegoly={"i": i})
    pierwsze = _wpisy_pliku(r.sciezka_log)[0]
    assert pierwsze["zdarzenie"] == "DZIENNIK_ZARCHIWIZOWANY"
    assert pierwsze["szczegoly"]["archiwum"].startswith(PLIK_LOG + ".archiwum-")


def test_diff_widzi_zdarzenia_z_archiwow(tmp_path, monkeypatch):
    r = _sprawa_z_malym_progiem(tmp_path, monkeypatch)
    for i in range(30):
        r.dopisz_log(f"ZDARZENIE_{i:02d}", etap="Test", szczegoly={"i": i})
    d = r.diff("2000-01-01T00:00:00+00:00")
    assert d["liczba_zdarzen"] == len(r.odczytaj_log())


def test_bez_przekroczenia_progu_brak_archiwum(tmp_path):
    # próg produkcyjny (50 MB) — zwykłe dopisy nie rotują
    r = DanacoRejestr(str(tmp_path), "I C 8/26")
    r.init()
    for i in range(5):
        r.dopisz_log(f"ZDARZENIE_{i}", etap="Test")
    assert not list(r._baza.glob(PLIK_LOG + ".archiwum-*"))
    assert len(r.odczytaj_log()) == 6
