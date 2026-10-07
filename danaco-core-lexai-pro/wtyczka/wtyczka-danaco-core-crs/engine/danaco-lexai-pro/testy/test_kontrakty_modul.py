import pytest
from danaco_kontrakty import kontrakty as K

MODULY = list(K.MODUL_SKILLE.items())

def test_jest_16_modul_skilli():
    assert len(K.MODUL_SKILLE) == 16

@pytest.mark.parametrize("nazwa,info", MODULY)
def test_modul_ma_bramki_i_zakres(nazwa, info):
    assert isinstance(info["bramki"], list) and info["zakres"]

@pytest.mark.parametrize("nazwa,info", MODULY)
def test_modul_bramki_w_zakresie_0_9(nazwa, info):
    assert all(0 <= b <= 9 for b in info["bramki"])

def test_zarzuty_gate5():
    assert 5 in K.MODUL_SKILLE["DanacoZarzuty"]["bramki"]

def test_terminy_gate1():
    assert 1 in K.MODUL_SKILLE["DanacoTerminy"]["bramki"]

def test_wszystkie_etapy_maja_bramki_0_9():
    for etap, k in K.KONTRAKTY.items():
        assert all(0 <= b <= 9 for b in k.get("bramki", []))
