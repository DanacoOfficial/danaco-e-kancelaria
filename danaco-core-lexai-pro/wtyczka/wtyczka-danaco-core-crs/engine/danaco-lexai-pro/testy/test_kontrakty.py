import pytest
from danaco_kontrakty import kontrakty as K

ETAPY = K.wszystkie_etapy()
RYGORY = ["liberalny", "rygor", "sciezka_sn"]

@pytest.mark.parametrize("etap", ETAPY)
def test_kontrakt_ma_role_i_artefakt(etap):
    k = K.KONTRAKTY[etap]
    assert k["rola"] and k["artefakt"]
    assert isinstance(k.get("bramki", []), list)

@pytest.mark.parametrize("etap", ETAPY)
def test_kontrakt_reguly_niepuste(etap):
    assert len(K.KONTRAKTY[etap].get("reguly", [])) >= 1

@pytest.mark.parametrize("etap", ETAPY)
def test_progi_sa_dodatnie_inty(etap):
    for klucz, w in K.KONTRAKTY[etap].get("progi", {}).items():
        assert isinstance(w, int) and w >= 0, f"{etap}.{klucz}={w}"

@pytest.mark.parametrize("rygor", RYGORY)
def test_progi_lex_per_rygor_komplet(rygor):
    p = K.progi_lex(rygor)
    for metoda in ("pokaz_artykul", "wzmocnij", "znajdz_linie", "pokaz_komentarz"):
        assert metoda in p and isinstance(p[metoda], int)

def test_progi_lex_rosna_z_rygorem():
    a = K.progi_lex("liberalny"); b = K.progi_lex("rygor"); c = K.progi_lex("sciezka_sn")
    for m in ("pokaz_artykul", "wzmocnij", "znajdz_linie", "pokaz_komentarz"):
        assert a[m] <= b[m] <= c[m]

def test_progi_lex_nieznany_rygor():
    with pytest.raises(ValueError):
        K.progi_lex("ekstremalny")

@pytest.mark.parametrize("rygor,oczek", [("liberalny", 12), ("rygor", 12), ("sciezka_sn", 20)])
def test_min_propozycji_kreatywnych(rygor, oczek):
    assert K.min_propozycji_kreatywnych(rygor) == oczek

@pytest.mark.parametrize("profil", K.PROFILE_ZASKARZENIOWE)
def test_profile_zaskarzeniowe(profil):
    assert K.czy_zaskarzeniowy(profil)

@pytest.mark.parametrize("profil", K.PROFILE_PIERWSZOINSTANCYJNE)
def test_profile_pierwszoinstancyjne_nie_zaskarzeniowe(profil):
    assert not K.czy_zaskarzeniowy(profil)

def test_diagnostic_progi_zgodne_ze_specyfikacja():
    p = K.KONTRAKTY["DanacoDiagnostic"]["progi"]
    assert p["min_faktow"] == 30 and p["min_dowodow"] == 15
    assert p["min_znalezisk_dekonstrukcji"] == 18

def test_gate_kontrakt_10_bramek():
    assert K.KONTRAKTY["DanacoGate"]["progi"]["liczba_bramek"] == 10

def test_studio_brief_11_elementow():
    assert K.KONTRAKTY["DanacoStudio"]["progi"]["liczba_elementow_briefu"] == 11

@pytest.mark.parametrize("etap", ETAPY)
def test_kazdy_etap_ma_zakazy_lista(etap):
    assert isinstance(K.KONTRAKTY[etap].get("zakazy", []), list)
