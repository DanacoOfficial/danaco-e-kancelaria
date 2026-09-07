#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoGate — bramki jakosci 0-9 (Danaco Core CRS Pro)
=====================================================

Walidatory dzialaja na `.danaco-index` (sekcje + graf + lex_trace). Zwracaja
strukturalny werdykt PASS/FAIL/POMINIETY + blokade + metryki + scoring.
Honestnie: bramka bez danych zwraca POMINIETY z powodem, NIE udaje PASS.

Realne walidatory: Gate 0, 1, 2, 3, 4, 5, 6, 7, 8 (Gate 9 = synteza).
Konwencje sekcji w .danaco-index:
  - metryka: {rezim, rola, forum, profil, data_zdarzenia, data_wniesienia, ...}
  - graf: {wezly, krawedzie}
  - lex_trace: [...]
  - 'cytaty' (dane): [{sygnatura, teza_pisma, akt?, numer?}]
  - 'brief'  (dane): {elementy: [...]}     · 'pismo' (dane): {realizuje: [...], tekst: "..."}
  - 'zarzuty'(dane): [{fragment_wyroku, przepis, wplyw, tresc}]
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU.parent))        # silnik/
sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))

from danaco_graf import graf as G           # noqa: E402
from danaco_graf import integralnosc as GI  # noqa: E402
from rejestr import DanacoRejestr           # noqa: E402
from danaco_wspolne import enumy            # noqa: E402
from danaco_wspolne.progi import (           # noqa: E402
    GATE5_MIN_ZNAKOW_UZASADNIENIA_WPLYWU,
    GATE6_LIMIT_LISTOWANYCH_NARUSZEN_STYLU,
    GATE7_PROG_PEWNOSCI_OGNIWA,
    GATE8_PROG_PODOBIENSTWA_CYTATU,
)

# Reżimy kanoniczne — jedno źródło słownika dzielone z Brief/Kontrakty/Walidatory.
# Gate 0/1 nie sprawdzają już surowego stringa: normalizują go przez
# enumy.normalizuj_rezim() (te same aliasy: 'pracy'→'pracowniczy', 'zus'→
# 'ubezpieczeniowy', diakrytyki/liczba mnoga/synonimy ang.). Dzięki temu sprawa
# z rezim='pracowniczy' i z rezim='pracy' rozstrzyga tak samo na Gate 0 i w tabeli terminów.
REZIMY = {"karny", "cywilny", "administracyjny", "podatkowy",
          "pracowniczy", "ubezpieczeniowy"}
PROFILE_ZASKARZENIOWE = {"apelacja", "zazalenie", "kasacja", "skarga_kasacyjna",
                         "skarga_wsa", "sprzeciw", "skarga"}
HEDGING = ['wydaje się', 'być może', 'prawdopodobnie', 'możliwe', 'chyba',
           'raczej', 'przypuszczalnie', 'zapewne', 'pozornie', 'jak gdyby',
           'jak się zdaje']
_RE_PRZEPIS = re.compile(r"art\.?\s*\d+", re.IGNORECASE)

PASS, FAIL, POMINIETY = "PASS", "FAIL", "POMINIETY"


def _w(gate, nazwa, status, blokada=None, uwagi=None, metryki=None):
    return {"gate": gate, "nazwa": nazwa, "status": status,
            "blokada": blokada, "uwagi": uwagi or [], "metryki": metryki or {}}


def _sekcja(idx, nazwa):
    return (idx.get("sekcje", {}).get(nazwa) or {}).get("dane")


# ── Kotwica subsumpcji + głębia dekonstrukcji (W-bramki-3 / W-formularze-2) ──
# Gate 2 historycznie sprawdzał WYŁĄCZNIE topologię grafu (krawędź dowód→teza),
# a domknięcie kotwicy 5-el. i gęstość prawną egzekwowano TYLKO na etapie
# (`walidatory_etapow`) i u producenta (`ratio.py`) — Gate 2 sam tego nie
# kontrolował (luka „krytyczna" W-formularze-2). Poniższe helpery wpinają tę
# samą kontrolę bezpośrednio w bramkę audytu live, z semantyką 1:1 zgodną z
# walidatorem etapu (te same nazwy pól, ten sam licznik kotwicy, ta sama zasada
# „gdy obecne" → brak fałszywego FAIL dla starych/prostych danych bez subsumpcji).
_SUBSUMPCJE_ALIASY = ("subsumpcje", "subsumpcja_kotwice")
# Pojęcia nieostre wymagające progu uznania (kanon — spójne z
# danaco_ratio.waliduj_pelna_kotwica_subsumpcji oraz walidatorem etapu).
_KOTWICA_POJECIA_NIEOSTRE = (
    'rażące', 'rażąca', 'istotn', 'uzasadnion', 'wystarczając', 'nadmiern',
    'należyt', 'dobre obyczaj', 'interes publiczn', 'celow', 'umyśln',
    'niedbałość', 'staranność',
)
_RE_DOC_ID_KOTWICA = re.compile(r'\bD-\d{2,3}\b')
# Pola subsumpcji niosące GĘSTOŚĆ prawną per teza (głębia dekonstrukcji):
# normy bazowe/oczywiste i dodatkowe/nieoczywiste. Aliasy identyczne z
# producentem (ratio.POLA_NORM_*) i walidatorem etapu (_POLA_NORM_*).
_KOTWICA_POLA_NORM_OCZYWISTYCH = ("normy_oczywiste", "normy_bazowe", "normy_glowne")
_KOTWICA_POLA_NORM_NIEOCZYWISTYCH = ("normy_nieoczywiste", "normy_dodatkowe", "normy_pomocnicze")


