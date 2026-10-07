from rejestr import DanacoRejestr
from danaco_audit import gate

def _spr(tmp_path, sekcje=None, graf=None, lex_trace=None, metryka=None):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init(metryka=metryka or {"rezim": "karny"})
    for n, d in (sekcje or {}).items():
        r.zapisz_sekcje(n, d, etap="X")
    for w in (graf or {}).get("wezly", []):
        r.dodaj_wezel(w["id"], w["typ"], **{k: v for k, v in w.items() if k not in ("id", "typ")})
    for k in (graf or {}).get("krawedzie", []):
        r.dodaj_krawedz(k["od"], k["do"], k["relacja"])
    if lex_trace:
        r.dopisz_lex_trace(lex_trace)
    return r

# Gate 0
def test_g0_pass(tmp_path):
    _spr(tmp_path, metryka={"rezim": "cywilny"})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[0])["bramki"][0]["status"] == "PASS"
def test_g0_pominiety_brak_rezimu(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/1"); r.init(metryka={})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[0])["bramki"][0]["status"] == "POMINIETY"

# Gate 2
def test_g2_pass(tmp_path):
    _spr(tmp_path, graf={"wezly": [{"id": "D", "typ": "dowod", "pewnosc": "wysoka"}, {"id": "T", "typ": "teza"}],
                         "krawedzie": [{"od": "D", "do": "T", "relacja": "udowadnia"}]})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[2])["bramki"][0]["status"] == "PASS"
def test_g2_pominiety_brak_tez(tmp_path):
    _spr(tmp_path)
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[2])["bramki"][0]["status"] == "POMINIETY"

# Gate 3
def test_g3_pass(tmp_path):
    _spr(tmp_path, sekcje={"cytaty": [{"sygnatura": "X 1/20"}]},
         lex_trace=[{"metoda": "wzmocnij", "zrodla": ["X 1/20"]}])
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[3])["bramki"][0]["status"] == "PASS"
def test_g3_pominiety_brak_cytatow(tmp_path):
    _spr(tmp_path)
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[3])["bramki"][0]["status"] == "POMINIETY"

# Gate 4
def test_g4_pass(tmp_path):
    _spr(tmp_path, sekcje={"brief": {"elementy": ["a", "b"]}, "pismo": {"realizuje": ["a", "b"]}})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[4])["bramki"][0]["status"] == "PASS"
def test_g4_fail_brak_elementu(tmp_path):
    _spr(tmp_path, sekcje={"brief": {"elementy": ["a", "b"]}, "pismo": {"realizuje": ["a"]}})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[4])["bramki"][0]["status"] == "FAIL"

# Gate 5
def test_g5_pass(tmp_path):
    _spr(tmp_path, sekcje={"zarzuty": [{"fragment_wyroku": "pkt 1", "przepis": "art. 7 KPK", "wplyw": "x"*120}]})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[5])["bramki"][0]["status"] == "PASS"
def test_g5_fail_zly_format(tmp_path):
    _spr(tmp_path, sekcje={"zarzuty": [{"fragment_wyroku": "pkt 1", "przepis": "siedem", "wplyw": "x"*120}]})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[5])["bramki"][0]["status"] == "FAIL"

