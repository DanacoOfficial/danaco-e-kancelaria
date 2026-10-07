# -*- coding: utf-8 -*-
"""
HARNESS PARYTETU (F3) — per-komponent (A) vs per-etap (B) na SPRAWIE SYNTETYCZNEJ
================================================================================

Spec wiążący danaco-core-crs_PRZEBUDOWA_SPEC.md §F3:
„Parytet: harness porównuje wynik per-komponent vs per-etap na realnej/testowej
sprawie (te same artefakty, te same bramki)."

Ten test buduje JEDNĄ syntetyczną sprawę z reprezentatywnymi sekcjami (armata /
subsumpcje / dowody / ryzyko / lex / kontrargumenty / werdykt / pismo …) i
przepuszcza tok OBIEMA ścieżkami przebudowy 34→7:

  (A) PER-KOMPONENT — stara, sprawdzona ścieżka: `orchestrator.deleguj` (jeden
      komponent → jego agent → `walidatory_etapow.waliduj_etap`) oraz
      `orchestrator.petla_scenariusza` (pełna pętla po komponentach).
  (B) PER-ETAP — nowa ścieżka F1/F2: `orchestrator.deleguj_etap` (cały etap →
      jeden agent etapu na kontrakcie ZŁOŻONYM) oraz `orchestrator.petla_pipeline_etapy`
      (router 7 etapów Start→Renewal).

PORÓWNYWANE WYMIARY PARYTETU (po etapie):
  1. Te same SEKCJE WYMAGANE pokryte — suma `wymagane_sekcje` komponentów etapu (A)
     vs `wymagane_sekcje` kontraktu złożonego (B, z sekcjami vault etapu).
  2. Te same BRAMKI uruchomione per etap — suma bramek komponentów (A: KONTRAKTY +
     MODUL_SKILLE) vs `gate.uruchom(ktore=...)` w `deleguj_etap` (B).
  3. Ta sama DECYZJA ZBIORCZA (DALEJ / ZAWROC / CZEKA) per etap.
  4. BRAK UTRATY ATRYBUCJI — status per-moduł w B == status per-komponent w A
     (diagnostyka „która kompetencja oblała którą bramkę", spec §3).

Test jest READ-mostly + asercje parytetu. Jeśli parytet NIE jest pełny, NIE maskuje
— wypisuje konkretne ROZJAZDY (które etapy/bramki/sekcje się różnią i dlaczego)
przez `assert ..., komunikat`, więc niezgodność = czytelny FAIL, nie cicha zieleń.

WAŻNE — uczciwość pomiaru: obie ścieżki dostają TEN SAM `rygor` i TEN SAM index.
`deleguj_etap` domyślnie ma rygor 'STANDARD', `deleguj` — 'rygor'; harness podaje
jeden wspólny rygor jawnie, by porównanie nie myliło różnicy domyślnych z różnicą
ścieżek (LEX czyta progi per-rygor — różny rygor dałby pozorny rozjazd LEX).
"""
import pytest

from danaco_orchestrator import orchestrator as O
from danaco_kontrakty import etapy_runtime as ER
from danaco_kontrakty import kontrakty as K
from danaco_audit import walidatory_etapow as W


# ── Wspólny rygor dla OBU ścieżek (uczciwość pomiaru, patrz docstring) ─────────
RYGOR = "rygor"

# Etapy o niepustym składzie modułów (renewal ma sam DanacoTerminy = modul-skill).
ETAPY = list(ER.ETAPY_PIPELINE)