def _subsumpcje_z_idx(idx):
    """Lista subsumpcji z .danaco-index — czyta pierwszą NIEPUSTĄ sekcję spośród
    aliasów (`subsumpcje` / `subsumpcja_kotwice`), tolerancyjnie na kształt
    listy albo {'lista': [...]}. None gdy ŻADNA sekcja subsumpcji nie istnieje —
    odróżnia „brak warstwy" (prosty tryb pisma, nie karzemy) od „pusta lista"
    (realny brak subsumpcji)."""
    for nazwa in _SUBSUMPCJE_ALIASY:
        dane = _sekcja(idx, nazwa)
        if dane is None:
            continue
        if isinstance(dane, list):
            return dane
        if isinstance(dane, dict):
            v = dane.get("lista")
            return v if isinstance(v, list) else []
        return []
    return None


def _ile_elementow_kotwicy(sub: dict) -> int:
    """Liczba wypełnionych elementów pełnej kotwicy subsumpcji (0–5):
    norma + próg uznania (warunkowy) + fakt + dowód + skutek. Semantyka 1:1 z
    `walidatory_etapow._elementy_kotwicy`: gdy norma nie ma pojęcia nieostrego,
    próg jest spełniony z definicji (brak fałszywego FAIL dla tez bez pojęć
    nieostrych)."""
    if not isinstance(sub, dict):
        return 0
    norma = str(sub.get("norma_prawna") or "").strip()
    fakty = str(sub.get("fakty") or "").strip()
    zrodla = sub.get("zrodla_dokumenty") or []
    skutek = str(sub.get("skutek") or sub.get("zadanie_procesowe")
                 or sub.get("wynik") or "").strip()
    prog_wymagany = any(p in norma.lower() for p in _KOTWICA_POJECIA_NIEOSTRE)
    prog_ok = bool(norma) and ((not prog_wymagany)
                               or bool(sub.get("prog_uznania")
                                       or sub.get("kryterium_orzecznicze")))
    el = 0
    el += 1 if norma else 0
    el += 1 if prog_ok else 0
    el += 1 if fakty else 0
    el += 1 if (zrodla or _RE_DOC_ID_KOTWICA.search(fakty)) else 0
    el += 1 if skutek else 0
    return el


def _ile_norm_kotwica(sub: dict, pola: tuple):
    """Liczba norm pod jednym z pól `pola` w subsumpcji. None gdy ŻADNE pole
    gęstości nie występuje (warstwa nieprodukowana — nie karzemy); int (także 0)
    gdy pole obecne. Semantyka 1:1 z walidatorem etapu/producentem."""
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


def _gestosc_min_kotwica(subs: list, pola: tuple):
    """Podłoga gęstości: MINIMUM liczby norm po tezach niosących warstwę
    (najsłabsza teza decyduje). None gdy ŻADNA teza nie niesie warstwy."""
    wartosci = [n for n in (_ile_norm_kotwica(s, pola) for s in subs) if n is not None]
    return min(wartosci) if wartosci else None


def _progi_kotwicy():
    """Progi kotwicy/głębi z `danaco_wspolne/progi.py` (jedyne źródło prawdy):
    min. elementów kotwicy (SUBSUMPCJA_KLASYCZNA) oraz gęstość norm
    oczywistych/nieoczywistych per teza (RATIO_DIAGNOSTYKA). Świadoma degradacja
    do wartości kanonicznych 5/5/3 gdy moduł progów niedostępny (środowisko
    częściowe/offline) — bramka działa, nie wybucha."""
    min_kotwica, min_ocz, min_nieocz = 5, 5, 3
    try:
        from danaco_wspolne import progi as _p
        sk = getattr(_p, "SUBSUMPCJA_KLASYCZNA", {}) or {}
        rd = getattr(_p, "RATIO_DIAGNOSTYKA", {}) or {}
        min_kotwica = int(sk.get("min_elementow_kotwicy", min_kotwica))
        min_ocz = int(rd.get("min_norm_oczywistych_per_teza", min_ocz))
        min_nieocz = int(rd.get("min_norm_nieoczywistych_per_teza", min_nieocz))
    except (ImportError, ValueError, TypeError):
        # zależność opcjonalna / nietypowa wartość progu → kanon 5/5/3
        pass
    return min_kotwica, min_ocz, min_nieocz


