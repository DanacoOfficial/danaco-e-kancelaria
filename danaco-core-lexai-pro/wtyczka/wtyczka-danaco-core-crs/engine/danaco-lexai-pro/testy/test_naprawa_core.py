# -*- coding: utf-8 -*-
"""
Testy naprawcze KLASTRA CORE (audyt wierności prawniczej, 2026-06-26).

Pokrywają NOWE zachowanie po naprawie degradacji rdzenia orkiestracji/sędziego:
  • W-sedzia-1  — werdykt UPADA/DO PRZEBUDOWY NIE jest PASS (oś padła → ZAWROC),
  • W-sedzia-2 / W-glebia-1/2 — realna pętla STRATEG↔SĘDZIA: tok zawraca do
    Stratega (DanacoTrigger) z licznikiem prób; po limicie staje na operatorze,
  • W-sedzia-4  — checkpoint WERDYKT_SEDZIEGO wiąże treść werdyktu z decyzją:
    przy UPADA nie wolno PRZYJMIJ; MIMO_TO_DALEJ wymaga uzasadnienia,
  • W-jezyk-1   — Gate 6 uwzględnia status głębi (most+gęstość) w werdykcie,
  • W-sekwencja-1 — Sentinel (sonda dostępności LEX) w sekwencji i kontrakcie,
    rekomendacja KONTYNUUJ/DEGRADED/STOP zasilająca Gate 3.
"""
from rejestr import DanacoRejestr
from danaco_audit import walidatory_etapow as W
from danaco_audit import gate
from danaco_orchestrator import orchestrator as O
from danaco_agenci import rejestr_agentow as RA
from danaco_kontrakty import kontrakty as K


# ── helpers ──────────────────────────────────────────────────────────────────

def _sprawa_z_osia(tmp_path, syg="II K 9/26"):
    """Sprawa z wybraną wiodącą linią (sekcja 'armata') — punkt wyjścia sędziego."""
    r = DanacoRejestr(str(tmp_path), syg)
    r.init(metryka={"rezim": "karny", "rola": "obronca"})
    r.zapisz_sekcje("armata", {"armata_glowna": {"sciezka": ["F1", "N1", "S1"],
                                                  "sila": 0.7, "min_ogniwa": 0.5,
                                                  "pulap": 0.9}}, etap="DanacoTrigger")
    return r, syg


def _werdykt(r, syg, werdykt):
    """Strukturalnie poprawny werdykt o zadanej treści (cios z prowenancją)."""
    r.zapisz_sekcje("werdykt_sedziego", {
        "werdykt": werdykt,
        "cios": {"kontrteza": "x" * 60, "ognisko": "N1",
                 "podstawa": {"rodzaj": "orzeczenie", "oznaczenie": "II CSK 1/20",
                              "prowenancja": "lex.db#hash"},
                 "skutek_dla_linii": "linia upada"},
        "uzasadnienie": "y" * 90,
    }, etap="DanacoSedzia")


# ── W-sedzia-1: werdykt obalający nie jest PASS ──────────────────────────────

def test_werdykt_broni_sie_daje_pass(tmp_path):
    r, syg = _sprawa_z_osia(tmp_path)
    _werdykt(r, syg, "BRONI_SIE")
    raport = W.waliduj_etap(r._wczytaj_index(), "DanacoSedzia")
    assert raport["status"] == "PASS"


def test_werdykt_upada_nie_jest_pass(tmp_path):
    r, syg = _sprawa_z_osia(tmp_path)
    _werdykt(r, syg, "UPADA")
    raport = W.waliduj_etap(r._wczytaj_index(), "DanacoSedzia")
    assert raport["status"] == "FAIL"
    assert raport.get("werdykt") == "UPADA"
    assert any(b.get("kierunek") == "werdykt" for b in raport["braki"])


def test_werdykt_do_przebudowy_nie_jest_pass(tmp_path):
    r, syg = _sprawa_z_osia(tmp_path)
    _werdykt(r, syg, "DO PRZEBUDOWY")
    raport = W.waliduj_etap(r._wczytaj_index(), "DanacoSedzia")
    assert raport["status"] == "FAIL"


def test_deleguj_sedzia_upada_sygnalizuje_zawroc_do_stratega(tmp_path):
    r, syg = _sprawa_z_osia(tmp_path)
    _werdykt(r, syg, "UPADA")
    wynik = O.deleguj(str(tmp_path), syg, "DanacoSedzia")
    assert wynik["decyzja"] == "ZAWROC"
    assert wynik.get("zawroc_do_stratega") is True
    assert wynik.get("werdykt") == "UPADA"


# ── W-sedzia-2 / W-glebia-1/2: realna pętla zawracania do Stratega ───────────