# ── Sprawa syntetyczna ZIELONA: wszystkie twarde kontrakty etapów przechodzą ──
# Reprezentatywne sekcje pokrywają cały pipeline (armata/subsumpcje/dowody/ryzyko/
# lex/kontrargumenty/werdykt/brief/pismo). Progi dobrane z zapasem ponad kontrakty
# (Diagnostic 30 faktów/15 dowodów/5 korelacji/18 znalezisk w 6 wymiarach; Studio
# ≤3 zdań warunkowych i ≤3 wypunktowań; LEX trace per-rygor). Wzorzec sekcji 1:1 z
# walidatory_etapow._idx_sonda (źródło prawdy kształtu danych walidatora).
def _seed_zielona(r):
    pismo_tekst = "\n".join(
        f"Powod wnosi o uniewinnienie oskarzonego punkt {i}" for i in range(40))
    sekcje = {
        "fakty": [{"id": f"F{i}"} for i in range(35)],
        "dowody": [{"id": f"D-{i:02d}"} for i in range(20)],
        "korelacje": [{"id": f"K{i}"} for i in range(6)],
        "dekonstrukcja": [{"wymiar": f"W{i}", "znaleziska": [1, 2, 3, 4]} for i in range(6)],
        "lex": {"gotowe": True},
        "cytaty": [{"art": "286"}],
        "pvp": {"warianty": {"A": {}, "B": {}, "C": {}}},
        "subsumpcje": {"lista": [{
            "norma_prawna": "art. 286 § 1 k.k.", "fakty": "x" * 40,
            "zrodla_dokumenty": ["D-01"], "skutek": "wnosze o uniewinnienie",
            "normy_oczywiste": ["a"] * 5, "normy_nieoczywiste": ["b"] * 3}]},
        "kandydaci_armaty": {
            "decydujace": [{"ref": "A1", "uzasadnienie": "u" * 60},
                           {"ref": "A2", "uzasadnienie": "u" * 60}],
            "rezerwa_uzasadnienie": "reszta to rezerwa", "lista": [{"id": "A1"}, {"id": "A2"}]},
        "contra": {"lista": [{} for _ in range(6)], "liczba": 6, "liczba_subsumpcji": 2},
        "kontrargumenty": {"lista": [{} for _ in range(6)], "liczba": 6, "liczba_subsumpcji": 2},
        "macierz_ryzyka": [{"id": f"R{i}"} for i in range(4)],
        "ryzyko": {"pozycje": [{"id": "R1"}]},
        "armata": {"armata_glowna": {"id": "G1", "sciezka": ["F", "N", "S"], "sila": 9}},
        "kreatywna": {
            "decydujace": [{"ref": "P1", "uzasadnienie": "u" * 60},
                           {"ref": "P2", "uzasadnienie": "u" * 60}],
            "rezerwa_uzasadnienie": "reszta rezerwa", "lista": [{"id": f"P{i}"} for i in range(20)]},
        "werdykt_sedziego": {"werdykt": "BRONI SIE",
                             "cios": {"ognisko": "N1",
                                      "podstawa": {"prowenancja": "art.286 k.k. baza"}}},
        "brief": {"elementy": list(range(11))},
        "pismo": {"tekst": pismo_tekst},
    }
    for nm, dane in sekcje.items():
        r.zapisz_sekcje(nm, dane, etap="seed_parytet")
    # LEX trace per-rygor (pokaz_artykul≥5, wzmocnij≥10, znajdz_linie≥3, pokaz_komentarz≥2);
    # ref unikalny, bo dopisz_lex_trace deduplikuje po treści (poza polem czasu).
    trace = ([{"metoda": "pokaz_artykul", "ref": f"a{i}"} for i in range(6)]
             + [{"metoda": "wzmocnij", "ref": f"w{i}"} for i in range(11)]
             + [{"metoda": "znajdz_linie", "ref": f"l{i}"} for i in range(4)]
             + [{"metoda": "pokaz_komentarz", "ref": f"k{i}"} for i in range(3)])
    r.dopisz_lex_trace(trace)


# ── Model PARYTETU ścieżki A liczony z TYCH SAMYCH danych źródła co B ─────────
# Mirror zachowania deleguj/deleguj_etap, ale z perspektywy PER-KOMPONENT: dla
# każdego modułu etapu liczymy status (waliduj_etap dla twardego kontraktu, inaczej
# BEZ_PROGOW jak deleguj()), sumujemy bramki i sekcje wymagane, i wyprowadzamy
# decyzję zbiorczą tą samą regułą co deleguj_etap. To jest „ścieżka A widziana per
# etap" — punkt odniesienia, względem którego mierzymy per-etap (B).
def _bramki_komponentu(klucz: str) -> set:
    s = set()
    if klucz in K.KONTRAKTY:
        s.update(K.KONTRAKTY[klucz].get("bramki", []))
    if klucz in K.MODUL_SKILLE:
        s.update(K.MODUL_SKILLE[klucz].get("bramki", []))
    return s


def _status_komponentu_A(idx, klucz: str) -> str:
    """Status komponentu w ścieżce A: twardy kontrakt → waliduj_etap; modul-skill
    (bez progów twardych) → BEZ_PROGOW (jak deleguj() dla warstwy 'modul')."""
    if klucz in W.K.KONTRAKTY:
        return W.waliduj_etap(idx, klucz, RYGOR).get("status")
    return "BEZ_PROGOW"