def _kontrola_kotwicy_glebi(idx) -> list[str]:
    """W-bramki-3 / W-formularze-2: domknięcie KOTWICY 5-el. i GŁĘBI
    dekonstrukcji egzekwowane bezpośrednio w Gate 2 (dotąd tylko etap + producent).

    Zwraca listę uwag (problemów). Pusta = brak naruszeń ALBO brak warstwy
    subsumpcji (prosty tryb pisma / stare dane przechodzą bez fałszywego FAIL).

    Zasada „gdy obecne" (spójna z walidatorem etapu i producentem ratio):
      • brak sekcji subsumpcji → [] (nie karzemy — pismo bez subsumpcji),
      • kotwica: NAJSŁABSZA teza musi mieć ≥ min_elementow_kotwicy (domyślnie 5),
      • głębia: gdy choć jedna teza niesie warstwę norm, NAJSŁABSZA teza musi
        spełnić próg gęstości (≥5 oczywistych / ≥3 nieoczywiste); warstwa
        nieobecna → próg pomijany (brak fałszywego FAIL)."""
    subs = _subsumpcje_z_idx(idx)
    if subs is None:
        return []  # brak warstwy subsumpcji — kontrola nie dotyczy (kompat. wstecz)
    min_kotwica, min_ocz, min_nieocz = _progi_kotwicy()
    uwagi = []
    # Kotwica 5-el. — najsłabsza teza jest podłogą (łańcuch tak mocny jak ogniwo).
    if subs:
        for i, sub in enumerate(subs, 1):
            el = _ile_elementow_kotwicy(sub)
            if el < min_kotwica:
                przedmiot = (sub.get("przedmiot") if isinstance(sub, dict) else None) or f"#{i}"
                uwagi.append(
                    f"kotwica subsumpcji #{i} ({przedmiot}): {el}/{min_kotwica} elementow "
                    f"(wymagane: norma + prog uznania + fakt + dowod + skutek)"
                )
    # Głębia dekonstrukcji — gęstość norm per teza (gdy warstwa obecna).
    g_ocz = _gestosc_min_kotwica(subs, _KOTWICA_POLA_NORM_OCZYWISTYCH)
    g_nieocz = _gestosc_min_kotwica(subs, _KOTWICA_POLA_NORM_NIEOCZYWISTYCH)
    if g_ocz is not None and g_ocz < min_ocz:
        uwagi.append(
            f"glebia dekonstrukcji: najslabsza teza ma {g_ocz} norm oczywistych/"
            f"bazowych, wymagane >={min_ocz} per teza"
        )
    if g_nieocz is not None and g_nieocz < min_nieocz:
        uwagi.append(
            f"glebia dekonstrukcji: najslabsza teza ma {g_nieocz} norm nieoczywistych/"
            f"dodatkowych, wymagane >={min_nieocz} per teza"
        )
    return uwagi


# ── Bramka pre-0 — konflikt interesow i zgodnosc przyjecia (Recepcja/DanacoIntake) ──
def pre0(idx) -> dict:
    """Czyta sekcje `konflikt` zapisana przez Recepcje (intake_pre0). Brak sekcji →
    POMINIETY (kontroli nie przeprowadzono). Konflikt interesow lub brak identyfikacji/
    RODO → FAIL KRYTYCZNA (nie wolno prowadzic sprawy)."""
    sek = _sekcja(idx, "konflikt")
    if not sek:
        return _w("pre-0", "Konflikt interesow i zgodnosc przyjecia", POMINIETY,
                  uwagi=["nie przeprowadzono kontroli pre-0 (uruchom intake_pre0)"])
    blokady = sek.get("blokady") or []
    if sek.get("status") == FAIL or blokady:
        uwagi = [f"konflikt: {k.get('opis')}"
                 for k in (sek.get("konflikt", {}).get("kolizje") or [])]
        uwagi += [f"brak danych przyjecia: {b}"
                  for b in (sek.get("zgodnosc", {}).get("braki") or [])]
        return _w("pre-0", "Konflikt interesow i zgodnosc przyjecia", FAIL, "KRYTYCZNA",
                  uwagi=uwagi or ["blokada pre-0"], metryki={"blokady": blokady})
    return _w("pre-0", "Konflikt interesow i zgodnosc przyjecia", PASS,
              metryki={"sprawdzono_portfel": (sek.get("konflikt") or {}).get("sprawdzono")})


# ── Gate 0 — rezim ──
def gate0(idx) -> dict:
    surowy = str(idx.get("metryka", {}).get("rezim", "")).strip()
    if not surowy:
        return _w(0, "Zgodnosc rezimowa", POMINIETY, uwagi=["brak rezimu w metryce"])
    rezim = enumy.normalizuj_rezim(surowy)
    if rezim is enumy.NIEDOZWOLONA_WARTOSC:
        return _w(0, "Zgodnosc rezimowa", FAIL, "KRYTYCZNA",
                  uwagi=[f"nieznany rezim: {surowy}"])
    return _w(0, "Zgodnosc rezimowa", PASS, metryki={"rezim": rezim})


# ── Gate 1 — terminy/dopuszczalnosc ──
def gate1(idx) -> dict:
    m = idx.get("metryka", {})
    profil = m.get("profil")
    surowy = str(m.get("rezim", "")).strip()
    rezim = enumy.normalizuj_rezim(surowy)
    if rezim is enumy.NIEDOZWOLONA_WARTOSC:
        rezim = surowy.lower()  # nieznany reżim → terminy.sprawdz_termin zwróci POMINIETY
    data_zd = m.get("data_zdarzenia") or m.get("data_doreczenia") or m.get("data_zaskarzonego")
    if not (profil and data_zd):
        return _w(1, "Dopuszczalnosc srodka (terminy)", POMINIETY,
                  uwagi=["brak profilu lub daty zdarzenia w metryce"])
    try:
        from danaco_audit import terminy
        w = terminy.sprawdz_termin(profil, rezim, data_zdarzenia=data_zd,
                                   data_wniesienia=m.get("data_wniesienia"))
    except Exception as e:  # noqa: BLE001
        # Błąd obliczeń terminu (np. niepoprawny format daty) NIE degraduje
        # najważniejszej bramki prekluzyjnej do POMINIETY — to wymusza korektę:
        # uszkodzona data terminu może maskować przekroczenie. FAIL/WYSOKA z
        # żądaniem uzupełnienia (nie KRYTYCZNA — nie twierdzimy, że termin upłynął).
        return _w(1, "Dopuszczalnosc srodka (terminy)", FAIL, "WYSOKA",
                  uwagi=[f"blad kalkulacji terminu (popraw date): {e}",
                         "wymaga_uzupelnienia: zweryfikuj format/wartosc daty zdarzenia i wniesienia"],
                  metryki={"blad_daty": str(e)})
    if not w.get("znany"):
        return _w(1, "Dopuszczalnosc srodka (terminy)", POMINIETY,
                  uwagi=[f"termin dla {profil}+{rezim} spoza tabeli — weryfikacja operatora"])
    pozostalo = w.get("pozostalo_dni")
    if w.get("przekroczony") or (pozostalo is not None and pozostalo < 0):
        return _w(1, "Dopuszczalnosc srodka (terminy)", FAIL, "KRYTYCZNA",
                  uwagi=[f"termin przekroczony (pozostalo {pozostalo} dni); uplywa {w.get('uplywa_dnia_roboczego')}"],
                  metryki={"pozostalo_dni": pozostalo, "podstawa": w.get("podstawa")})
    return _w(1, "Dopuszczalnosc srodka (terminy)", PASS,
              metryki={"pozostalo_dni": pozostalo, "uplywa": w.get("uplywa_dnia_roboczego"),
                       "podstawa": w.get("podstawa")})