def test_petla_upada_zawraca_do_stratega(tmp_path):
    r, syg = _sprawa_z_osia(tmp_path)
    _werdykt(r, syg, "UPADA")
    # sekwencja skrócona: sam próbny sąd (checkpointy wyłączone — testujemy pętlę)
    wynik = O.petla_scenariusza(str(tmp_path), syg, sekwencja=["DanacoSedzia"],
                                checkpointy=False)
    assert wynik["stan_petli"] == O.PETLA_ZAWRACA_DO_STRATEGA
    assert wynik["zawroc_do"] == "DanacoTrigger"
    assert wynik["proby_przebudowy"] == 1
    assert wynik["decyzja_koncowa"] == "ZAWROC"


def test_petla_licznik_prob_rosnie_i_konczy_na_limicie(tmp_path):
    r, syg = _sprawa_z_osia(tmp_path)
    _werdykt(r, syg, "UPADA")
    limit = O._limit_prob_przebudowy()
    stan = None
    for _ in range(limit):
        wynik = O.petla_scenariusza(str(tmp_path), syg, sekwencja=["DanacoSedzia"],
                                    checkpointy=False)
        stan = wynik["stan_petli"]
    # do limitu włącznie — wciąż auto-zawracanie
    assert stan == O.PETLA_ZAWRACA_DO_STRATEGA
    # próba ponad limit — twardy stop na operatorze (brak nieskończonej pętli)
    wynik = O.petla_scenariusza(str(tmp_path), syg, sekwencja=["DanacoSedzia"],
                                checkpointy=False)
    assert wynik["stan_petli"] == O.PETLA_LIMIT_PROB_PRZEBUDOWY
    assert wynik["limit_prob_przebudowy"] == limit


def test_petla_broni_sie_zeruje_licznik(tmp_path):
    r, syg = _sprawa_z_osia(tmp_path)
    _werdykt(r, syg, "UPADA")
    O.petla_scenariusza(str(tmp_path), syg, sekwencja=["DanacoSedzia"], checkpointy=False)
    assert O._proby_przebudowy(r) == 1
    # przebudowano oś — werdykt teraz BRONI SIĘ; licznik gaśnie
    _werdykt(r, syg, "BRONI_SIE")
    wynik = O.petla_scenariusza(str(tmp_path), syg, sekwencja=["DanacoSedzia"],
                                checkpointy=False)
    assert wynik["stan_petli"] == O.PETLA_UKONCZONA
    assert O._proby_przebudowy(r) == 0


# ── W-sedzia-4: checkpoint wiąże treść werdyktu z dozwoloną decyzją ──────────

def test_checkpoint_przyjmij_zabroniony_przy_upada(tmp_path):
    r, syg = _sprawa_z_osia(tmp_path)
    _werdykt(r, syg, "UPADA")
    out = O.checkpoint(str(tmp_path), syg, "WERDYKT_SEDZIEGO", decyzja="PRZYJMIJ")
    assert out.get("_blad") == "DECYZJA_SPRZECZNA_Z_WERDYKTEM"


def test_checkpoint_mimo_to_dalej_wymaga_uzasadnienia_przy_upada(tmp_path):
    r, syg = _sprawa_z_osia(tmp_path)
    _werdykt(r, syg, "UPADA")
    bez = O.checkpoint(str(tmp_path), syg, "WERDYKT_SEDZIEGO", decyzja="MIMO_TO_DALEJ")
    assert bez.get("_blad") == "MIMO_TO_DALEJ_WYMAGA_UZASADNIENIA"
    z = O.checkpoint(str(tmp_path), syg, "WERDYKT_SEDZIEGO", decyzja="MIMO_TO_DALEJ",
                     uzasadnienie="świadomie wnoszę pismo na osi mimo werdyktu — powód X")
    assert z.get("status") == "PODJETA" and z.get("przepuszcza") is True


def test_checkpoint_przyjmij_dozwolony_przy_broni_sie(tmp_path):
    r, syg = _sprawa_z_osia(tmp_path)
    _werdykt(r, syg, "BRONI_SIE")
    out = O.checkpoint(str(tmp_path), syg, "WERDYKT_SEDZIEGO", decyzja="PRZYJMIJ")
    assert out.get("status") == "PODJETA" and out.get("przepuszcza") is True


# ── W-jezyk-1: Gate 6 uwzględnia status głębi (most + gęstość) ───────────────