# Gate 6
# Pismo o realnej głębi językowej — PASS Gate 6 dla rygoru DOMYŚLNEGO ('rygor').
# Po naprawie W-bramki-4/W-jezyk-1 Gate 6 konsumuje status głębi diagnostyki
# (`status_glebi` = most argumentacyjny + gęstość formuł) jako TWARDĄ przesłankę
# werdyktu — sam brak zakazanych fraz już nie wystarcza. Tekst niżej spełnia próg
# rygoru 'rygor': 5 akapitów z domkniętym mostem TEZA→NORMA→AUTORYTET→SUBSUMPCJA→
# SKUTEK (≥5 wymaganych) i gęstością formuł procesowych ~5.6/1000 zn. (próg 1.5),
# bez zwrotów hedgingowych/zakazanych. Zweryfikowane na danaco_styl: blok=0,
# ostrz=0, liczba_mostow=5, status_glebi=PASS. NIE upraszczać do jednozdaniowca —
# płaski tekst słusznie wpada (patrz test_g6_fail_plaska_bez_mostu).
_PISMO_GLEBOKIE_RYGOR = "\n\n".join([
    "Sąd pierwszej instancji dopuścił się naruszenia, albowiem obraza prawa materialnego oraz "
    "naruszenie art. 233 § 1 k.p.c. polegają na dowolnej ocenie dowodów, co należy podnieść stanowczo. "
    "Stanowisko to potwierdza utrwalony wyrok Sądu Najwyższego wydany zgodnie z art. 6 k.c. "
    "Odnosząc powyższą normę na grunt niniejszej sprawy, pominięcie zeznań świadka wywołało skutek "
    "w postaci błędnego ustalenia i miało istotny wpływ na treść orzeczenia.",

    "Niezależnie od powyższego, naruszenie art. 7 k.p.k. przez zaskarżony wyrok polega na tym, że "
    "ocena dowodów nie znajduje oparcia w zasadach prawidłowego rozumowania. Linia orzecznicza Sądu "
    "Najwyższego konsekwentnie wskazuje, iż swobodna ocena nie oznacza dowolności. W realiach niniejszej "
    "sprawy, stosując powyższe kryteria, należy stwierdzić, że uchybienie wywarło bezpośredni wpływ na "
    "rozstrzygnięcie, czego konsekwencją jest wadliwie ustalony stan faktyczny.",

    "Decydujące znaczenie ma także obraza prawa procesowego. Na podstawie art. 386 § 1 k.p.c. sąd "
    "odwoławczy zmienia wyrok, gdy apelacja jest zasadna. Uchwała Sądu Najwyższego przesądza, że błąd "
    "w ustaleniach faktycznych podlega korekcie instancyjnej. Przekładając tę regułę na grunt niniejszej "
    "sprawy, należy uznać, że stwierdzone uchybienie powoduje konieczność zmiany rozstrzygnięcia, co "
    "wynika z całokształtu materiału.",

    "Co więcej, sąd pominął dowód z dokumentu D-15, co stanowi naruszenie art. 410 k.p.k. nakazującego "
    "uwzględnienie całokształtu okoliczności. Wyrok Sądu Najwyższego potwierdza, że pominięcie istotnego "
    "dowodu stanowi uchybienie wpływające na wynik. Odnosząc ten standard na grunt niniejszej sprawy, "
    "należy przyjąć, że zaniechanie wywołało skutek w postaci niepełnej rekonstrukcji zdarzenia i miało "
    "istotny wpływ na treść wyroku.",

    "W realiach niniejszej sprawy suma stwierdzonych uchybień przesądza o zasadności środka zaskarżenia. "
    "Na podstawie art. 437 § 2 k.p.k. oraz zgodnie z art. 438 pkt 2 k.p.k. należy uchylić zaskarżony "
    "wyrok. Stanowisko to wspiera orzecznictwo Sądu Najwyższego. Wnoszę o zmianę rozstrzygnięcia, "
    "albowiem wskazane naruszenia wywołały skutek w postaci wadliwego orzeczenia, co wynika z analizy "
    "całości akt.",
])
def test_g6_pass(tmp_path):
    # Głębia językowa spełniona dla rygoru domyślnego → Gate 6 PASS (pozytywne pokrycie
    # ścieżki werdyktu po naprawie W-bramki-4: most+gęstość ponad progiem).
    _spr(tmp_path, sekcje={"pismo": {"tekst": _PISMO_GLEBOKIE_RYGOR}})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[6])["bramki"][0]["status"] == "PASS"
def test_g6_fail_plaska_bez_mostu(tmp_path):
    # Audyt W-jezyk-1: pismo płaskie (hedge-free, lecz BEZ mostu argumentacyjnego
    # i o zerowej gęstości formuł) NIE może już przejść Gate 6 jednym brakiem
    # zakazanych fraz — głębia (most+gęstość) współdecyduje o werdykcie.
    _spr(tmp_path, sekcje={"pismo": {"tekst": "Sąd naruszył prawo materialne w sposób oczywisty."}})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[6])["bramki"][0]["status"] == "FAIL"
def test_g6_fail_hedging(tmp_path):
    _spr(tmp_path, sekcje={"pismo": {"tekst": "Być może sąd prawdopodobnie naruszył przepis."}})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[6])["bramki"][0]["status"] == "FAIL"

# Gate 7
def test_g7_pass(tmp_path):
    _spr(tmp_path, graf={"wezly": [{"id": "A", "typ": "fakt", "pewnosc": "wysoka"}], "krawedzie": []})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[7])["bramki"][0]["status"] == "PASS"
def test_g7_fail_sprzecznosc(tmp_path):
    # F4: krawędź wymaga istniejących końców (integralność §7.3) — A i B jawnie w grafie
    _spr(tmp_path, graf={"wezly": [{"id": "T", "typ": "teza"},
                                   {"id": "A", "typ": "fakt", "pewnosc": "wysoka"},
                                   {"id": "B", "typ": "dowod", "pewnosc": "wysoka"}],
                         "krawedzie": [{"od": "A", "do": "T", "relacja": "wzmacnia"},
                                       {"od": "B", "do": "T", "relacja": "podwaza"}]})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[7])["bramki"][0]["status"] == "FAIL"

# Gate 8 (bez nav -> POMINIETY)
def test_g8_pominiety_bez_nav(tmp_path):
    _spr(tmp_path, sekcje={"cytaty": [{"sygnatura": "X", "teza_pisma": "abc"}]})
    assert gate.uruchom(str(tmp_path), "S/1", ktore=[8])["bramki"][0]["status"] == "POMINIETY"

def test_raport_ma_wersje(tmp_path):
    _spr(tmp_path)
    assert "wersja" in gate.uruchom(str(tmp_path), "S/1", ktore=[0])
