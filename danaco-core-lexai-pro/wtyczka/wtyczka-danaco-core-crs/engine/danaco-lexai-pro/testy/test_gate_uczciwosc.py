# -*- coding: utf-8 -*-
"""
Testy uczciwości audytu (naprawy poaudytowe 2026-06-10):
 - anty fail-open: pusta sprawa (wszystkie bramki POMINIĘTE) nie dostaje DOPUSZCZONE,
 - nieznane id bramek = strukturalny błąd wywołania (nie cicho pusty audyt),
 - audyt subsetem jest jawnie oznaczony zakresem (cząstkowy werdykt nie podszywa
   się w UI HUB-a pod pełny audyt).
"""
from danaco_audit import gate
from rejestr import DanacoRejestr


def _sprawa(tmp_path, syg="I C 900/26", metryka=None):
    r = DanacoRejestr(str(tmp_path), syg)
    r.init(metryka=metryka or {"rezim": "cywilny", "rola": "powod"})
    return r


def test_pusta_sprawa_nie_jest_dopuszczona(tmp_path):
    """Zero ocenialnych bramek => DO_POPRAWY z uwagą BRAK_DANYCH — nigdy DOPUSZCZONE."""
    r = DanacoRejestr(str(tmp_path), "I C 901/26")
    r.init(metryka={})                                  # bez reżimu: wszystko POMINIĘTE
    raport = gate.uruchom(str(tmp_path), "I C 901/26")
    assert raport["ocenialne"] == 0
    assert raport["werdykt"] == "DO_POPRAWY"
    assert "BRAK_DANYCH" in raport.get("uwaga", "")


def test_nieznane_bramki_to_blad_wywolania(tmp_path):
    _sprawa(tmp_path)
    raport = gate.uruchom(str(tmp_path), "I C 900/26", ktore=[0, 42])
    assert raport.get("_blad") == "NIEZNANE_BRAMKI" and 42 in raport["nieznane"]


def test_zakres_audytu_oznaczony(tmp_path):
    _sprawa(tmp_path)
    czesciowy = gate.uruchom(str(tmp_path), "I C 900/26", ktore=[0])
    assert czesciowy["zakres"] == [0]
    pelny = gate.uruchom(str(tmp_path), "I C 900/26")
    assert pelny["zakres"] == "pelny"
    # sekcja 'audyt' niesie zakres — sync-back może go odbić do UI
    r = DanacoRejestr(str(tmp_path), "I C 900/26")
    assert r.odczytaj_sekcje("audyt")["zakres"] == "pelny"


def test_subset_z_danymi_nadal_oceniany(tmp_path):
    """Audyt subsetem z danymi działa jak dotąd (PASS na gate 0 => DOPUSZCZONE w zakresie)."""
    _sprawa(tmp_path)
    raport = gate.uruchom(str(tmp_path), "I C 900/26", ktore=[0])
    assert raport["werdykt"] == "DOPUSZCZONE" and raport["ocenialne"] == 1
