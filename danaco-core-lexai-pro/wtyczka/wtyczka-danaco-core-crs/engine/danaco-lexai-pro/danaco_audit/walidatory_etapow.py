#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoWalidatoryEtapow — wymuszanie kontraktów etapów (Danaco Core CRS Pro)
=========================================================================

Kod wymuszający PEŁNY ZAKRES analiz. Dla każdego etapu sprawdza nad .danaco-index:
  - obecność wymaganych sekcji,
  - progi liczbowe kontraktu (także per rygor),
  - reguły strukturalne (role w reżimie, kotwica 5-el., wymiary itd.).

Honestnie: brak danych = POMINIETY (nie udaje PASS). Zwraca strukturalny raport
z dokładną informacją „wymagane vs faktyczne" — żeby model wiedział, czego dołożyć.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU.parent))

from danaco_kontrakty import kontrakty as K  # noqa: E402
from danaco_wspolne import role_stron, enumy, progi  # noqa: E402
from danaco_wspolne.typy import RaportWalidacjiEtapu  # noqa: E402 — tylko anotacje

PASS, FAIL, POMINIETY = "PASS", "FAIL", "POMINIETY"

# Heurystyki lintu pisma (DanacoStudio / PISMO_LINT) — wymuszanie progów redakcyjnych.
_RE_ROLA = re.compile(
    r"\b(pow[oó]d\w*|pozwan\w*|oskar[zż]on\w*|obwinion\w*|pokrzywdzon\w*|skar[zż][aą]c\w*"
    r"|wnioskodawc\w*|uczestni\w*|wierzyciel\w*|d[lł]u[zż]nik\w*|stron[ayęie]\w*"
    r"|pe[lł]nomocni\w*|obro[nń]c\w*|oskar[zż]yciel\w*)", re.IGNORECASE)
_RE_WARUNEK = re.compile(
    r"\b(je[zż]eli|je[sś]li|gdyby|o ile|w przypadku gdy|pod warunkiem|w razie gdyby)\b",
    re.IGNORECASE)
_RE_BULLET = re.compile(r"^\s*([-*•·–]|\d+[.)]|[a-zA-Z]\))\s+")


# Aliasy nazw sekcji konsument↔producent (audyt v2 #8, klasa #1): walidator
# czytał sekcje pod nazwami, których producent nie zapisuje — np. 'contra' gdy
# DanacoContra zapisuje 'kontrargumenty', 'pvp' gdy DanacoSubsumpcja zapisuje
# 'sciezki_wygrywajace', 'macierz_ryzyka' gdy in-process zapisuje 'ryzyka'.
# Skutkiem był cichy 0 progu albo POMINIETY etapu (atrapa „przeszedł"). Czytamy
# pierwszą NIEPUSTĄ sekcję spośród aliasów (oba kształty są zgodne).
_SEKCJA_ALIASY = {
    "contra": ("contra", "kontrargumenty"),
    "pvp": ("pvp", "sciezki_wygrywajace"),
    "macierz_ryzyka": ("macierz_ryzyka", "ryzyka"),
    "subsumpcje": ("subsumpcje", "subsumpcja_kotwice"),
}

# Pojęcia nieostre wymagające progu uznania w kotwicy (spójne z
# danaco_ratio.waliduj_pelna_kotwica_subsumpcji).
_POJECIA_NIEOSTRE = (
    'rażące', 'rażąca', 'istotn', 'uzasadnion', 'wystarczając', 'nadmiern',
    'należyt', 'dobre obyczaj', 'interes publiczn', 'celow', 'umyśln',
    'niedbałość', 'staranność',
)
_RE_DOC_ID = re.compile(r'\bD-\d{2,3}\b')

# Pola subsumpcji niosące GĘSTOŚĆ prawną per teza (W-lex-4 / W-bramki-7): listy
# norm bazowych/oczywistych i dodatkowych/nieoczywistych zakotwiczonych pod tezą.
# Producent (DanacoSubsumpcja) wpisuje je do każdej subsumpcji; gdy obecne, walidator
# liczy najsłabszą tezę (minimum norm po wszystkich subsumpcjach) jako podłogę
# gęstości — zamiast cicho pomijać próg i zarazem deklarować go „egzekwowany
# kodem". Aliasy obejmują kanoniczne nazwania z instrukcji DanacoSubsumpcja.
_POLA_NORM_OCZYWISTYCH = ("normy_oczywiste", "normy_bazowe", "normy_glowne")
_POLA_NORM_NIEOCZYWISTYCH = ("normy_nieoczywiste", "normy_dodatkowe", "normy_pomocnicze")


