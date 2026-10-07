from danaco_audit import gate

def _r(tmp_path, sekcje=None, graf=None, lex_trace=None, metryka=None):
    from rejestr import DanacoRejestr
    r = DanacoRejestr(str(tmp_path), "II K 1/26")
    r.init(metryka=metryka or {"rezim": "karny"})
    for n, d in (sekcje or {}).items():
        r.zapisz_sekcje(n, d, etap="X")
    for w in (graf or {}).get("wezly", []):
        r.dodaj_wezel(w["id"], w["typ"], **{k: v for k, v in w.items() if k not in ("id", "typ")})
    for k in (graf or {}).get("krawedzie", []):
        r.dodaj_krawedz(k["od"], k["do"], k["relacja"])
    if lex_trace:
        r.dopisz_lex_trace(lex_trace)
    return r

def test_gate3_blok(tmp_path):
    _r(tmp_path, sekcje={"cytaty": [{"sygnatura": "X 1/20"}]})
    rap = gate.uruchom(str(tmp_path), "II K 1/26", ktore=[3])
    assert rap["bramki"][0]["blokada"] == "BLOK"

def test_gate2_krytyczna(tmp_path):
    _r(tmp_path, graf={"wezly": [{"id": "TP", "typ": "teza"}], "krawedzie": []})
    rap = gate.uruchom(str(tmp_path), "II K 1/26", ktore=[2])
    assert rap["bramki"][0]["blokada"] == "KRYTYCZNA"

def test_gate5_krytyczna(tmp_path):
    _r(tmp_path, sekcje={"zarzuty": [{"przepis": "art. 7 KPK", "wplyw": "x"*120, "fragment_wyroku": ""}]})
    rap = gate.uruchom(str(tmp_path), "II K 1/26", ktore=[5])
    assert rap["bramki"][0]["blokada"] == "KRYTYCZNA"

def test_gate0_nieznany_rezim_krytyczna(tmp_path):
    _r(tmp_path, metryka={"rezim": "marsjanski"})
    rap = gate.uruchom(str(tmp_path), "II K 1/26", ktore=[0])
    assert rap["bramki"][0]["status"] == "FAIL"

def test_werdykt_zablokowane_przy_krytycznej(tmp_path):
    _r(tmp_path, graf={"wezly": [{"id": "TP", "typ": "teza"}], "krawedzie": []})
    rap = gate.uruchom(str(tmp_path), "II K 1/26", ktore=[0, 2])
    assert rap["werdykt"] == "ZABLOKOWANE"

def test_scoring_zakres(tmp_path):
    _r(tmp_path, graf={"wezly": [{"id": "D1", "typ": "dowod", "pewnosc": "wysoka"},
                                     {"id": "TP", "typ": "teza"}],
                           "krawedzie": [{"od": "D1", "do": "TP", "relacja": "udowadnia"}]})
    rap = gate.uruchom(str(tmp_path), "II K 1/26", ktore=[0, 2, 7])
    assert 0 <= rap["scoring"] <= 100
