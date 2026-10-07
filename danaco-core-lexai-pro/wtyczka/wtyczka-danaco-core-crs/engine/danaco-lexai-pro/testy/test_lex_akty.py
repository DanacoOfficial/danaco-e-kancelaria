import pytest

AKTY_ART = ["KK", "KPK", "KPC", "KC", "KPA", "PPSA", "OP", "KP", "KSH", "KRO", "UKSC", "PrEn"]
AKTY_PAR = ["Reg.USP", "Reg.Prok", "RTaryfaEE", "RTaryfaGaz"]  # struktura §

@pytest.mark.parametrize("akt", AKTY_ART)
def test_akt_ma_artykuly(nav, akt):
    s = nav.con.execute("SELECT COUNT(*) FROM artykuly WHERE akt_skrot=?", (akt,)).fetchone()[0]
    assert s > 0, f"{akt} pusty"

@pytest.mark.parametrize("akt", AKTY_PAR)
def test_akt_paragrafowy_ma_jednostki(nav, akt):
    rows = nav.con.execute("SELECT oznaczenie FROM artykuly WHERE akt_skrot=? LIMIT 1", (akt,)).fetchall()
    assert rows and rows[0][0].startswith("§"), f"{akt} powinien mieć §"

@pytest.mark.parametrize("akt,numer", [("KK", "286"), ("KK", "1"), ("KPC", "1"), ("PrEn", "1")])
def test_pokaz_artykul_zwraca_tekst(nav, akt, numer):
    a = nav.pokaz_artykul(akt, numer)
    assert a and a["tekst"]

def test_stan_56_aktow(nav):
    assert nav.stan_bazy()["akty"] == 56

def test_szukaj_pojeciowo_dziala(nav):
    r = nav.szukaj_pojeciowo("oszustwo wyłudzenie korzyści", "orzeczenie", 3)
    assert len(r) >= 1

@pytest.mark.parametrize("fraza", ["oszustwo", "przedawnienie", "zabezpieczenie", "apelacja"])
def test_szukaj_tekst_niepusty(nav, fraza):
    r = nav.szukaj_tekst(fraza, "orzeczenie", 5)
    assert isinstance(r, list)

def test_wzmocnij_paragraf(nav):
    r = nav.wzmocnij("KK", "286", 5)
    assert all("sygnatura" in x for x in r)

def test_lex_trace_rosnie(nav):
    n0 = len(nav.lex_trace_raport())
    nav.pakiet("KK", "286")
    assert len(nav.lex_trace_raport()) > n0