def _ile_norm(sub: dict, pola: tuple) -> "int | None":
    """Liczba norm zadeklarowanych w subsumpcji pod jednym z pól `pola`.

    None gdy ŻADNE pole gęstości nie występuje (model nie produkuje tej warstwy —
    nie karzemy fałszywym FAIL); int (także 0) gdy pole obecne (pusta lista = 0
    norm, realny brak gęstości). Wartość skalarna/string liczona jako 1."""
    if not isinstance(sub, dict):
        return None
    obecne = False
    suma = 0
    for p in pola:
        if p in sub:
            obecne = True
            v = sub.get(p)
            if isinstance(v, (list, tuple, set)):
                suma += len(v)
            elif v:
                suma += 1
    return suma if obecne else None


def _gestosc_norm_per_teza(subs: list, pola: tuple) -> "int | None":
    """Podłoga gęstości norm: MINIMUM liczby norm po wszystkich tezach (najsłabsza
    teza decyduje). None gdy ŻADNA teza nie niesie warstwy gęstości (gap produkcji,
    sygnalizowany osobno), by nie tworzyć fałszywego FAIL dla starych danych."""
    wartosci = [n for n in (_ile_norm(s, pola) for s in subs) if n is not None]
    return min(wartosci) if wartosci else None


def _dane(idx, nazwa):
    sek = idx.get("sekcje", {})
    for n in _SEKCJA_ALIASY.get(nazwa, (nazwa,)):
        d = (sek.get(n) or {}).get("dane")
        if d is not None:
            return d
    # Metryka ma kanoniczne miejsce TOP-LEVEL (rejestr.init); sekcja 'metryka' to
    # wariant zapisu ręcznego. Walidator czyta oba — to samo źródło co gate0/gate1.
    if nazwa == "metryka":
        return idx.get("metryka") or None
    return None


def _lista_z(sekcja):
    """Zwraca listę pozycji z sekcji o dwóch kształtach: lista albo {'lista': [...]}."""
    if isinstance(sekcja, list):
        return sekcja
    if isinstance(sekcja, dict):
        v = sekcja.get("lista")
        if isinstance(v, list):
            return v
    return []


def _elementy_kotwicy(sub: dict) -> int:
    """Liczba wypełnionych elementów pełnej kotwicy subsumpcji (0–5):
    norma + próg uznania (warunkowy) + fakt + dowód + skutek. Tolerancyjnie:
    gdy norma nie ma pojęcia nieostrego, próg jest spełniony z definicji
    (nie tworzymy fałszywego FAIL dla tez bez pojęć nieostrych)."""
    if not isinstance(sub, dict):
        return 0
    norma = str(sub.get("norma_prawna") or "").strip()
    fakty = str(sub.get("fakty") or "").strip()
    zrodla = sub.get("zrodla_dokumenty") or []
    skutek = str(sub.get("skutek") or sub.get("zadanie_procesowe")
                 or sub.get("wynik") or "").strip()
    prog_wymagany = any(p in norma.lower() for p in _POJECIA_NIEOSTRE)
    # próg liczony tylko gdy jest norma (pusta subsumpcja = 0 elementów, nie 1)
    prog_ok = bool(norma) and ((not prog_wymagany)
                               or bool(sub.get("prog_uznania")
                                       or sub.get("kryterium_orzecznicze")))
    el = 0
    el += 1 if norma else 0
    el += 1 if prog_ok else 0
    el += 1 if fakty else 0
    el += 1 if (zrodla or _RE_DOC_ID.search(fakty)) else 0
    el += 1 if skutek else 0
    return el