def _profil_A(idx, etap: str) -> dict:
    """Profil etapu policzony ścieżką PER-KOMPONENT (A) — sekcje/bramki/decyzja/status.

    `per_modul` niesie dla każdego komponentu {status, twardy_kontrakt} — twardy =
    komponent z kontraktem progowym (K.KONTRAKTY), inaczej modul-skill bez progów.
    Decyzja zbiorcza A wyprowadzona TĄ SAMĄ regułą co deleguj_etap (FAIL→ZAWROC;
    POMINIETY twardego→CZEKA; inaczej DALEJ)."""
    moduly = ER.kontrakt_etapu(etap)["moduly"]
    bramki = set()
    sekcje: list[str] = []
    per_modul: dict[str, dict] = {}
    jest_fail = False
    jest_czeka_twardy = False
    for klucz in moduly:
        bramki |= _bramki_komponentu(klucz)
        twardy = klucz in W.K.KONTRAKTY
        if twardy:
            for s in K.KONTRAKTY[klucz].get("wymagane_sekcje", []):
                if s not in sekcje:
                    sekcje.append(s)
        st = _status_komponentu_A(idx, klucz)
        per_modul[klucz] = {"status": st, "twardy_kontrakt": twardy}
        if st == W.FAIL:
            jest_fail = True
        elif st == W.POMINIETY and twardy:
            jest_czeka_twardy = True
    decyzja = "ZAWROC" if jest_fail else ("CZEKA" if jest_czeka_twardy else "DALEJ")
    return {"moduly": moduly, "bramki": sorted(bramki), "sekcje_wymagane": sekcje,
            "decyzja": decyzja, "per_modul": per_modul}


def _profil_B(kat, syg, etap: str) -> dict:
    """Profil etapu policzony ścieżką PER-ETAP (B) — z deleguj_etap (kontrakt złożony)."""
    w = O.deleguj_etap(str(kat), syg, etap, rygor=RYGOR)
    assert "_blad" not in w, (etap, w)
    per_modul = {k: {"status": v["status"], "twardy_kontrakt": v["twardy_kontrakt"]}
                 for k, v in w["ocena"]["per_modul"].items()}
    bramki_gate = None
    if isinstance(w.get("gate"), dict):
        bramki_gate = w["gate"].get("zakres")
    return {"moduly": list(w["moduly"]),
            "bramki": sorted(w["ocena"]["bramki"]),
            "bramki_gate": bramki_gate,
            "sekcje_wymagane": list(w["kontrakt_zlozony"]["wymagane_sekcje"]),
            "decyzja": w["decyzja"],
            "per_modul": per_modul}


# ──────────────────────────────────────────────────────────────────────────────
#  ASERCJE PARYTETU (zielona sprawa: pełny przelot obu ścieżek)
# ──────────────────────────────────────────────────────────────────────────────

def test_parytet_decyzja_zbiorcza_per_etap(sprawa):
    """(3) Ta sama DECYZJA ZBIORCZA per etap (DALEJ/ZAWROC/CZEKA) w A i B."""
    kat, syg, r = sprawa
    _seed_zielona(r)
    idx = r._wczytaj_index()
    rozjazdy = []
    for etap in ETAPY:
        a = _profil_A(idx, etap)["decyzja"]
        b = _profil_B(kat, syg, etap)["decyzja"]
        if a != b:
            rozjazdy.append(f"{etap}: A={a} vs B={b}")
    assert not rozjazdy, "ROZJAZD decyzji zbiorczej per etap: " + "; ".join(rozjazdy)