# ── Gate 2 — pokrycie dowodowe ──
def gate2(idx) -> dict:
    graf = idx.get("graf", {})
    # Integralność grafu PRZED oceną pokrycia: pokrycie liczone na
    # niespójnym grafie (sieroce krawędzie, duplikaty, cykle wynika_z) byłoby
    # fałszywe — graf niespójny = FAIL z czytelną uwagą. Ostrzeżenia (np. węzeł
    # bez pewności) nie blokują — wracają jako uwagi.
    integ = GI.graf_waliduj(graf)
    bledy = [p for p in integ["problemy"] if p["waga"] == GI.WAGA_BLAD]
    ostrz = [f"graf: {p['opis']}" for p in integ["problemy"]
             if p["waga"] == GI.WAGA_OSTRZEZENIE][:5]
    if bledy:
        return _w(2, "Pokrycie dowodowe", FAIL, "KRYTYCZNA",
                  uwagi=[f"integralnosc grafu: {p['opis']}" for p in bledy],
                  metryki={"problemy_integralnosci": len(bledy)})
    wezly = {x["id"]: x for x in graf.get("wezly", [])}
    tezy = [x for x in wezly.values() if x.get("typ") == "teza"]
    if not tezy:
        return _w(2, "Pokrycie dowodowe", POMINIETY, uwagi=["brak tez w grafie"])
    kraw = graf.get("krawedzie", [])
    bez = [t["id"] for t in tezy if not any(
        k.get("do") == t["id"] and wezly.get(k.get("od"), {}).get("typ") in ("dowod", "fakt")
        for k in kraw)]
    if bez:
        return _w(2, "Pokrycie dowodowe", FAIL, "KRYTYCZNA",
                  uwagi=[f"teza bez dowodu: {t}" for t in bez],
                  metryki={"tez": len(tezy), "bez_dowodu": len(bez)})
    # W-bramki-3 / W-formularze-2: po pokryciu dowodowym Gate 2 domyka KOTWICĘ
    # 5-el. i GŁĘBIĘ dekonstrukcji wprost w bramce (dotąd tylko etap + producent).
    # Semantyka „gdy obecne": brak sekcji subsumpcji → kontrola nie dotyczy (graf
    # z samą tezą+dowodem przechodzi jak dotąd); subsumpcja niepełna → FAIL.
    braki_kotwicy = _kontrola_kotwicy_glebi(idx)
    if braki_kotwicy:
        return _w(2, "Pokrycie dowodowe", FAIL, "KRYTYCZNA",
                  uwagi=ostrz + braki_kotwicy,
                  metryki={"tez": len(tezy), "braki_kotwicy_glebi": len(braki_kotwicy)})
    return _w(2, "Pokrycie dowodowe", PASS, uwagi=ostrz, metryki={"tez": len(tezy)})


# ── Gate 3 — LEX_TRACE ──
def gate3(idx) -> dict:
    cytaty = _sekcja(idx, "cytaty") or []
    trace = idx.get("lex_trace", [])
    if not cytaty:
        return _w(3, "Prawo i autorytet (LEX_TRACE)", POMINIETY, uwagi=["brak cytatow"])
    if not trace:
        return _w(3, "Prawo i autorytet (LEX_TRACE)", FAIL, "BLOK",
                  uwagi=["sa cytaty, brak LEX_TRACE — cytat bez wywolania nawigatora"],
                  metryki={"cytatow": len(cytaty), "trace": 0})
    zrodla = set()
    for t in trace:
        for z in (t.get("zrodla") or []):
            zrodla.add(str(z))
        zrodla.add(str(t.get("argument")))
    brak = [c.get("sygnatura") for c in cytaty
            if c.get("sygnatura") and str(c["sygnatura"]) not in zrodla
            and not any(str(c["sygnatura"]) in z for z in zrodla)]
    if brak:
        return _w(3, "Prawo i autorytet (LEX_TRACE)", FAIL, "BLOK",
                  uwagi=[f"cytat bez sladu LEX: {s}" for s in brak],
                  metryki={"cytatow": len(cytaty), "brak_trace": len(brak)})
    return _w(3, "Prawo i autorytet (LEX_TRACE)", PASS,
              metryki={"cytatow": len(cytaty), "trace": len(trace)})


