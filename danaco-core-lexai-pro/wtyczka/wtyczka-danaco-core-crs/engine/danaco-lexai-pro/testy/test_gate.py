from danaco_audit import gate

def _idx_z_grafem(r):
    r.dodaj_wezel("D1", "dowod", pewnosc="wysoka")
    r.dodaj_wezel("TP", "teza")
    r.dodaj_krawedz("D1", "TP", "udowadnia")

def test_gate0_rezim(sprawa):
    kat, syg, r = sprawa
    rap = gate.uruchom(str(kat), syg, ktore=[0])
    assert rap["bramki"][0]["status"] == "PASS"

def test_gate2_pokrycie(sprawa):
    kat, syg, r = sprawa
    _idx_z_grafem(r)
    rap = gate.uruchom(str(kat), syg, ktore=[2])
    assert rap["bramki"][0]["status"] == "PASS"

def test_gate3_lex_trace_brak(sprawa):
    kat, syg, r = sprawa
    r.zapisz_sekcje("cytaty", [{"sygnatura": "X 1/20"}], etap="DanacoLex")
    rap = gate.uruchom(str(kat), syg, ktore=[3])
    assert rap["bramki"][0]["status"] == "FAIL"
    assert rap["bramki"][0]["blokada"] == "BLOK"

def test_gate5_brak_fragmentu(sprawa):
    kat, syg, r = sprawa
    r.zapisz_sekcje("zarzuty", [{"przepis": "art. 7 KPK", "wplyw": "x"*120, "fragment_wyroku": ""}], etap="DanacoZarzuty")
    rap = gate.uruchom(str(kat), syg, ktore=[5])
    assert rap["bramki"][0]["status"] == "FAIL"
    assert rap["bramki"][0]["blokada"] == "KRYTYCZNA"

def test_gate6_hedging(sprawa):
    kat, syg, r = sprawa
    r.zapisz_sekcje("pismo", {"tekst": "Sąd wydaje się błądzić, być może naruszył."}, etap="DanacoStudio")
    rap = gate.uruchom(str(kat), syg, ktore=[6])
    assert rap["bramki"][0]["status"] == "FAIL"

def test_gate8_wiernosc(sprawa, nav):
    kat, syg, r = sprawa
    wf = lambda t, s: nav.wiernosc_cytatu(t, s)
    r.zapisz_sekcje("cytaty", [{"sygnatura": "II AKa 220/21",
                                "teza_pisma": "Zasady waloryzacji renty rodzinnej z FUS"}], etap="DanacoLex")
    rap = gate.uruchom(str(kat), syg, ktore=[8], wiernosc_fn=wf)
    assert rap["bramki"][0]["status"] == "FAIL"  # cytat naciagany

def test_pominiety_nie_udaje_pass(sprawa):
    kat, syg, r = sprawa
    rap = gate.uruchom(str(kat), syg, ktore=[5])
    assert rap["bramki"][0]["status"] == "POMINIETY"


# ── Regresja: jeden słownik reżimów (enumy.normalizuj_rezim) na Gate 0 i w terminach ──
# Wcześniej rezim='pracowniczy' przechodził tabelę terminów, ale wpadał na Gate 0
# ("nieznany rezim"), a rezim='pracy' przechodził Gate 0, lecz nie trafiał do tabeli.
def test_gate0_rezim_pracowniczy_i_pracy_pass():
    # 'pracy' i 'pracowniczy' to ten sam reżim kanoniczny — oba PASS na Gate 0.
    for surowy in ("pracowniczy", "pracy", "PRACY", "praca"):
        w = gate.gate0({"metryka": {"rezim": surowy}})
        assert w["status"] == "PASS", surowy
        assert w["metryki"]["rezim"] == "pracowniczy"  # zawsze forma kanoniczna

def test_gate0_rezim_nieznany_fail():
    w = gate.gate0({"metryka": {"rezim": "zupelnie-obcy"}})
    assert w["status"] == "FAIL"
    assert w["blokada"] == "KRYTYCZNA"

def test_gate1_pracy_i_pracowniczy_rozwiazuja_ten_sam_termin():
    # Obie pisownie reżimu muszą trafić w ('apelacja','pracowniczy') w TERMINY_USTAWOWE.
    for surowy in ("pracowniczy", "pracy"):
        idx = {"metryka": {"rezim": surowy, "profil": "apelacja",
                           "data_zdarzenia": "2026-05-04",
                           "data_wniesienia": "2026-05-10"}}
        w = gate.gate1(idx)
        assert w["status"] == "PASS", surowy
        assert w["metryki"]["podstawa"] == "art. 369 § 1 KPC"