def test_parytet_atrybucja_modulow_twardych(sprawa):
    """(4a) BRAK UTRATY ATRYBUCJI — moduły TWARDE (z kontraktem progowym): status
    per-moduł w B == status per-komponent w A, moduł po module.

    To rdzeń spec §3 — diagnostyka „która kompetencja oblała którą bramkę" musi
    przetrwać scalenie 34→7. Dla modułów twardych (Case/Diagnostic/Lex/Ratio/Flow/
    Contra/Trigger/Studio/Reach) parytet statusu jest PEŁNY i tu go egzekwujemy. Te
    same moduły WŁĄCZONE w obu ścieżkach (zbiór i — niejawnie — kolejność)."""
    kat, syg, r = sprawa
    _seed_zielona(r)
    idx = r._wczytaj_index()
    rozjazdy = []
    for etap in ETAPY:
        pa = _profil_A(idx, etap)["per_modul"]
        pb = _profil_B(kat, syg, etap)["per_modul"]
        if set(pa) != set(pb):
            rozjazdy.append(f"{etap}: zbior modulow A={sorted(pa)} vs B={sorted(pb)}")
            continue
        for klucz in pa:
            if not pa[klucz]["twardy_kontrakt"]:
                continue  # moduły miękkie — osobny test (znana, łagodna rozbieżność)
            if pa[klucz]["status"] != pb[klucz]["status"]:
                rozjazdy.append(
                    f"{etap}/{klucz}: A={pa[klucz]['status']} vs B={pb[klucz]['status']}")
    assert not rozjazdy, "ROZJAZD atrybucji modulow twardych: " + "; ".join(rozjazdy)


def test_parytet_moduly_miekkie_etykieta_pelny(sprawa):
    """(4b) PARYTET PEŁNY etykiety dla modułów MIĘKKICH (modul-skille bez progów).

    Po wyrównaniu (F3): `deleguj_etap` traktuje moduł-skill bez twardego kontraktu
    TAK SAMO jak stara `deleguj()` — status BEZ_PROGOW (nie POMINIETY), decyzja
    pomijalna. Rozjazd etykiety z F3 ZAMKNIĘTY: A==B==BEZ_PROGOW moduł po module,
    a decyzja zbiorcza etapu nadal identyczna.

    Strażnik DWÓCH regresów: (1) gdyby ktoś cofnął `deleguj_etap` do `waliduj_etap`
    dla modułów miękkich (POMINIETY) — łapiemy regres etykiety; (2) gdyby miękki
    moduł zaczął zmieniać decyzję zbiorczą etapu — łapiemy regres decyzji."""
    kat, syg, r = sprawa
    _seed_zielona(r)
    idx = r._wczytaj_index()
    znalezione_miekkie = 0
    for etap in ETAPY:
        pa = _profil_A(idx, etap)["per_modul"]
        pb = _profil_B(kat, syg, etap)["per_modul"]
        for klucz, a in pa.items():
            if a["twardy_kontrakt"]:
                continue
            znalezione_miekkie += 1
            b = pb[klucz]
            # PARYTET PEŁNY: A=B=BEZ_PROGOW (moduł-skill pomijalny w obu ścieżkach)
            assert a["status"] == "BEZ_PROGOW", (etap, klucz, a)
            assert b["status"] == "BEZ_PROGOW", (etap, klucz, b)
            assert b["twardy_kontrakt"] is False
        # decyzja zbiorcza etapu identyczna w A i B
        assert _profil_A(idx, etap)["decyzja"] == _profil_B(kat, syg, etap)["decyzja"], etap
    # Sprawa syntetyczna MUSI zawierać moduły miękkie (inaczej test nic nie świadczy).
    assert znalezione_miekkie >= 5, \
        f"sprawa syntetyczna nie pokryła modułów miękkich (znaleziono {znalezione_miekkie})"


def test_parytet_bramki_per_etap(sprawa):
    """(2) Te same BRAMKI uruchomione per etap.

    A: suma bramek komponentów (KONTRAKTY + MODUL_SKILLE — obie warstwy, bo
    `kontrakt_etapu` tak sumuje). B: bramki kontraktu złożonego ORAZ realny zakres
    `gate.uruchom`. Sprawdzamy oba: deklarację (ocena.bramki) i wykonanie (gate.zakres)."""
    kat, syg, r = sprawa
    _seed_zielona(r)
    idx = r._wczytaj_index()
    rozjazdy = []
    for etap in ETAPY:
        a = _profil_A(idx, etap)["bramki"]
        b = _profil_B(kat, syg, etap)
        if a != b["bramki"]:
            rozjazdy.append(f"{etap}: deklaracja A={a} vs B={b['bramki']}")
        # Realny audyt: gate.uruchom dostał DOKŁADNIE bramki etapu (sortowane wg str
        # jak w gate.uruchom/test_deleguj_etap). Etap zawsze ma >=1 bramkę.
        if b["bramki"] and b["bramki_gate"] is not None:
            oczek = sorted(b["bramki"], key=str)
            if b["bramki_gate"] != oczek:
                rozjazdy.append(f"{etap}: gate.zakres B={b['bramki_gate']} != bramki etapu {oczek}")
    assert not rozjazdy, "ROZJAZD bramek per etap: " + "; ".join(rozjazdy)