# ── Sentinel — sonda dostępności LEX przed pracą prawną (zasila Gate 3) ──────
# Audyt W-sekwencja-1 / W-orchestrator-2: kanon (ARCHITEKTURA_AGENTOWA §3.3)
# umieszcza Sentinel jako KROK NIEZALEŻNY — sondę realnej dostępności prawa z bazy
# LEX PRZED pracą prawną. Odróżnia AWARIĘ BAZY (zero śladu LEX_TRACE mimo cytatów)
# od pustej odpowiedzi. Wynik: rekomendacja KONTYNUUJ / DEGRADED / STOP, która
# zasila bramkę 3 (prowenancja). Bez tego tok może wejść w subsumpcję i redakcję
# na cicho pustej bazie, podkopując rdzeń antyhalucynacyjny niewidocznie.
def sonda_lex(idx) -> dict:
    """Sonda dostępności prawa z bazy LEX (Sentinel). Czyta ślad LEX_TRACE i
    sekcje lex/cytaty z .danaco-index; zwraca rekomendację dla toru:

      KONTYNUUJ — ślad LEX_TRACE obecny (baza odpowiada, prowenancja powstaje),
      DEGRADED  — praca prawna rozpoczęta (sekcja lex/cytaty), lecz BEZ śladu
                  LEX_TRACE: sygnał, że baza może nie odpowiadać (cicho pusta),
      STOP      — są cytaty (autorytet powołany), a śladu LEX_TRACE brak zupełnie:
                  cytat z pamięci / awaria bazy — nie wchodź w redakcję.

    Zwraca {rekomendacja, status, lex_trace, ma_lex, ma_cytaty, uwagi}.
    """
    trace = idx.get("lex_trace", []) or []
    lex = _sekcja(idx, "lex")
    cytaty = _sekcja(idx, "cytaty") or []
    ma_lex = bool(lex)
    ma_cytaty = bool(cytaty)
    n_trace = len(trace)
    if n_trace > 0:
        return {"rekomendacja": "KONTYNUUJ", "status": PASS, "lex_trace": n_trace,
                "ma_lex": ma_lex, "ma_cytaty": ma_cytaty,
                "uwagi": [f"baza LEX odpowiada — slad prowenancji obecny ({n_trace} wpisow)"]}
    if ma_cytaty:
        # autorytet powołany bez śladu = awaria bazy albo cytat z pamięci
        return {"rekomendacja": "STOP", "status": FAIL, "lex_trace": 0,
                "ma_lex": ma_lex, "ma_cytaty": ma_cytaty,
                "uwagi": ["sa cytaty bez sladu LEX_TRACE — awaria bazy lub cytat z pamieci; "
                          "nie wchodz w prace prawna (zasila Gate 3: BLOK)"]}
    if ma_lex:
        return {"rekomendacja": "DEGRADED", "status": POMINIETY, "lex_trace": 0,
                "ma_lex": ma_lex, "ma_cytaty": ma_cytaty,
                "uwagi": ["sekcja LEX obecna, lecz brak sladu LEX_TRACE — baza moze byc "
                          "niedostepna (cicho pusta); zweryfikuj dostepnosc przed subsumpcja"]}
    return {"rekomendacja": "DEGRADED", "status": POMINIETY, "lex_trace": 0,
            "ma_lex": ma_lex, "ma_cytaty": ma_cytaty,
            "uwagi": ["brak pracy prawnej i sladu LEX_TRACE — sonda przed praca prawna; "
                      "uruchom DanacoLex (lex_*) zanim wejdziesz w subsumpcje/synteze"]}


# ── Gate 4 — zgodnosc z briefem ──
def gate4(idx) -> dict:
    brief = _sekcja(idx, "brief") or {}
    pismo = _sekcja(idx, "pismo") or {}
    elementy = brief.get("elementy") or []
    if not elementy:
        return _w(4, "Formalia + zgodnosc z briefem", POMINIETY, uwagi=["brak briefu do walidacji"])
    realizuje = set(pismo.get("realizuje") or [])
    brak = [e for e in elementy if e not in realizuje]
    if brak:
        return _w(4, "Formalia + zgodnosc z briefem", FAIL, "WYSOKA",
                  uwagi=[f"pismo nie realizuje elementu briefu: {e}" for e in brak],
                  metryki={"elementow": len(elementy), "brak": len(brak)})
    return _w(4, "Formalia + zgodnosc z briefem", PASS, metryki={"elementow": len(elementy)})


# ── Gate 5 — zarzuty zaskarzeniowe ──
def gate5(idx) -> dict:
    zarzuty = _sekcja(idx, "zarzuty") or []
    if not zarzuty:
        return _w(5, "Zarzuty zaskarzeniowe", POMINIETY, uwagi=["brak zarzutow"])
    bledy, teksty, krytyczny = [], [], False
    for i, z in enumerate(zarzuty):
        if not z.get("fragment_wyroku"):
            bledy.append(f"zarzut {i}: brak fragmentu wyroku"); krytyczny = True
        if not _RE_PRZEPIS.search(str(z.get("przepis", ""))):
            bledy.append(f"zarzut {i}: bledny format przepisu (oczek. 'art. N')")
        if len(str(z.get("wplyw", ""))) < GATE5_MIN_ZNAKOW_UZASADNIENIA_WPLYWU:
            bledy.append(f"zarzut {i}: uzasadnienie wplywu <{GATE5_MIN_ZNAKOW_UZASADNIENIA_WPLYWU} znakow")
        teksty.append(str(z.get("tresc") or z.get("przepis") or "").strip().lower())
    dups = len(teksty) - len(set(teksty))
    if dups:
        bledy.append(f"duplikaty zarzutow: {dups}")
    if krytyczny:
        return _w(5, "Zarzuty zaskarzeniowe", FAIL, "KRYTYCZNA", uwagi=bledy,
                  metryki={"zarzutow": len(zarzuty), "duplikaty": dups})
    if bledy:
        return _w(5, "Zarzuty zaskarzeniowe", FAIL, "WYSOKA", uwagi=bledy,
                  metryki={"zarzutow": len(zarzuty), "duplikaty": dups})
    return _w(5, "Zarzuty zaskarzeniowe", PASS, metryki={"zarzutow": len(zarzuty)})