def test_gate6_plaska_bez_mostu_fail(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/6"); r.init(metryka={"rezim": "karny"})
    r.zapisz_sekcje("pismo", {"tekst": "Sąd naruszył prawo materialne."}, etap="X")
    wynik = gate.uruchom(str(tmp_path), "S/6", ktore=[6])["bramki"][0]
    assert wynik["status"] == "FAIL"
    # status głębi musi być widoczny w metrykach (interfejs z klastrem STYL)
    assert "status_glebi" in wynik.get("metryki", {})


# ── W-sekwencja-1: Sentinel w sekwencji, kontrakcie i jako sonda LEX ─────────

def test_sentinel_w_sekwencji_po_lex_przed_ratio():
    s = RA.sekwencja_pelna()
    assert "DanacoSentinel" in s
    assert s.index("DanacoLex") < s.index("DanacoSentinel") < s.index("DanacoSubsumpcja")


def test_sentinel_ma_kontrakt_i_tozsamosc():
    assert "DanacoSentinel" in K.KONTRAKTY
    a = RA.agent("DanacoSentinel")
    assert a["warstwa"] == "etap" and a["kontrakt"] == "DanacoSentinel"
    assert 3 in K.KONTRAKTY["DanacoSentinel"]["bramki"]


def test_sonda_lex_stop_gdy_cytaty_bez_sladu(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/7"); r.init(metryka={"rezim": "karny"})
    r.zapisz_sekcje("cytaty", [{"sygnatura": "II CSK 1/20", "teza_pisma": "x"}], etap="X")
    idx = r._wczytaj_index()
    sonda = gate.sonda_lex(idx)
    assert sonda["rekomendacja"] == "STOP"
    # i ten STOP realnie blokuje etap Sentinel
    raport = W.waliduj_etap(idx, "DanacoSentinel")
    # sekcja 'lex' nieobecna → etap nierozpoczęty (POMINIETY) ALBO STOP gdy lex jest;
    # tu dokładamy lex, by sonda była rozstrzygająca
    r.zapisz_sekcje("lex", {"dane": "x"}, etap="X")
    raport = W.waliduj_etap(r._wczytaj_index(), "DanacoSentinel")
    assert raport["status"] == "FAIL"
    assert any(b.get("kierunek") == "sentinel" for b in raport["braki"])


def test_sonda_lex_kontynuuj_gdy_slad_obecny(tmp_path):
    r = DanacoRejestr(str(tmp_path), "S/8"); r.init(metryka={"rezim": "karny"})
    r.zapisz_sekcje("lex", {"dane": "x"}, etap="X")
    r.dopisz_lex_trace({"metoda": "pokaz_artykul", "argument": "art. 286 k.k.",
                        "zrodla": ["art. 286 k.k."]})
    idx = r._wczytaj_index()
    assert gate.sonda_lex(idx)["rekomendacja"] == "KONTYNUUJ"
    assert W.waliduj_etap(idx, "DanacoSentinel")["status"] == "PASS"


# ── DRUGA FALA ───────────────────────────────────────────────────────────────

# W-lex-4 / W-bramki-7: gęstość prawna per teza (≥5 norm oczywistych, ≥3
# nieoczywiste) zadeklarowana w kontrakcie i ogłaszana „egzekwowana kodem", a
# walidator etapu jej nie liczył (cicha luka). Teraz, gdy subsumpcja niesie warstwę
# norm, próg jest realnie wyliczany (najsłabsza teza = podłoga). Bez tej warstwy —
# zgodność wsteczna (brak fałszywego FAIL), ale deklaracja przestaje być iluzją.

def _idx_ratio(sub, tmp_path, syg="II K 4/26"):
    r = DanacoRejestr(str(tmp_path), syg); r.init(metryka={"rezim": "karny"})
    r.zapisz_sekcje("subsumpcje", {"lista": [sub]}, etap="DanacoSubsumpcja")
    r.zapisz_sekcje("pvp", {"warianty": {"A": {}, "B": {}, "C": {}}}, etap="DanacoSubsumpcja")
    r.zapisz_sekcje("kandydaci_armaty",
                    {"decydujace": [{"ref": "p1", "uzasadnienie": "u" * 45},
                                    {"ref": "p2", "uzasadnienie": "u" * 45}],
                     "rezerwa_uzasadnienie": "r" * 30}, etap="DanacoSubsumpcja")
    return r._wczytaj_index()


_SUB_BAZA = {"norma_prawna": "art. 286 § 1 k.k.", "fakty": "x" * 40,
             "zrodla_dokumenty": ["D-01"], "skutek": "wnoszę o uniewinnienie"}


def test_ratio_gestosc_norm_bez_warstwy_kompatybilna(tmp_path):
    # brak pól norm per teza → próg gęstości NIE jest emitowany (stare dane przechodzą)
    idx = _idx_ratio(dict(_SUB_BAZA), tmp_path)
    raport = W.waliduj_etap(idx, "DanacoSubsumpcja")
    assert not any("norm_oczywistych" in b["prog"] or "norm_nieoczywistych" in b["prog"]
                   for b in raport.get("braki", []))


def test_ratio_gestosc_norm_rzadka_fail(tmp_path):
    # warstwa norm obecna, lecz poniżej progu (2 oczywiste, 1 nieoczywista) → FAIL gęstości
    sub = dict(_SUB_BAZA, normy_oczywiste=["a", "b"], normy_nieoczywiste=["c"])
    raport = W.waliduj_etap(_idx_ratio(sub, tmp_path), "DanacoSubsumpcja")
    assert raport["status"] == "FAIL"
    progi_brakow = {b["prog"] for b in raport["braki"]}
    assert "min_norm_oczywistych_per_teza" in progi_brakow
    assert "min_norm_nieoczywistych_per_teza" in progi_brakow


def test_ratio_gestosc_norm_gesta_brak_braku(tmp_path):
    # warstwa gęsta (5 oczywistych, 3 nieoczywiste) → brak braków gęstości
    sub = dict(_SUB_BAZA, normy_oczywiste=["a"] * 5, normy_nieoczywiste=["c"] * 3)
    raport = W.waliduj_etap(_idx_ratio(sub, tmp_path), "DanacoSubsumpcja")
    assert not any("norm_oczywistych" in b["prog"] or "norm_nieoczywistych" in b["prog"]
                   for b in raport.get("braki", []))


def test_ratio_gestosc_norm_najslabsza_teza_decyduje(tmp_path):
    # dwie subsumpcje: jedna gęsta, druga rzadka → podłoga = najsłabsza teza → FAIL
    gesta = dict(_SUB_BAZA, normy_oczywiste=["a"] * 5, normy_nieoczywiste=["c"] * 3)
    rzadka = dict(_SUB_BAZA, normy_oczywiste=["a"], normy_nieoczywiste=["c"])
    r = DanacoRejestr(str(tmp_path), "II K 6/26"); r.init(metryka={"rezim": "karny"})
    r.zapisz_sekcje("subsumpcje", {"lista": [gesta, rzadka]}, etap="DanacoSubsumpcja")
    r.zapisz_sekcje("pvp", {"warianty": {"A": {}, "B": {}, "C": {}}}, etap="DanacoSubsumpcja")
    r.zapisz_sekcje("kandydaci_armaty",
                    {"decydujace": [{"ref": "p1", "uzasadnienie": "u" * 45},
                                    {"ref": "p2", "uzasadnienie": "u" * 45}],
                     "rezerwa_uzasadnienie": "r" * 30}, etap="DanacoSubsumpcja")
    raport = W.waliduj_etap(r._wczytaj_index(), "DanacoSubsumpcja")
    assert raport["status"] == "FAIL"
    assert any(b["prog"] == "min_norm_oczywistych_per_teza" and b["faktyczne"] == 1
               for b in raport["braki"])


def test_pokrycie_progow_obejmuje_gestosc_norm():
    # po naprawie progi gęstości NIE są już „luką bez producenta" — self-check pełny
    pokrycie = W.sprawdz_pokrycie_progow()
    assert pokrycie == {}, f"progi bez ekstraktora/luki: {pokrycie}"
    luki_ratio = W._LUKI_POKRYCIA.get("DanacoSubsumpcja", set())
    assert "min_norm_oczywistych_per_teza" not in luki_ratio
    assert "min_norm_nieoczywistych_per_teza" not in luki_ratio


# W-sekwencja-2 / W-glebia-5: DanacoArmata (druga postawa konfrontacji — punkty
# przecięcia z najsilniejszą linią przeciwnika) wcześniej nieobecna w domyślnym
# torze; synteza wybierała oś bez tego wkładu adwersaryjnego. Teraz jest w
# sekwencji pełnej (Contra ‖ Armata → Trigger) i delegowana w pętli (BEZ_PROGOW).

def test_armata_w_sekwencji_przed_synteza():
    s = RA.sekwencja_pelna()
    assert "DanacoArmata" in s
    assert s.index("DanacoContra") < s.index("DanacoArmata") < s.index("DanacoTrigger")


def test_armata_deleguje_sie_bez_falszywego_stopu(tmp_path):
    r = DanacoRejestr(str(tmp_path), "II K 7/26"); r.init(metryka={"rezim": "karny"})
    wynik = O.deleguj(str(tmp_path), "II K 7/26", "DanacoArmata")
    # scenariusz bez kontraktu progowego → aktywacja + ślad, DALEJ (nie twardy stop)
    assert wynik["decyzja"] == "DALEJ"
    assert wynik["ocena"]["status"] == "BEZ_PROGOW"