def _armata_glowna_liczba(idx) -> int:
    """Liczba armat GŁÓWNYCH (DanacoTrigger). Producent zapisuje armata_glowna
    jako pojedynczą ścieżkę (dict) lub listę — liczymy poprawnie, by górny próg
    (max=2) nie generował fałszywego FAIL przy len(dict)=4 (poprzedni błąd)."""
    arm = _dane(idx, "armata")
    if isinstance(arm, list):          # luźny/legacy kształt: lista kandydatów
        return len(arm)
    if isinstance(arm, dict):
        glowna = arm.get("armata_glowna")
        if isinstance(glowna, list):
            return len(glowna)
        if glowna:
            return 1
    return 0


def _ile(idx, nazwa):
    d = _dane(idx, nazwa)
    if isinstance(d, list):
        return len(d)
    if isinstance(d, dict):
        return int(d.get("liczba", len(d.get("lista", d))))
    return 0


def _ile_trace(idx, metoda):
    return sum(1 for t in idx.get("lex_trace", []) if t.get("metoda") == metoda)


def _test_selekcji(idx, sekcja_nazwa: str) -> list[dict]:
    """Test selekcji (scope 3): bramką jest TRAFNOŚĆ wyboru, nie wolumen.

    W sekcji musi być wskazanie ≥ `min_decydujacych` pozycji DECYDUJĄCYCH o wyniku
    (`decydujace: [{ref, uzasadnienie}, ...]`), każda z uzasadnieniem, oraz
    `rezerwa_uzasadnienie` — czemu reszta to rezerwa. Liczba pozycji (podłoga)
    sprawdzana osobno progami objętości; tu nie liczymy — wymuszamy wybór i jego
    uzasadnienie. Zwraca braki (kierunek 'selekcja')."""
    braki = []
    d = _dane(idx, sekcja_nazwa)
    wybor = d.get("decydujace") if isinstance(d, dict) else None
    if not isinstance(wybor, list) or len(wybor) < progi.SELEKCJA["min_decydujacych"]:
        braki.append({"prog": f"{sekcja_nazwa}.decydujace", "kierunek": "selekcja",
                      "wymagane": (f"≥ {progi.SELEKCJA['min_decydujacych']} pozycje wskazane "
                                   "jako realnie zmieniające wynik"),
                      "faktyczne": (len(wybor) if isinstance(wybor, list) else "brak")})
        return braki
    for i, w in enumerate(wybor, 1):
        u = (w.get("uzasadnienie") if isinstance(w, dict) else "") or ""
        if len(str(u).strip()) < progi.SELEKCJA["min_uzasadnienie_decyzji_znakow"]:
            braki.append({"prog": f"{sekcja_nazwa}.decydujace[{i}].uzasadnienie",
                          "kierunek": "selekcja",
                          "wymagane": (f"≥ {progi.SELEKCJA['min_uzasadnienie_decyzji_znakow']} zn. "
                                       "(czemu ta pozycja zmienia wynik)"),
                          "faktyczne": len(str(u).strip())})
    rez = d.get("rezerwa_uzasadnienie") if isinstance(d, dict) else None
    if not str(rez or "").strip():
        braki.append({"prog": f"{sekcja_nazwa}.rezerwa_uzasadnienie", "kierunek": "selekcja",
                      "wymagane": "uzasadnij, czemu reszta to rezerwa", "faktyczne": "brak"})
    return braki