# ── Gate 6 — styl/jezyk ──
def gate6(idx, prog: int = 1, rygor: str = "rygor") -> dict:
    """Gate 6 — styl/jezyk pisma. Realny linter DanacoStyl (styl_api),
    z fallbackiem na lekka liste HEDGING gdy modul niedostepny."""
    pismo = _sekcja(idx, "pismo") or {}
    tekst = pismo.get("tekst") or pismo.get("proza") or ""
    if not tekst:
        proza = _sekcja(idx, "proza")
        tekst = proza if isinstance(proza, str) else ""
    if not tekst:
        return _w(6, "Styl/jezyk", POMINIETY, uwagi=["brak tekstu pisma do oceny"])

    # rygor moze byc nadpisany w sekcji 'pismo'
    rygor = pismo.get("rygor") or rygor

    try:
        from danaco_styl import styl_api  # type: ignore
        raport = styl_api.waliduj(tekst)
        diag = styl_api.diagnozuj(tekst, rygor)
        blok_n = raport["blok"]
        ostrz_n = raport["ostrz"]
        styl_n = raport["styl"]
        naruszenia = raport["naruszenia"]
        metryki = {
            "blok": blok_n, "ostrz": ostrz_n, "styl": styl_n,
            "hedging": diag.get("liczba_hedging"),
            "introductores_fortes": diag.get("liczba_introductores_fortes"),
            "mosty_argumentacyjne": diag.get("liczba_mostow_argumentacyjnych"),
            "gestosc_formul": diag.get("gestosc_formul"),
            "diagnostyka_status": diag.get("status"),
            "status_glebi": diag.get("status_glebi"),
            "rygor": rygor,
        }
        uwagi = [
            f"[{n['severity']}] '{n['fraza']}' -> {n.get('zamiennik') or 'usun'}"
            for n in naruszenia[:GATE6_LIMIT_LISTOWANYCH_NARUSZEN_STYLU]
        ]
        if blok_n > 0:
            return _w(6, "Styl/jezyk", FAIL, "BLOK", uwagi=uwagi, metryki=metryki)
        if ostrz_n > prog:
            return _w(6, "Styl/jezyk", FAIL, "SREDNIA", uwagi=uwagi, metryki=metryki)
        # GŁĘBIA JĘZYKOWA W WERDYKCIE (audyt W-jezyk-1 / W-bramki-4): diagnostyka
        # rozszerzona liczy NIEZALEŻNY status głębi (most argumentacyjny + gęstość
        # formuł) w polu `status_glebi`. Wcześniej most/gęstość trafiały TYLKO do
        # metryk — pismo bez ani jednego pełnego mostu i o niskiej gęstości
        # przechodziło, byle bez zakazanych fraz. Teraz głębia WSPÓŁDECYDUJE o
        # werdykcie: bramka 6 egzekwuje „działa prawem", nie tylko listę fraz.
        # Świadomie używamy `status_glebi` (most+gęstość), NIE ogólnego `status`,
        # by nie mieszać warstwy introduktorów/hedgingu z rdzeniem argumentacyjnym.
        if diag.get("status_glebi") == "FAIL":
            powody = diag.get("powod_glebi") or []
            mosty = diag.get("liczba_mostow_argumentacyjnych")
            gest = diag.get("gestosc_formul")
            opis = ("; ".join(powody) if powody
                    else f"most: {mosty}, gestosc: {gest} — ponizej progu (rygor {rygor})")
            uwagi = (uwagi or []) + [f"glebia argumentacyjna (most+gestosc): FAIL — {opis}"]
            return _w(6, "Styl/jezyk", FAIL, "SREDNIA", uwagi=uwagi, metryki=metryki)
        return _w(6, "Styl/jezyk", PASS, uwagi=uwagi or None, metryki=metryki)
    except Exception as e:  # noqa: BLE001 — degradacja do listy lekkiej
        low = tekst.lower()
        traf = [(h, low.count(h)) for h in HEDGING if h in low]
        suma = sum(n for _, n in traf)
        if suma > prog:
            blok = "BLOK" if suma > prog * 2 else "SREDNIA"
            return _w(6, "Styl/jezyk", FAIL, blok,
                      uwagi=[f"zwrot hedgingowy '{h}' x{n}" for h, n in traf],
                      metryki={"hedging": suma, "prog": prog, "fallback": str(e)})
        return _w(6, "Styl/jezyk", PASS,
                  metryki={"hedging": suma, "fallback": str(e)})