def test_parytet_sekcje_wymagane_pokryte(sprawa):
    """(1) Te same SEKCJE WYMAGANE pokryte.

    Kontrakt złożony (B) celowo DOKŁADA sekcje_vault etapu do sumy wymagane_sekcje
    komponentów (etapy_runtime._suma_sekcji) — to ROZSZERZENIE, nie utrata: każda
    sekcja wymagana w A MUSI być nadal wymagana w B (superset). Parytet pokrycia =
    B ⊇ A. Brakująca w B sekcja z A byłaby realną utratą wymogu → rozjazd."""
    kat, syg, r = sprawa
    _seed_zielona(r)
    idx = r._wczytaj_index()
    rozjazdy = []
    for etap in ETAPY:
        a = set(_profil_A(idx, etap)["sekcje_wymagane"])
        b = set(_profil_B(kat, syg, etap)["sekcje_wymagane"])
        utracone = a - b
        if utracone:
            rozjazdy.append(f"{etap}: sekcje wymagane w A a NIEobecne w B: {sorted(utracone)}")
    assert not rozjazdy, "ROZJAZD pokrycia sekcji wymaganych (B nie jest supersetem A): " \
        + "; ".join(rozjazdy)


def test_parytet_caly_pipeline_decyzja_koncowa(sprawa):
    """Pełny przelot OBU ścieżek na zielonej sprawie → ta sama decyzja końcowa DALEJ.

    B: `petla_pipeline_etapy` (router 7 etapów + próbny sąd po 'strategia').
    A: `petla_scenariusza` po sekwencji komponentów WYWIEDZIONEJ z tego samego
    składu etapów (te same moduły, ta sama kolejność Start→Renewal). Checkpointy
    wyłączone w A (przebieg automatyczny); w B orchestrator rozstrzyga bramki SAM
    (armata + werdykt BRONI SIE zaseedowane). Obie ścieżki mają dojść do końca DALEJ."""
    kat, syg, r = sprawa
    _seed_zielona(r)

    # B — pełny router etapowy.
    wynik_B = O.petla_pipeline_etapy(str(kat), syg, rygor=RYGOR)
    assert wynik_B["tryb"] == "etapy"

    # A — sekwencja komponentów wywiedziona z kontraktów złożonych etapów (te same
    # moduły WŁĄCZONE, w kolejności pipeline). Komponenty bez twardego kontraktu idą
    # BEZ_PROGOW (DALEJ) — jak w produkcyjnej petla_scenariusza.
    sekw_A: list[str] = []
    for etap in ETAPY:
        for k in ER.kontrakt_etapu(etap)["moduly"]:
            if k not in sekw_A:
                sekw_A.append(k)
    # PETLA_MAX_KROKOW nie może uciąć sesji w teście parytetu (sekwencja > limitu).
    import danaco_orchestrator.orchestrator as _Omod
    _stary_limit = _Omod.PETLA_MAX_KROKOW
    _Omod.PETLA_MAX_KROKOW = 0
    try:
        wynik_A = O.petla_scenariusza(str(kat), syg, sekwencja=sekw_A,
                                      rygor=RYGOR, checkpointy=False)
    finally:
        _Omod.PETLA_MAX_KROKOW = _stary_limit

    # Parytet decyzji końcowej: obie ścieżki DALEJ (pełny przelot zielonej sprawy).
    assert wynik_B["decyzja_koncowa"] == "DALEJ", \
        f"B nie ukończył pipeline: {wynik_B.get('decyzja_koncowa')} na {wynik_B.get('zatrzymano_na')}"
    assert wynik_B["stan_pipeline"] == O.PIPELINE_UKONCZONY
    assert wynik_A["decyzja_koncowa"] == "DALEJ", (
        f"A (per-komponent) nie ukończył: {wynik_A.get('decyzja_koncowa')} na "
        f"{wynik_A.get('zatrzymano_na')} — ocena: "
        f"{[(k['komponent'], k['decyzja']) for k in wynik_A['kroki']]}")
    assert wynik_B["decyzja_koncowa"] == wynik_A["decyzja_koncowa"]


