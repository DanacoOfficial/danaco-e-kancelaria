#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoGraf — zapytania nad grafem sprawy (Danaco Core CRS Pro)
=============================================================

Graf zyje jako sekcja `.danaco-index` (wezly + krawedzie). Tu: czyste funkcje
zapytan, ktore zamieniaja prace prozą na operacje policzalne:

  - sprzecznosci()      — konfliktowe krawedzie (cos udowadnia X i cos podwaza X)
  - najslabsze_ogniwo() — wezel o najnizszej pewnosci na sciezkach argumentacji
  - sciezka_armaty()    — najsilniejszy lancuch fakt->dowod->norma->orzeczenie->skutek
  - przeciecia_przeciwnika() — normy przecinajace sciezke przeciwnika (DanacoArmata)

Pewnosc wezla: 'wysoka'=1.0 'srednia'=0.6 'niska'=0.3 (brak=0.5).

Sila sciezki (selekcja armaty): NIE srednia pewnosc (premiowala wariant ostrozny
i karala ofensywny — system wybieral przecietnosc), lecz polaczenie minimum
(najslabsze ogniwo = podloga odpornosci) z wartoscia oczekiwana (pulap x
prawdopodobienstwo), gdzie pulap=max pewnosci, prawdopodobienstwo=srednia
geometryczna. Wagi: danaco_wspolne.progi.ARMATA_SELEKCJA. Dzieki temu ryzykowna,
ale wysoko punktujaca linia moze przejsc selekcje. Szczegoly: sciezka_armaty().
"""
from __future__ import annotations

_PEWNOSC = {"wysoka": 1.0, "srednia": 0.6, "niska": 0.3}
_WZMACNIA = {"udowadnia", "wzmacnia", "wynika_z"}
_OSLABIA = {"podwaza", "wyklucza"}
_KOLEJNOSC = ["fakt", "dowod", "norma", "orzeczenie", "skutek"]

# Spójność słownika relacji/typów z warstwą integralności (wykrycie dryfu między
# modułami — dodanie typu/relacji w jednym miejscu nie może milcząco rozjechać
# drugiego). Import obronny: w środowisku serwera pakiet danaco_graf jest na ścieżce.
try:
    from danaco_graf.integralnosc import (RELACJE as _RELACJE_KANON,
                                          TYPY_WEZLOW as _TYPY_KANON)
    assert _WZMACNIA | _OSLABIA <= _RELACJE_KANON, \
        "graf.py: relacja spoza kanonu integralnosc.RELACJE"
    assert set(_KOLEJNOSC) <= _TYPY_KANON, \
        "graf.py: typ w _KOLEJNOSC spoza kanonu integralnosc.TYPY_WEZLOW"
except ImportError:
    pass

# Wagi selekcji armaty z jednego zrodla prawdy (progi.py). Import obronny:
# gdy danaco_wspolne nie jest na sciezce (uruchomienie standalone modulu),
# spadamy na te same wartosci domyslne — bez twardej zaleznosci.
try:
    from danaco_wspolne import progi as _progi
    _WAGA_MIN_OGNIWA = float(_progi.ARMATA_SELEKCJA["waga_min_ogniwa"])
    _WAGA_WARTOSC_OCZEKIWANA = float(_progi.ARMATA_SELEKCJA["waga_wartosc_oczekiwana"])
except Exception:  # noqa: BLE001 — brak progi/klucza nie moze wywrocic zapytan grafu
    _WAGA_MIN_OGNIWA, _WAGA_WARTOSC_OCZEKIWANA = 0.4, 0.6


def _pewnosc(w: dict) -> float:
    return _PEWNOSC.get(str(w.get("pewnosc", "")).lower(), 0.5)


def _profil_sily(pewnosci: list[float]) -> dict:
    """Profil sily lancucha z pewnosci jego wezlow — bez sredniej arytmetycznej.

    Zwraca skladowe selekcji armaty (jawne, audytowalne na checkpoincie wyboru
    wiodacej linii):
      - min_ogniwa          = najslabsze ogniwo (minimum) — podloga odpornosci,
      - pulap               = najmocniejsze ogniwo (max) — sufit/orez,
      - prawdopodobienstwo  = srednia geometryczna pewnosci (nie karze dlugosci
                              lancucha tak jak iloczyn),
      - wartosc_oczekiwana  = pulap x prawdopodobienstwo,
      - sila                = waga_min·min_ogniwa + waga_ev·wartosc_oczekiwana.
    """
    if not pewnosci:
        return {"sila": 0.0, "min_ogniwa": 0.0, "pulap": 0.0,
                "prawdopodobienstwo": 0.0, "wartosc_oczekiwana": 0.0}
    min_ogniwa = min(pewnosci)
    pulap = max(pewnosci)
    iloczyn = 1.0
    for p in pewnosci:
        iloczyn *= p
    prawdopodobienstwo = iloczyn ** (1.0 / len(pewnosci))
    wartosc_oczekiwana = pulap * prawdopodobienstwo
    sila = (_WAGA_MIN_OGNIWA * min_ogniwa
            + _WAGA_WARTOSC_OCZEKIWANA * wartosc_oczekiwana)
    return {"sila": round(sila, 3), "min_ogniwa": round(min_ogniwa, 3),
            "pulap": round(pulap, 3),
            "prawdopodobienstwo": round(prawdopodobienstwo, 3),
            "wartosc_oczekiwana": round(wartosc_oczekiwana, 3)}


def _indeks(graf: dict):
    wezly = {w["id"]: w for w in graf.get("wezly", [])}
    kraw = graf.get("krawedzie", [])
    return wezly, kraw


def _strona_krawedzi(k: dict, wezly: dict) -> str:
    """Patch hotfix 2026-06-20 #3: ustala stronę procesu, z której pochodzi krawędź.
    Kolejność źródeł: jawne pole 'strona' na krawędzi → 'strona' węzła źródłowego.
    Brak danych = 'neutralna' (zachowawczo — sprzeczność liczona)."""
    s = (k.get("strona") or "").strip().lower()
    if s:
        return s
    wez_od = wezly.get(k.get("od"), {})
    s = (wez_od.get("strona") or "").strip().lower()
    return s or "neutralna"


def sprzecznosci(graf: dict) -> list[dict]:
    """Wezly konfliktowe + jawne 'wyklucza'.

    Patch hotfix 2026-06-20 #3: w sporze sądowym ten sam węzeł BYWA wzmacniany przez własną
    stronę i podważany przez przeciwnika — to KONTRADYKTORYJNOŚĆ SPORU, nie
    niespójność narracji. Gate 7 zgłasza sprzeczność tylko gdy ta sama strona
    (powod/pozwany/...) jednocześnie wzmacnia i podważa tezę — wtedy to faktyczny
    konflikt wewnątrz linii. Krawędzie bez oznaczenia strony liczymy zachowawczo
    (jak dotąd) — kompatybilność wsteczna z grafami sprzed patcha.
    """
    wezly, kraw = _indeks(graf)
    # wzm/osl indeksowane parą (cel, strona)
    wzm: dict[tuple, list] = {}
    osl: dict[tuple, list] = {}
    for k in kraw:
        cel = k.get("do")
        strona = _strona_krawedzi(k, wezly)
        if k.get("relacja") in _WZMACNIA:
            wzm.setdefault((cel, strona), []).append(k.get("od"))
        elif k.get("relacja") in _OSLABIA:
            osl.setdefault((cel, strona), []).append(k.get("od"))
    out = []
    # sprzeczność tylko gdy ta sama strona wzmacnia i podważa
    for (cel, strona) in set(wzm) & set(osl):
        out.append({"wezel": cel, "typ": wezly.get(cel, {}).get("typ"),
                    "strona": strona,
                    "wzmacniaja": wzm[(cel, strona)],
                    "oslabiaja": osl[(cel, strona)],
                    "opis": ("wezel jednoczesnie wzmacniany i podwazany przez "
                             f"te sama strone ({strona})")})
    for k in kraw:
        if k.get("relacja") == "wyklucza":
            out.append({"wezel": k.get("do"), "wyklucza_od": k.get("od"),
                        "opis": "jawne wykluczenie"})
    return out


def najslabsze_ogniwo(graf: dict) -> dict | None:
    """Wezel o najnizszej pewnosci sposrod wezlow uczestniczacych w argumentacji."""
    wezly, kraw = _indeks(graf)
    uczestnicy = set()
    for k in kraw:
        uczestnicy.add(k.get("od")); uczestnicy.add(k.get("do"))
    kand = [wezly[i] for i in uczestnicy if i in wezly]
    if not kand:
        return None
    naj = min(kand, key=_pewnosc)
    return {"id": naj["id"], "typ": naj.get("typ"),
            "pewnosc": naj.get("pewnosc", "nieokreslona"),
            "pewnosc_num": _pewnosc(naj)}


def _nastepcy(kraw, od, relacje=None):
    return [k["do"] for k in kraw if k.get("od") == od
            and (relacje is None or k.get("relacja") in relacje)]


def sciezka_armaty(graf: dict, limit: int = 3, *,
                   max_eksploracji: int = 50000, max_glebokosc: int = 200) -> list[dict]:
    """Najsilniejsze lancuchy fakt->...->skutek.

    Sila NIE jest srednia pewnoscia wezlow (srednia premiowala wariant ostrozny i
    karala ofensywny — selekcja zbiegala do przecietnosci). Sila = minimum
    (najslabsze ogniwo) + wartosc oczekiwana (pulap x prawdopodobienstwo) —
    patrz `_profil_sily`. Kazdy element wyniku niesie jawne skladowe (min_ogniwa,
    pulap, prawdopodobienstwo, wartosc_oczekiwana) — czytelne na checkpoincie
    zatwierdzenia wiodacej linii.

    Przeszukiwanie ITERACYJNE (jawny stos) z twardymi limitami — bez rekurencji
    (brak RecursionError na dlugich lancuchach) i bez wykladniczego rozrostu na
    gestych grafach: `max_eksploracji` ogranicza liczbe rozwinietych sciezek,
    `max_glebokosc` dlugosc pojedynczego lancucha (H8). Cykle odciete przez
    `n not in slad`."""
    wezly, kraw = _indeks(graf)
    nastepcy: dict[str, list[str]] = {}
    for k in kraw:
        if k.get("relacja") in _WZMACNIA:
            nastepcy.setdefault(k.get("od"), []).append(k.get("do"))
    sciezki = []
    starty = [w["id"] for w in wezly.values() if w.get("typ") == "fakt"] or list(wezly)
    stos: list[list[str]] = [[s] for s in starty]
    licznik = 0
    while stos and licznik < max_eksploracji:
        slad = stos.pop()
        licznik += 1
        nast = [n for n in nastepcy.get(slad[-1], []) if n not in slad]
        if not nast or len(slad) >= max_glebokosc:
            if len(slad) >= 2:
                pew = [_pewnosc(wezly[i]) for i in slad if i in wezly]
                profil = _profil_sily(pew)
                sciezki.append({"sciezka": slad, **profil, "ogniw": len(slad)})
            continue
        for n in nast:
            stos.append(slad + [n])
    # Sortowanie: najpierw sila, dalej wartosc oczekiwana (upside), potem
    # odpornosc (min_ogniwa), na koncu dlugosc — tiebreak premiuje linie o
    # wyzszym pulapie, nie najdluzsze/najbezpieczniejsze.
    sciezki.sort(key=lambda x: (-x["sila"], -x["wartosc_oczekiwana"],
                                -x["min_ogniwa"], -x["ogniw"]))
    return sciezki[:limit]


def przeciecia_przeciwnika(graf: dict) -> list[dict]:
    """Wezly (normy/orzeczenia) przecinajace sciezke przeciwnika — relacja
    'podwaza'/'wyklucza' skierowana na wezly typu teza/fakt przeciwnika.
    Uzywane przez pipeline DanacoArmata."""
    wezly, kraw = _indeks(graf)
    out = []
    for k in kraw:
        if k.get("relacja") in _OSLABIA:
            zrod = wezly.get(k.get("od"), {})
            cel = wezly.get(k.get("do"), {})
            if zrod.get("typ") in ("norma", "orzeczenie"):
                out.append({"oręż": k.get("od"), "typ": zrod.get("typ"),
                            "przecina": k.get("do"), "cel_typ": cel.get("typ"),
                            "sila": _pewnosc(zrod)})
    out.sort(key=lambda x: -x["sila"])
    return out


def kandydaci_z_pvp(pvp: dict | None,
                    rekomendacja: dict | None = None) -> list[dict]:
    """Buduje kandydatow armaty z PVP (sciezki_wygrywajace) DanacoSubsumpcja.

    Naprawa W-sekwencja-3 (DRUGA_FALA): selekcja armaty potrafila JUZ scalac
    kandydatow Ratio (`scal_kandydatow_armaty`), ale w produkcji Ratio NIGDY ich
    nie produkowala — zapisywala wylacznie `sciezki_wygrywajace` (warianty PVP
    A/B/C) i `rekomendacja_strategiczna`, a sekcji `kandydaci_armaty` nikt nie
    tworzyl. Przez to os wskazana przez agenta (PVP / rekomendacja) NIE wchodzila
    realnie do selekcji armaty glownej (Trigger) — scalanie bylo martwa galezia.

    Ten producent zamienia warianty PVP na liste kandydatow w KSZTALCIE, ktory
    `scal_kandydatow_armaty` i `selekcja_armaty` juz czytaja (pola dopasowania osi
    + zrodla sily). NIE zmienia formuly sily grafu — kandydat Ratio bez poparcia
    w grafie dostaje sile DEKLAROWANA przez Ratio (`szanse_powodzenia`), a most
    odczyta go przez `ratio_ref` (id/wariant/norma/uzasadnienie). Kotwica wezla
    armaty (sciezka/ratio_ref) pozostaje nienaruszona.

    Zasady (zachowawcze, addytywne):
      • zrodlem prawdy sa warianty PVP: `pvp['warianty'] = {A:{...}, B:{...}, ...}`,
      • kazdy wariant → jeden kandydat: id='WARIANT_<klucz>', sila z
        `szanse_powodzenia` (parsowane jak w scal_kandydatow_armaty: 0..1 lub %),
        uzasadnienie z `teoria_sprawy` (gdy brak — `srodki`/`ocena_ryzyka`),
      • wariant rekomendowany (rekomendacja.wybrany_wariant) jest oznaczony
        `rekomendowany=True` — operator widzi os jawnie wskazana przez agenta;
        przy remisie sily ten wariant ma pierwszenstwo (stabilny tiebreak),
      • brak PVP/wariantow → [] (bez efektu, kompatybilnosc wsteczna).

    Zwraca liste kandydatow (NIE scaloną — scalanie z grafem robi
    `scal_kandydatow_armaty`)."""
    if not isinstance(pvp, dict):
        return []
    warianty = pvp.get("warianty")
    if not isinstance(warianty, dict) or not warianty:
        return []

    wybrany = None
    if isinstance(rekomendacja, dict):
        wybrany = rekomendacja.get("wybrany_wariant") or rekomendacja.get("wariant")

    def _sila_wariantu(war: dict) -> float:
        for klucz in ("szanse_powodzenia", "sila", "szanse"):
            v = war.get(klucz)
            if isinstance(v, (int, float)):
                return float(v)
            if isinstance(v, str):
                try:
                    return float(v.strip().rstrip("%")) / (100.0 if "%" in v else 1.0)
                except ValueError:
                    continue
        return 0.0

    kandydaci: list[dict] = []
    for klucz in sorted(warianty):
        war = warianty.get(klucz)
        if not isinstance(war, dict):
            continue
        uzas = (war.get("teoria_sprawy") or war.get("srodki")
                or war.get("ocena_ryzyka") or "")
        kand = {
            "id": f"WARIANT_{klucz}",
            "wariant": klucz,
            "tytul": f"PVP {klucz}",
            "sila": _sila_wariantu(war),
            "uzasadnienie": str(uzas),
            "zrodlo_ratio": "pvp",
            "rekomendowany": bool(wybrany) and str(klucz) == str(wybrany),
        }
        # Norma osi — gdy wariant ją niesie (dopasowanie osi graf↔ratio w _osie).
        for pole in ("norma", "norma_prawna"):
            if war.get(pole):
                kand[pole] = war[pole]
        kandydaci.append(kand)

    # Rekomendowany wariant na czele przy remisie sily — stabilny, jawny tiebreak.
    kandydaci.sort(key=lambda k: (-float(k.get("sila", 0.0)),
                                  0 if k.get("rekomendowany") else 1,
                                  str(k.get("wariant", ""))))
    return kandydaci


def scal_kandydatow_armaty(sciezki_grafu: list[dict],
                           kandydaci_ratio: list[dict] | None,
                           limit: int = 3) -> list[dict]:
    """Scala kandydatów armaty z DWÓCH źródeł: topologii grafu (sciezka_armaty)
    oraz kandydatów strategicznych z DanacoSubsumpcja (sekcja `kandydaci_armaty`).

    Naprawa W-formularze-4 / W-glebia-6: selekcja armaty czytała WYŁĄCZNIE
    topologię grafu i ignorowała `kandydaci_armaty` wyprodukowane przez Ratio
    (PVP, kwalifikacje alternatywne, oś wskazana przez agenta). Przez to oś,
    którą agent jawnie wskazał jako decydującą, mogła w ogóle nie wejść do
    selekcji, jeśli nie miała odpowiednika w grafie.

    Zasada scalania (zachowawcza, bez zmiany formuły siły):
      - ścieżki grafu zachowują policzalną siłę (min_ogniwa + EV) — to one
        ustalają ranking,
      - kandydat Ratio, którego oś (po `id`/`sciezka`/`norma`) pokrywa się ze
        ścieżką grafu, WZBOGACA tę ścieżkę polem `ratio_ref` (nie zmienia siły),
      - kandydat Ratio BEZ odpowiednika w grafie jest DOŁĄCZANY jako pozycja
        `zrodlo='ratio'` z siłą deklarowaną przez Ratio (`sila`/`szanse`),
        aby nie zniknął z selekcji — z jawnym znacznikiem, że nie ma poparcia
        w policzalnej topologii grafu (operator to widzi na checkpoincie).

    Zwraca listę kandydatów posortowaną malejąco po sile (graf przed Ratio
    przy remisie — policzalne ma pierwszeństwo nad deklarowanym)."""
    sciezki_grafu = list(sciezki_grafu or [])
    kandydaci_ratio = list(kandydaci_ratio or [])

    def _osie(k: dict) -> set:
        """Zbiór identyfikatorów osi kandydata (do dopasowania graf↔ratio)."""
        osie = set()
        for klucz in ("id", "wariant", "norma", "norma_prawna", "tytul"):
            v = k.get(klucz)
            if isinstance(v, str) and v.strip():
                osie.add(v.strip().lower())
        sc = k.get("sciezka")
        if isinstance(sc, list):
            osie.update(str(x).lower() for x in sc)
        return osie

    # Wzbogacenie ścieżek grafu o referencję do pokrywającego się kandydata Ratio
    niepowiazane_ratio = list(kandydaci_ratio)
    for sg in sciezki_grafu:
        sg.setdefault("zrodlo", "graf")
        osie_sg = set(str(x).lower() for x in sg.get("sciezka", [])) | {
            str(sg.get("id", "")).lower()
        }
        for kr in list(niepowiazane_ratio):
            if _osie(kr) & osie_sg:
                sg["ratio_ref"] = {k: kr.get(k) for k in
                                   ("id", "wariant", "norma", "norma_prawna",
                                    "tytul", "uzasadnienie") if kr.get(k)}
                niepowiazane_ratio.remove(kr)
                break

    # Kandydaci Ratio bez poparcia w grafie — dołączani, by nie zniknęli z selekcji
    def _sila_ratio(k: dict) -> float:
        for klucz in ("sila", "szanse_powodzenia", "szanse"):
            v = k.get(klucz)
            if isinstance(v, (int, float)):
                return float(v)
            if isinstance(v, str):
                try:
                    return float(v.strip().rstrip("%")) / (
                        100.0 if "%" in v else 1.0)
                except ValueError:
                    pass
        return 0.0

    doloz = []
    for kr in niepowiazane_ratio:
        poz = {
            "sciezka": kr.get("sciezka") or [kr.get("id") or kr.get("wariant")
                                             or kr.get("tytul") or "?"],
            "sila": _sila_ratio(kr),
            "min_ogniwa": 0.0, "pulap": 0.0,
            "prawdopodobienstwo": 0.0, "wartosc_oczekiwana": 0.0,
            "ogniw": 0,
            "zrodlo": "ratio",
            "bez_poparcia_w_grafie": True,
            "ratio_ref": {k: kr.get(k) for k in
                          ("id", "wariant", "norma", "norma_prawna", "tytul",
                           "uzasadnienie") if kr.get(k)},
        }
        # W-sekwencja-3: znacznik osi rekomendowanej przez Ratio (jawny na
        # checkpoincie operatora). Addytywny — NIE zmienia kotwicy węzła
        # (sciezka/ratio_ref), którą czyta most.
        if kr.get("rekomendowany"):
            poz["rekomendowany"] = True
        doloz.append(poz)

    polaczone = sciezki_grafu + doloz
    # graf (policzalne) przed ratio (deklarowane) przy równej sile — tiebreak.
    # W-sekwencja-3: przy remisie wśród kandydatów Ratio oś REKOMENDOWANA przez
    # agenta ma pierwszeństwo (0 < 1) — jawnie wskazana linia nie ginie w remisie.
    polaczone.sort(key=lambda x: (-float(x.get("sila", 0.0)),
                                  0 if x.get("zrodlo") == "graf" else 1,
                                  0 if x.get("rekomendowany") else 1,
                                  -float(x.get("wartosc_oczekiwana", 0.0)),
                                  -float(x.get("min_ogniwa", 0.0))))
    return polaczone[:limit]


def podsumowanie(graf: dict) -> dict:
    return {
        "wezly": len(graf.get("wezly", [])),
        "krawedzie": len(graf.get("krawedzie", [])),
        "sprzecznosci": len(sprzecznosci(graf)),
        "najslabsze_ogniwo": najslabsze_ogniwo(graf),
        "sciezek_armaty": len(sciezka_armaty(graf, 99)),
    }


if __name__ == "__main__":
    g = {"wezly": [
        {"id": "F1", "typ": "fakt", "pewnosc": "wysoka"},
        {"id": "D1", "typ": "dowod", "pewnosc": "wysoka"},
        {"id": "N1", "typ": "norma", "pewnosc": "srednia"},
        {"id": "O1", "typ": "orzeczenie", "pewnosc": "wysoka"},
        {"id": "S1", "typ": "skutek", "pewnosc": "niska"},
        {"id": "TP", "typ": "teza"},
    ], "krawedzie": [
        {"od": "D1", "do": "F1", "relacja": "udowadnia"},
        {"od": "F1", "do": "N1", "relacja": "wynika_z"},
        {"od": "N1", "do": "O1", "relacja": "wzmacnia"},
        {"od": "O1", "do": "S1", "relacja": "wzmacnia"},
        {"od": "N1", "do": "TP", "relacja": "podwaza"},
        {"od": "X", "do": "TP", "relacja": "wzmacnia"},
    ]}
    import json
    print("podsumowanie:", json.dumps(podsumowanie(g), ensure_ascii=False))
    print("sprzecznosci:", sprzecznosci(g))
    print("armata top:", sciezka_armaty(g, 2))
    print("przeciecia:", przeciecia_przeciwnika(g))