# ── ekstraktory faktycznych wartości progów per etap ──
def _ekstraktory(etap, idx):
    if etap == "DanacoDiagnostic":
        dek = _dane(idx, "dekonstrukcja")
        licz = ([len(w.get("znaleziska", []) or []) for w in dek if isinstance(w, dict)]
                if isinstance(dek, list) else [])
        return {
            "min_faktow": _ile(idx, "fakty"),
            "min_dowodow": _ile(idx, "dowody"),
            "min_korelacji_krossdok": _ile(idx, "korelacje"),
            "min_znalezisk_dekonstrukcji": sum(licz) or _ile(idx, "dekonstrukcja"),
            # audyt v2 #8: 6 wymiarów + min. znalezisk per wymiar wcześniej cicho
            # pomijane — 18 znalezisk w 1 wymiarze przechodziło jako PASS.
            "liczba_wymiarow_dekonstrukcji": sum(1 for n in licz if n > 0),
            "min_znalezisk_per_wymiar": (min(licz) if licz else 0),
        }
    if etap == "DanacoSubsumpcja":
        # PVP w sekcji 'pvp' (claude) ALBO 'sciezki_wygrywajace' (in-process) —
        # alias w _dane. Kształt: {warianty: {A,B,C}} → liczba wariantów.
        pvp_dane = _dane(idx, "pvp") or {}
        warianty = pvp_dane.get("warianty", []) if isinstance(pvp_dane, dict) else []
        pvp = len(warianty) if hasattr(warianty, "__len__") else 0
        subs = _lista_z(_dane(idx, "subsumpcje"))
        elem = [_elementy_kotwicy(s) for s in subs]
        wynik = {
            "min_wariantow_pvp": pvp,
            "min_kandydatow_armaty": _ile(idx, "kandydaci_armaty"),
            # audyt v2 #8: kotwica 5-elementowa wcześniej niewymuszana na etapie —
            # bramką jest NAJSŁABSZA teza (min liczby elementów po wszystkich tezach).
            "min_elementow_kotwicy": (min(elem) if elem else 0),
        }
        # GĘSTOŚĆ PRAWNA per teza (W-lex-4 / W-bramki-7): próg ≥5 norm oczywistych
        # i ≥3 nieoczywistych per teza był deklarowany w kontrakcie ORAZ ogłaszany
        # jako „egzekwowany kodem", a walidator etapu go nie liczył (cicha luka).
        # Teraz, gdy subsumpcja niesie warstwę norm (pola _POLA_NORM_*), bramką jest
        # najsłabsza teza (minimum). Gdy ŻADNA subsumpcja nie produkuje tej warstwy,
        # klucz NIE jest emitowany — pętla progów go pomija (brak fałszywego FAIL dla
        # starych danych), a luka jest jawna w _LUKI_POKRYCIA jako „gap produkcji".
        gest_ocz = _gestosc_norm_per_teza(subs, _POLA_NORM_OCZYWISTYCH)
        gest_nieocz = _gestosc_norm_per_teza(subs, _POLA_NORM_NIEOCZYWISTYCH)
        if gest_ocz is not None:
            wynik["min_norm_oczywistych_per_teza"] = gest_ocz
        if gest_nieocz is not None:
            wynik["min_norm_nieoczywistych_per_teza"] = gest_nieocz
        return wynik
    if etap == "DanacoContra":
        kontr = _dane(idx, "contra")   # alias → 'kontrargumenty'
        liczba = _ile(idx, "contra")
        liczba_sub = (kontr.get("liczba_subsumpcji", 0)
                      if isinstance(kontr, dict) else 0)
        # gęstość per teza (audyt v2 #8 „gęstość kontrargumentów niewymuszane");
        # gdy brak info o liczbie tez — nie karz (per_teza = liczba).
        per_teza = (liczba // liczba_sub) if liczba_sub else liczba
        return {
            "min_kontrargumentow": liczba,
            "min_pozycji_macierzy_ryzyka": _ile(idx, "macierz_ryzyka"),
            "min_kontrargumentow_per_teza": per_teza,
        }
    if etap == "DanacoFlow":
        return {"min_propozycji_lacznie": _ile(idx, "kreatywna")}
    if etap == "DanacoTrigger":
        n = _armata_glowna_liczba(idx)
        # audyt v2 #29: górny limit (max=2) wcześniej niewymuszony — >2 armaty
        # główne przechodziły mimo zakazu „rozmycia strategii".
        return {
            "min_kandydatow_armaty_glownej": n,
            "max_kandydatow_armaty_glownej": n,
        }
    if etap == "DanacoStudio":
        fakt = {}
        brief = _dane(idx, "brief")
        if isinstance(brief, dict):
            elementy = brief.get("elementy")
            fakt["liczba_elementow_briefu"] = (len(elementy) if isinstance(elementy, list)
                                               else int(brief.get("liczba_elementow", 0)))
        pismo = _dane(idx, "pismo")
        tekst = ""
        if isinstance(pismo, dict):
            tekst = pismo.get("tekst") or pismo.get("proza") or ""
        if isinstance(tekst, str) and tekst.strip():
            linie = [l for l in tekst.splitlines() if l.strip()]
            fakt["min_linii_pisma"] = len(linie)
            fakt["min_odwolan_do_rol_stron"] = len(_RE_ROLA.findall(tekst))
            fakt["max_zdan_warunkowych"] = len(_RE_WARUNEK.findall(tekst))
            fakt["max_linii_wypunktowanych"] = sum(1 for l in linie if _RE_BULLET.match(l))
        return fakt
    return {}


def waliduj_etap(idx: dict, etap: str, rygor: str = "rygor") -> RaportWalidacjiEtapu:
    """Waliduje sprawę względem kontraktu etapu. Zwraca strukturalny raport."""
    if etap not in K.KONTRAKTY:
        return {"etap": etap, "status": POMINIETY, "uwagi": [f"nieznany etap: {etap}"]}
    kontr = K.KONTRAKTY[etap]
    braki, uwagi = [], []

    # 1) wymagane sekcje
    wym_sek = kontr.get("wymagane_sekcje", [])
    brak_sekcji = [s for s in wym_sek if _dane(idx, s) is None]
    # etap nierozpoczety: wszystkie wymagane sekcje nieobecne -> POMINIETY
    if wym_sek and len(brak_sekcji) == len(wym_sek):
        return {"etap": etap, "status": POMINIETY,
                "uwagi": [f"etap nierozpoczety — brak sekcji: {', '.join(wym_sek)}"],
                "wymagane_sekcje": wym_sek}

    # 2) progi stałe
    fakt = _ekstraktory(etap, idx)
    # DanacoStudio nie ma wymaganych sekcji-kotwic — bez briefu i pisma nie ma czego walidować
    if etap == "DanacoStudio" and not fakt:
        return {"etap": etap, "status": POMINIETY,
                "uwagi": ["brak briefu i pisma do walidacji"]}
    for klucz, wym in kontr.get("progi", {}).items():
        if klucz not in fakt:
            continue
        fa = fakt[klucz]
        if klucz.startswith("max_"):
            if fa > wym:  # próg górny: przekroczenie = brak
                braki.append({"prog": klucz, "wymagane": wym, "faktyczne": fa, "kierunek": "max"})
        elif fa < wym:
            braki.append({"prog": klucz, "wymagane": wym, "faktyczne": fa})

    # 3) progi per rygor (LEX, kreatywna)
    if "progi_per_rygor" in kontr:
        prg = kontr["progi_per_rygor"].get(rygor) or kontr["progi_per_rygor"].get("rygor", {})
        if etap == "DanacoLex":
            for metoda, wym in prg.items():
                fa = _ile_trace(idx, metoda)
                if fa < wym:
                    braki.append({"prog": f"LEX.{metoda}", "wymagane": wym, "faktyczne": fa, "rygor": rygor})
        elif etap == "DanacoFlow":
            wym = prg.get("min_propozycji_lacznie", 0)
            fa = _ile(idx, "kreatywna")
            if fa < wym:
                braki.append({"prog": "min_propozycji_lacznie", "wymagane": wym, "faktyczne": fa, "rygor": rygor})

    # 3b) Test selekcji (scope 3): liczba zostaje podłogą (progi objętości wyżej),
    # bramką przejścia jest TRAFNOŚĆ wyboru. Flow: które propozycje realnie zmieniają
    # wynik. Ratio: które ścieżki (kandydaci armaty) decydują. Uruchamiany dopiero
    # gdy sekcja istnieje (nie zmienia POMINIETY dla etapu nierozpoczętego).
    if etap == "DanacoFlow" and _dane(idx, "kreatywna") is not None:
        braki.extend(_test_selekcji(idx, "kreatywna"))
    if etap == "DanacoSubsumpcja" and _dane(idx, "kandydaci_armaty") is not None:
        braki.extend(_test_selekcji(idx, "kandydaci_armaty"))

    # 4) DanacoSedzia — werdykt jakościowy BEZ progu ilościowego: kontrola STRUKTURY
    # (poprawny werdykt + cios z prowenancją), nie liczby kontrargumentów. To jest
    # operacjonalizacja „zabij tezę, nie policz" na poziomie walidatora etapu.
    werdykt_sedziego = None
    if etap == "DanacoSedzia":
        w = _dane(idx, "werdykt_sedziego")
        if isinstance(w, dict):
            werdykt = str(w.get("werdykt", "")).strip().upper().replace(" ", "_").replace("Ę", "E")
            werdykt_sedziego = werdykt or None
            if werdykt not in ("BRONI_SIE", "UPADA", "DO_PRZEBUDOWY"):
                braki.append({"prog": "werdykt", "kierunek": "struktura",
                              "wymagane": "BRONI SIĘ | UPADA | DO PRZEBUDOWY",
                              "faktyczne": werdykt or "brak"})
            cios = w.get("cios") if isinstance(w.get("cios"), dict) else {}
            podstawa = cios.get("podstawa") if isinstance(cios, dict) else None
            if not (isinstance(podstawa, dict) and str(podstawa.get("prowenancja") or "").strip()):
                braki.append({"prog": "cios.podstawa.prowenancja", "kierunek": "struktura",
                              "wymagane": "obecna (norma/orzeczenie z bazy)", "faktyczne": "brak"})
            if not str(cios.get("ognisko") or "").strip():
                braki.append({"prog": "cios.ognisko", "kierunek": "struktura",
                              "wymagane": "punkt nośny linii (id węzła/ogniwa)", "faktyczne": "brak"})
            # KANON (ARCHITEKTURA_AGENTOWA §3.6 / METODYKA §9.1, audyt W-sedzia-1):
            # werdykt UPADA / DO PRZEBUDOWY NIE jest „zaliczeniem" etapu — linia padła,
            # tok MUSI zawrócić do Stratega (nie iść naprzód do redakcji). Wcześniej
            # wszystkie trzy werdykty traktowano równorzędnie (UPADA → PASS → DALEJ:
            # pismo na obalonej osi). Tu czynimy werdykt obalający blokadą jakościową
            # etapu — `kierunek: "werdykt"` niesie wartość, by orchestrator wiedział,
            # że to ZAWRÓCENIE DO STRATEGA, nie zwykły brak danych.
            if werdykt in ("UPADA", "DO_PRZEBUDOWY"):
                braki.append({"prog": "werdykt", "kierunek": "werdykt",
                              "wymagane": "BRONI SIĘ (oś przetrwała próbny sąd)",
                              "faktyczne": werdykt,
                              "zawroc_do": "DanacoTrigger"})

    # 5) DanacoSentinel — sonda dostępności LEX (krok niezależny przed pracą
    # prawną, audyt W-sekwencja-1). Uruchamia gate.sonda_lex i tłumaczy
    # rekomendację na status etapu: STOP → FAIL (cytaty bez śladu LEX_TRACE),
    # KONTYNUUJ/DEGRADED → PASS (DEGRADED z jawnym ostrzeżeniem). Tak rekomendacja
    # KONTYNUUJ/DEGRADED/STOP realnie zasila tor i Gate 3 przed subsumpcją.
    sentinel = None
    if etap == "DanacoSentinel":
        try:
            from danaco_audit import gate as _G
            sentinel = _G.sonda_lex(idx)
        except Exception as e:  # noqa: BLE001
            sentinel = {"rekomendacja": "DEGRADED",
                        "uwagi": [f"sonda nieosiagalna: {e}"]}
        rek = sentinel.get("rekomendacja")
        if rek == "STOP":
            braki.append({"prog": "sentinel", "kierunek": "sentinel",
                          "wymagane": "KONTYNUUJ / DEGRADED (dostep do LEX)",
                          "faktyczne": "STOP", "rekomendacja": rek})
        uwagi.extend(sentinel.get("uwagi", []))

    # status
    status = PASS if not braki and not brak_sekcji else FAIL
    if brak_sekcji:
        uwagi.append(f"brak wymaganych sekcji: {', '.join(brak_sekcji)}")
    for b in braki:
        if b.get("kierunek") == "werdykt":
            uwagi.append(f"werdykt próbnego sądu: {b['faktyczne']} — oś padła, "
                         f"tok zawraca do Stratega ({b.get('zawroc_do')})")
        elif b.get("kierunek") == "sentinel":
            uwagi.append("Sentinel: STOP — brak dostępu do bazy LEX (cytaty bez śladu); "
                         "nie wchodź w pracę prawną")
        elif b.get("kierunek") in ("struktura", "selekcja"):
            uwagi.append(f"{b['prog']}: wymagane {b['wymagane']}, jest {b['faktyczne']}")
        else:
            znak = "≤" if b.get("kierunek") == "max" else "≥"
            uwagi.append(f"{b['prog']}: wymagane {znak}{b['wymagane']}, jest {b['faktyczne']}"
                         + (f" (rygor {b['rygor']})" if 'rygor' in b else ""))
    raport = {"etap": etap, "status": status, "braki": braki,
              "brak_sekcji": brak_sekcji, "uwagi": uwagi}
    if werdykt_sedziego:
        raport["werdykt"] = werdykt_sedziego
    if sentinel is not None:
        raport["sentinel"] = {"rekomendacja": sentinel.get("rekomendacja"),
                              "lex_trace": sentinel.get("lex_trace"),
                              "ma_cytaty": sentinel.get("ma_cytaty")}
    return raport


def waliduj_role(rola: str, rezim: str) -> dict:
    """Czy rola procesowa jest dopuszczalna w reżimie (wg ROLE_PER_REZIM)."""
    rez = enumy.normalizuj_rezim(rezim)
    if rez is enumy.NIEDOZWOLONA_WARTOSC:
        return {"status": FAIL, "uwagi": [f"nieznany reżim: {rezim}"]}
    blad = role_stron.waliduj_role_w_rezimie(rola, rez)
    if blad:
        return {"status": FAIL, "uwagi": [blad], "rola": rola, "rezim": rez}
    return {"status": PASS, "rola": rola, "rezim": rez,
            "klasa": role_stron.klasyfikuj_role(rola, rez)}


def waliduj_profil(profil: str, rezim: str) -> dict:
    """Czy profil pisma jest dopuszczalny w reżimie."""
    rez = enumy.normalizuj_rezim(rezim)
    blad = role_stron.waliduj_profil_w_rezimie(profil, rez if rez is not enumy.NIEDOZWOLONA_WARTOSC else rezim)
    if blad:
        return {"status": FAIL, "uwagi": [blad], "profil": profil, "rezim": rezim}
    return {"status": PASS, "profil": profil, "rezim": rezim,
            "zaskarzeniowy": K.czy_zaskarzeniowy(profil)}


# ── Audyt v2 #8: kontrola pokrycia progów ───────────────────────────────────
# Dozwolone luki: progi zadeklarowane w kontrakcie, których NIE da się wymusić
# na poziomie ETAPU, bo dane powstają na PÓŹNIEJSZYM etapie albo producent ich
# nie emituje (gap modelu danych). Każda luka jest JAWNA (nie ciche pominięcie)
# i wymuszana na właściwym etapie / w Gate cross-cutting:
#   • min_kontrargumentow_per_teza → DanacoContra (sekcja 'kontrargumenty'),
#   • max_kandydatow_armaty_glownej → DanacoTrigger (sekcja 'armata'),
#   • min_norm_*_per_teza → BRAK producenta typowanych norm per teza
#     (do domknięcia: rozszerzyć DanacoSubsumpcja o pole norm per teza — tracker v2).
_LUKI_POKRYCIA = {
    "DanacoSubsumpcja": {
        "min_kontrargumentow_per_teza",      # wymuszane na DanacoContra
        "max_kandydatow_armaty_glownej",     # wymuszane na DanacoTrigger
        # min_norm_oczywistych/nieoczywistych_per_teza NIE są już luką: extractor
        # liczy je z warstwy norm subsumpcji (pola _POLA_NORM_*), gdy producent ją
        # dostarczy. Bez tej warstwy klucz nie jest emitowany i próg cicho czeka na
        # dane — ale deklaracja „egzekwowany kodem" jest już prawdziwa (W-lex-4/-7).
    },
    "DanacoFlow": {
        # kreatywna jest płaską sekcją (objętość łączna + test selekcji), nie
        # niesie podziału per wymiar → per-wymiar to gap modelu (proxy: łączna
        # objętość ≥12/20 per rygor + test trafności).
        "min_propozycji_per_wymiar",
        "liczba_wymiarow",
    },
    "DanacoGate": {
        # meta-progi audytu — wymuszane w danaco_audit/gate.py (własna logika
        # bramek 0–9), nie przez próg etapu.
        "liczba_bramek",
        "wymagane_pass",
    },
}


def _idx_sonda() -> dict:
    """Syntetyczny .danaco-index z WSZYSTKIMI sekcjami wypełnionymi minimalnie —
    by _ekstraktory zwróciło komplet możliwych kluczy niezależnie od danych."""
    return {
        "metryka": {"rezim": "karny", "rola": "obronca"},
        "lex_trace": [],
        "sekcje": {
            "fakty": {"dane": [{"id": "F1"}]},
            "dowody": {"dane": [{"id": "D-01"}]},
            "korelacje": {"dane": [{"id": "K1"}]},
            "dekonstrukcja": {"dane": [{"wymiar": "W1", "znaleziska": [1, 2, 3]}]},
            "pvp": {"dane": {"warianty": {"A": {}, "B": {}, "C": {}}}},
            "subsumpcje": {"dane": {"lista": [{
                "norma_prawna": "art. 286 § 1 k.k.", "fakty": "x" * 40,
                "zrodla_dokumenty": ["D-01"], "skutek": "wnoszę o uniewinnienie",
                "normy_oczywiste": ["art. 286 k.k."] * 5,
                "normy_nieoczywiste": ["art. 12 k.k."] * 3}]}},
            "kandydaci_armaty": {"dane": [{"id": "A1"}]},
            "kontrargumenty": {"dane": {"lista": [{}], "liczba": 6, "liczba_subsumpcji": 2}},
            "macierz_ryzyka": {"dane": [{"id": "R1"}, {"id": "R2"}, {"id": "R3"}]},
            "armata": {"dane": {"armata_glowna": {"id": "G1"}}},
            "kreatywna": {"dane": [{"id": "P1"}]},
            "brief": {"dane": {"elementy": list(range(11))}},
            "pismo": {"dane": {"tekst": "\n".join(f"linia {i} powoda" for i in range(20))}},
        },
    }


def sprawdz_pokrycie_progow() -> dict:
    """Dla każdego etapu sprawdza, że KAŻDY próg kontraktu jest albo wyliczany
    przez _ekstraktory, albo jawnie odnotowany jako luka modelu danych. Zwraca
    {etap: {nieobsluzone: [...]}} — pusto = pełne pokrycie. Bez cichych pominięć."""
    sonda = _idx_sonda()
    raport = {}
    for etap, kontr in K.KONTRAKTY.items():
        progi_etapu = set(kontr.get("progi", {}).keys())
        if not progi_etapu:
            continue
        klucze = set(_ekstraktory(etap, sonda).keys())
        luki = _LUKI_POKRYCIA.get(etap, set())
        nieobsluzone = sorted(progi_etapu - klucze - luki)
        if nieobsluzone:
            raport[etap] = {"nieobsluzone": nieobsluzone}
    return raport


if __name__ == "__main__":
    import json
    # audyt v2 #8: pełne pokrycie progów (poza jawnymi lukami)
    pokrycie = sprawdz_pokrycie_progow()
    print("Pokrycie progów (puste = OK):", json.dumps(pokrycie, ensure_ascii=False))
    assert not pokrycie, f"Progi bez ekstraktora i bez jawnej luki: {pokrycie}"
    # demo: niekompletna diagnostyka
    idx = {"sekcje": {"fakty": {"dane": [{"id": f"F{i}"} for i in range(12)]},
                      "dowody": {"dane": [{"id": "D1"}]}},
           "lex_trace": []}
    print("Diagnostic:", json.dumps(waliduj_etap(idx, "DanacoDiagnostic"), ensure_ascii=False))
    # demo: LEX poniżej progu rygor
    idx2 = {"sekcje": {"lex": {"dane": {}}, "cytaty": {"dane": []}},
            "lex_trace": [{"metoda": "pokaz_artykul"}] * 2 + [{"metoda": "wzmocnij"}] * 3}
    print("Lex(rygor):", json.dumps(waliduj_etap(idx2, "DanacoLex", "rygor"), ensure_ascii=False))
    print("rola obronca/karny:", json.dumps(waliduj_role("obronca", "karny"), ensure_ascii=False))
    print("rola obronca/cywilny:", json.dumps(waliduj_role("obronca", "cywilny"), ensure_ascii=False))
    print("profil apelacja/karny:", json.dumps(waliduj_profil("apelacja", "karny"), ensure_ascii=False))