# ──────────────────────────────────────────────────────────────────────────────
#  ASERCJE PARYTETU NA ROZJEŹDZIE: ten sam BRAK w A musi dać ten sam STOP w B
# ──────────────────────────────────────────────────────────────────────────────

def test_parytet_brak_diagnostyki_zawraca_obie_sciezki(sprawa):
    """Gdy moduł twardy oblewa próg (DanacoDiagnostic FAIL), OBIE ścieżki ZAWRACAJĄ
    na tym samym etapie/komponencie — parytet zachowania na braku danych.

    Sprawa zielona, ale BEZ sekcji 'fakty'/'dowody' → Diagnostic FAIL. W B etap
    'akta' = ZAWROC; w A komponent DanacoDiagnostic = ZAWROC. Ten sam punkt utraty."""
    kat, syg, r = sprawa
    _seed_zielona(r)
    # Skasuj wkład diagnostyki (nadpisz pustką) — Diagnostic oblewa progi ilościowe.
    r.zapisz_sekcje("fakty", [], etap="parytet_pusto")
    r.zapisz_sekcje("dowody", [], etap="parytet_pusto")
    idx = r._wczytaj_index()

    # A: status komponentu Diagnostic
    a_diag = _status_komponentu_A(idx, "DanacoDiagnostic")
    # B: decyzja etapu akta + atrybucja Diagnostic
    b = _profil_B(kat, syg, "akta")
    assert a_diag == W.FAIL, f"A: Diagnostic miał oblać próg, jest {a_diag}"
    assert b["per_modul"]["DanacoDiagnostic"]["status"] == W.FAIL
    assert b["decyzja"] == "ZAWROC"
    # decyzja zbiorcza A dla etapu 'akta' też ZAWROC (parytet)
    assert _profil_A(idx, "akta")["decyzja"] == "ZAWROC"


def test_parytet_sedzia_w_etapie_sad_probny_sad_po_nim(sprawa):
    """Kanon GEN3 (v1.2.0): DanacoSedzia jest komponentem WŁASNEGO etapu `sad`
    (nie strategii). Router uruchamia PRÓBNY SĄD (krok Orchestratora, bramka 9) PO
    delegacji etapu `sad`, a PRZED `redakcja` — sekwencja strategia → sad →
    (probny_sad) → redakcja."""
    kat, syg, r = sprawa
    _seed_zielona(r)
    assert "DanacoSedzia" not in ER.kontrakt_etapu("strategia")["moduly"]
    assert "DanacoSedzia" in ER.kontrakt_etapu("sad")["moduly"]
    # W B router uruchamia próbny sąd PO etapie 'sad' jako krok Orchestratora.
    wynik_B = O.petla_pipeline_etapy(str(kat), syg, rygor=RYGOR)
    slad = [e.get("etap") for e in wynik_B["etapy"]]
    assert "probny_sad" in slad
    assert (slad.index("strategia") < slad.index("sad")
            < slad.index("probny_sad") < slad.index("redakcja"))


def test_parytet_addytywnosc_obie_sciezki_istnieja(monkeypatch, sprawa):
    """Strażnik współistnienia: po CUTOVER F4 obie ścieżki nadal ŻYJĄ — stara (A)
    jako wewnętrzne źródło i wentyl rollbacku, nowa (B) jako domyślna. Parytet to
    porównanie DWÓCH żywych dróg, nie skasowanie jednej."""
    assert callable(O.deleguj) and callable(O.petla_scenariusza)      # A — nieusunięta
    assert callable(O.deleguj_etap) and callable(O.petla_pipeline_etapy)  # B — domyślna
    kat, syg, r = sprawa
    # CUTOVER: domyślna ścieżka pipeline() bez flagi = ETAPY (B) — 'tryb':'etapy'.
    monkeypatch.delenv("DANACO_PIPELINE", raising=False)
    domyslny = O.pipeline(str(kat), syg, wymus_etapy=True)
    assert domyslny.get("tryb") == "etapy"
    # ROLLBACK awaryjny (env=komponenty) nadal prowadzi do starej (A) — kształt klasyczny.
    monkeypatch.setenv("DANACO_PIPELINE", "komponenty")
    rollback = O.pipeline(str(kat), syg, sekwencja=["DanacoWszczecie"], checkpointy=False)
    assert rollback.get("tryb") != "etapy" and "kroki" in rollback