# ── Gate 7 — spojnosc grafu ──
def gate7(idx, prog_pewnosci: float = GATE7_PROG_PEWNOSCI_OGNIWA) -> dict:
    graf = idx.get("graf", {})
    if not graf.get("wezly"):
        return _w(7, "Spojnosc grafu", POMINIETY, uwagi=["graf pusty"])
    sprz = G.sprzecznosci(graf)
    naj = G.najslabsze_ogniwo(graf)
    uwagi = [f"sprzecznosc: {s.get('wezel')} ({s.get('opis')})" for s in sprz]
    if naj and naj.get("pewnosc_num", 1.0) < prog_pewnosci:
        uwagi.append(f"najslabsze ogniwo {naj['id']} pewnosc={naj['pewnosc']}")
    if sprz:
        return _w(7, "Spojnosc grafu", FAIL, "WYSOKA", uwagi=uwagi,
                  metryki={"sprzecznosci": len(sprz), "najslabsze": naj})
    return _w(7, "Spojnosc grafu", PASS, uwagi=uwagi,
              metryki={"sprzecznosci": 0, "najslabsze": naj})


# ── Gate 8 — wiernosc cytatu ──
def gate8(idx, wiernosc_fn=None, prog: float = GATE8_PROG_PODOBIENSTWA_CYTATU) -> dict:
    cytaty = _sekcja(idx, "cytaty") or []
    doc = [c for c in cytaty if c.get("sygnatura") and c.get("teza_pisma")]
    if not doc:
        return _w(8, "Pewnosc i wiernosc cytatu", POMINIETY,
                  uwagi=["brak par (teza_pisma, sygnatura)"])
    if wiernosc_fn is None:
        return _w(8, "Pewnosc i wiernosc cytatu", POMINIETY,
                  uwagi=["brak dostepu do warstwy semantycznej LEX"])
    naciagane, brak_pokrycia, oceny = [], [], []
    for c in doc:
        r = wiernosc_fn(c["teza_pisma"], c["sygnatura"])
        oceny.append({"sygnatura": c["sygnatura"], **r})
        # NIE_ZNALEZIONO = sygnatura orzeczenia spoza bazy LEX (cytat zmyślony):
        # brak pokrycia w autorytecie → FAIL, mimo podobienstwo=None. Odróżniamy to
        # od BRAK_SEMANTYKI/BRAK_WEKTORA (warstwa niedostępna — pomijane, jak dotąd).
        if r.get("status") == "NIE_ZNALEZIONO":
            naciagane.append(c["sygnatura"])
            brak_pokrycia.append(c["sygnatura"])
        elif r.get("podobienstwo") is not None and r["podobienstwo"] < prog:
            naciagane.append(c["sygnatura"])
    if naciagane:
        uwagi = [f"cytat naciagany: {s}" for s in naciagane
                 if s not in brak_pokrycia]
        uwagi += [f"sygnatura spoza bazy LEX (cytat niepotwierdzony): {s}"
                  for s in brak_pokrycia]
        return _w(8, "Pewnosc i wiernosc cytatu", FAIL, "WYSOKA",
                  uwagi=uwagi,
                  metryki={"ocen": len(oceny), "naciagane": len(naciagane),
                           "spoza_bazy": len(brak_pokrycia), "oceny": oceny})
    return _w(8, "Pewnosc i wiernosc cytatu", PASS,
              metryki={"ocen": len(oceny), "oceny": oceny})


# ── Gate 9 — synteza i werdykt (NIE jest walidatorem) ──
def gate9(wyniki: list, *, werdykt: str, scoring: int) -> dict:
    """
    Bramka 9 = SYNTEZA. Nie sprawdza danych sprawy — scala wyniki bramek 0–8 (oraz
    pre-0, jeśli była uruchomiona) w jeden, samoopisujący wiersz: werdykt, scoring,
    otwarte blokady krytyczne, bramki pominięte (luki danych) oraz **priorytetowy plan
    naprawczy** (co i gdzie uzupełnić, by przejść). Dzięki temu wynik `gate_audyt` jest
    kompletny — „bramki 0–9" zwraca dziesięć wierszy, a dziesiąty niesie decyzję.

    Status wiersza odzwierciedla werdykt (PASS=DOPUSZCZONE, FAIL w pozostałych); blokada
    9 nie tworzy nowego uchybienia — lustrzy werdykt wyliczony z bramek 0–8.
    """
    fail = [w for w in wyniki if w["status"] == FAIL]
    blokady_kryt = [w for w in fail if w["blokada"] in ("KRYTYCZNA", "BLOK")]
    pominiete = [w["gate"] for w in wyniki if w["status"] == POMINIETY]
    plan = [{"gate": w["gate"], "nazwa": w["nazwa"], "blokada": w["blokada"],
             "do_uzupelnienia": (w.get("uwagi") or [])[:3] or ["uzupełnij dane etapu"]}
            for w in fail]
    if werdykt == "DOPUSZCZONE":
        status, blokada = PASS, None
    elif werdykt == "ZABLOKOWANE":
        status, blokada = FAIL, "KRYTYCZNA"
    else:  # DO_POPRAWY
        status, blokada = FAIL, "SREDNIA"
    uwagi = [f"werdykt: {werdykt} (scoring {scoring}%)"]
    if blokady_kryt:
        uwagi.append("otwarte blokady krytyczne w bramkach: "
                     + ", ".join(str(w["gate"]) for w in blokady_kryt))
    if pominiete:
        uwagi.append(f"bramki pominięte (brak danych): {pominiete}")
    return _w(9, "Synteza i werdykt", status, blokada, uwagi=uwagi,
              metryki={"werdykt": werdykt, "scoring": scoring,
                       "blokady_krytyczne": [w["gate"] for w in blokady_kryt],
                       "do_poprawy": [w["gate"] for w in fail
                                      if w["blokada"] not in ("KRYTYCZNA", "BLOK")],
                       "pominiete": pominiete, "plan_naprawczy": plan})


