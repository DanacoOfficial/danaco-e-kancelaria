def test_pokaz_artykul(nav):
    a = nav.pokaz_artykul("KK", "286")
    assert a and "286" in a["oznaczenie"]

def test_wzmocnij(nav):
    assert len(nav.wzmocnij("KK", "286", 3)) >= 1

def test_pakiet(nav):
    p = nav.pakiet("KK", "286")
    assert p["przepis"] and len(p["orzecznictwo"]) >= 1

def test_stan_bazy(nav):
    s = nav.stan_bazy()
    assert s["akty"] == 56 and s["artykuly"] == 18058 and s["ma_semantyke"]

def test_wiernosc_wierny(nav):
    r = nav.wiernosc_cytatu("Wprowadzenie w błąd dla korzyści majątkowej to oszustwo", "II AKa 220/21")
    assert r["status"] == "WIERNY"

def test_wiernosc_naciagany(nav):
    r = nav.wiernosc_cytatu("Zasady waloryzacji renty z FUS", "II AKa 220/21")
    assert r["status"] == "NACIAGANY"

def test_lex_trace_loguje(nav):
    n0 = len(nav.lex_trace_raport())
    nav.pokaz_artykul("KPK", "7")
    assert len(nav.lex_trace_raport()) > n0