_DISPATCH = {"pre-0": pre0, 0: gate0, 1: gate1, 2: gate2, 3: gate3, 4: gate4,
             5: gate5, 6: gate6, 7: gate7}


def uruchom(katalog_sprawy: str, sygnatura: str, ktore=None, wiernosc_fn=None) -> dict:
    """Uruchamia bramki nad .danaco-index sprawy. `ktore`: lista nr bramek (None=wszystkie 0-9)."""
    # Walidacja zakresu: nieznane id bramki to błąd wywołania, nie cicho pusty audyt
    # (literówka w `ktore` dawała wcześniej 0 walidatorów → fałszywe DOPUSZCZONE).
    znane = set(_DISPATCH) | {8, 9}
    if ktore is not None:
        nieznane = [g for g in ktore if g not in znane]
        if nieznane:
            return {"_blad": "NIEZNANE_BRAMKI", "nieznane": nieznane,
                    "dozwolone": sorted(znane, key=str)}
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    idx = rej._wczytaj_index()
    wszystkie = ktore if ktore is not None else list(range(10))
    wyniki = []
    for g in wszystkie:
        if g in _DISPATCH:
            wyniki.append(_DISPATCH[g](idx))
        elif g == 8:
            wyniki.append(gate8(idx, wiernosc_fn))
        # g == 9 (synteza) obsługiwane po pętli — operuje na wynikach 0–8, nie na idx
    # Werdykt liczony z bramek-walidatorów (0–8, pre-0) — przed dołączeniem syntezy.
    # UCZCIWOŚĆ POMIARU (anty fail-open): gdy ŻADNA bramka nie miała danych do oceny
    # (wszystkie POMINIĘTE — np. pusta sprawa), werdykt to DO_POPRAWY, nie DOPUSZCZONE:
    # brak danych nie jest dowodem jakości.
    fail = [w for w in wyniki if w["status"] == FAIL]
    blokady_kryt = [w for w in fail if w["blokada"] in ("KRYTYCZNA", "BLOK")]
    ocenialne = sum(1 for w in wyniki if w["status"] in (PASS, FAIL))
    if ocenialne == 0:
        werdykt = "DO_POPRAWY"
    else:
        werdykt = "DOPUSZCZONE" if not fail else ("ZABLOKOWANE" if blokady_kryt else "DO_POPRAWY")
    score = round(100 * sum(1 for w in wyniki if w["status"] == PASS) / max(ocenialne, 1))
    # C1 — bramka 9: realny wiersz syntezy (gdy pełny audyt albo 9 zażądana jawnie).
    if (ktore is None) or (9 in ktore):
        wyniki.append(gate9(wyniki, werdykt=werdykt, scoring=score))
    # Wersja audytu = liczba dotychczasowych audytów + 1 (z dziennika, przed nowym wpisem).
    wersja = 1 + sum(1 for w in rej.odczytaj_log() if w.get("zdarzenie") == "AUDYT")
    # Zakres audytu jest CZĘŚCIĄ werdyktu: audyt subsetem (np. ktore=[0]) jest jawnie
    # oznaczany, żeby cząstkowy wynik nie podszywał się w UI HUB-a pod pełny audyt.
    zakres = "pelny" if ktore is None else sorted(ktore, key=str)
    # D-07 — migawka wersji sekcji-wejść: zapisujemy wersje sekcji odczytanych z
    # .danaco-index w momencie audytu, by werdykt był zaczepiony o konkretny stan
    # danych (rewizja sekcji po audycie unieważnia migawkę). Źródło: monotoniczny
    # licznik `wersja_sekcji` rejestru; brak licznika → pusty snapshot (kompatybilnie).
    wersja_sekcji_wejsc = dict(idx.get("wersja_sekcji") or {})
    raport = {
        "sygnatura": sygnatura,
        "wersja": wersja,
        "werdykt": werdykt,
        "zakres": zakres,
        "wersja_sekcji_wejsc": wersja_sekcji_wejsc,
        "scoring": score,
        "ocenialne": ocenialne,
        "fail": len(fail),
        "blokady_krytyczne": len(blokady_kryt),
        "bramki": wyniki,
    }
    if ocenialne == 0:
        raport["uwaga"] = ("BRAK_DANYCH: żadna bramka nie miała danych do oceny — "
                           "werdykt DO_POPRAWY z zasady uczciwości pomiaru")
    # H1 — utrwalenie raportu w rejestrze sprawy (kontrakt narzędzia gate_audyt:
    # „Zapisuje raport do sprawy"). Audyt jest tolerancyjny na błąd zapisu: brak
    # możliwości utrwalenia nie unieważnia samego werdyktu.
    try:
        rej.zapisz_sekcje("audyt", raport, etap="DanacoGate")
        rej.dopisz_log("AUDYT", etap="DanacoGate",
                       szczegoly={"werdykt": werdykt, "scoring": score, "wersja": wersja,
                                  "zakres": zakres,
                                  "fail": len(fail), "blokady_krytyczne": len(blokady_kryt)})
    except Exception:  # noqa: BLE001 — fail-safe persystencja
        pass
    return raport
