#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoGraf — warstwa integralności grafu sprawy
============================================================

Operacje mutujące graf (`dodaj_wezel`, `dodaj_krawedz`, `dodaj_podgraf`)
przechodzą przez ten moduł: zamknięte słowniki typów/relacji, unikalność id,
istnienie końców krawędzi, zakaz duplikatu krawędzi. Rejestr sprawy
(danaco_rejestr.rejestr) woła te funkcje wewnątrz swojej mutacji pod blokadą —
tu jest WYŁĄCZNIE logika walidacji i mutacji słownika grafu (zero I/O).

Zasady zgodności (świadome decyzje, nie przeoczenia):
- duplikat id z IDENTYCZNĄ treścią = idempotentne OK (powtórka przebiegu
  pipeline'u nie jest błędem); inna treść = GRAF_DUPLIKAT_WEZLA — do zmiany
  treści służy jawne `aktualizuj_wezel`;
- `pewnosc` nie jest wymuszana twardo przy dodaniu (istniejące przebiegi
  dodają tezy bez pewności) — jej brak raportuje `graf_waliduj` jako
  OSTRZEŻENIE, nie błąd blokujący.

`graf_waliduj(graf)` — pełny przebieg integralności: duplikaty węzłów/krawędzi,
sieroce krawędzie, złe typy/relacje, cykle w relacjach `wynika_z`, węzły bez
pewności. Zwraca {ok, problemy: [{kod, waga, opis, ...}]}; ok=False tylko przy
problemach wagi 'blad' (ostrzeżenia nie blokują).
"""
from __future__ import annotations

# Zamknięte słowniki — wartości faktycznie używane w systemie.
TYPY_WEZLOW = {"fakt", "dowod", "norma", "orzeczenie", "skutek", "teza", "zarzut"}
RELACJE = {"udowadnia", "wzmacnia", "wynika_z", "podwaza", "wyklucza"}

WAGA_BLAD, WAGA_OSTRZEZENIE = "blad", "ostrzezenie"


class BladGrafu(ValueError):
    """Błąd integralności grafu: kod (stały, testowalny), opis, szczegóły.
    Warstwa narzędzi MCP mapuje go 1:1 na DanacoError (koperta odpowiedzi)."""

    def __init__(self, kod: str, opis: str, szczegoly: dict | None = None):
        super().__init__(f"{kod}: {opis}")
        self.kod = kod
        self.opis = opis
        self.szczegoly = dict(szczegoly or {})


def _wezly(graf: dict) -> list[dict]:
    return graf.setdefault("wezly", [])


def _krawedzie(graf: dict) -> list[dict]:
    return graf.setdefault("krawedzie", [])


def _znajdz_wezel(graf: dict, wid: str) -> dict | None:
    for w in _wezly(graf):
        if w.get("id") == wid:
            return w
    return None


def _klucz_krawedzi(k: dict) -> tuple:
    return (k.get("od"), k.get("do"), k.get("relacja"))


# ── mutatory z walidacją ─────────────────────────────────────────────────────

def dodaj_wezel(graf: dict, wid: str, typ: str, **atrybuty) -> dict:
    """Dodaje węzeł po walidacji: typ z zamkniętego słownika, unikalność id.
    Duplikat id z identyczną treścią = idempotentny no-op; z inną treścią =
    GRAF_DUPLIKAT_WEZLA (użyj aktualizuj_wezel). Zwraca {dodano|idempotentny}."""
    if not wid or not str(wid).strip():
        raise BladGrafu("GRAF_PUSTE_ID", "węzeł wymaga niepustego id")
    if typ not in TYPY_WEZLOW:
        raise BladGrafu("GRAF_ZLY_TYP_WEZLA",
                        f"typ '{typ}' spoza słownika typów węzłów",
                        {"id": wid, "typ": typ, "dozwolone": sorted(TYPY_WEZLOW)})
    nowy = {"id": wid, "typ": typ, **atrybuty}
    obecny = _znajdz_wezel(graf, wid)
    if obecny is not None:
        if obecny == nowy:
            return {"id": wid, "idempotentny": True}
        raise BladGrafu("GRAF_DUPLIKAT_WEZLA",
                        f"węzeł '{wid}' już istnieje z inną treścią — "
                        f"do zmiany służy aktualizuj_wezel",
                        {"id": wid, "obecny": obecny, "nowy": nowy})
    _wezly(graf).append(nowy)
    return {"id": wid, "dodano": True}


def aktualizuj_wezel(graf: dict, wid: str, typ: str | None = None,
                     **atrybuty) -> dict:
    """Jawna aktualizacja istniejącego węzła (kontrapunkt do zakazu duplikatu):
    scala atrybuty, opcjonalnie zmienia typ (nadal ze słownika)."""
    obecny = _znajdz_wezel(graf, wid)
    if obecny is None:
        raise BladGrafu("GRAF_BRAK_WEZLA",
                        f"węzeł '{wid}' nie istnieje — aktualizacja niemożliwa",
                        {"id": wid})
    if typ is not None:
        if typ not in TYPY_WEZLOW:
            raise BladGrafu("GRAF_ZLY_TYP_WEZLA",
                            f"typ '{typ}' spoza słownika typów węzłów",
                            {"id": wid, "typ": typ, "dozwolone": sorted(TYPY_WEZLOW)})
        obecny["typ"] = typ
    obecny.update(atrybuty)
    return {"id": wid, "zaktualizowano": True}


def dodaj_krawedz(graf: dict, od: str, do: str, relacja: str, **atrybuty) -> dict:
    """Dodaje krawędź po walidacji: oba końce istnieją, relacja ze słownika,
    zakaz duplikatu (od, do, relacja). Identyczny duplikat = idempotentny no-op."""
    if relacja not in RELACJE:
        raise BladGrafu("GRAF_ZLA_RELACJA",
                        f"relacja '{relacja}' spoza słownika relacji",
                        {"od": od, "do": do, "relacja": relacja,
                         "dozwolone": sorted(RELACJE)})
    brak = [w for w in (od, do) if _znajdz_wezel(graf, w) is None]
    if brak:
        raise BladGrafu("GRAF_BRAK_KONCA_KRAWEDZI",
                        f"krawędź {od}->{do} wskazuje nieistniejące węzły: {brak}",
                        {"od": od, "do": do, "relacja": relacja, "brak": brak})
    nowa = {"od": od, "do": do, "relacja": relacja, **atrybuty}
    for k in _krawedzie(graf):
        if _klucz_krawedzi(k) == (od, do, relacja):
            if k == nowa:
                return {"od": od, "do": do, "relacja": relacja, "idempotentny": True}
            raise BladGrafu("GRAF_DUPLIKAT_KRAWEDZI",
                            f"krawędź ({od}, {do}, {relacja}) już istnieje",
                            {"od": od, "do": do, "relacja": relacja, "obecna": k})
    _krawedzie(graf).append(nowa)
    return {"od": od, "do": do, "relacja": relacja, "dodano": True}


def dodaj_podgraf(graf: dict, wezly: list[dict], krawedzie: list[dict]) -> dict:
    """Operacja ATOMOWA dla wzorca „teza + dowody + krawędzie":
    walidacja CAŁOŚCI na kopii roboczej przed zapisem — błąd w środku nie
    zostawia częściowego stanu. Mutacja oryginału dopiero po sukcesie kopii."""
    import copy
    kopia = copy.deepcopy({"wezly": _wezly(graf), "krawedzie": _krawedzie(graf)})
    wyniki_w, wyniki_k = [], []
    for w in (wezly or []):
        if not isinstance(w, dict) or "id" not in w or "typ" not in w:
            raise BladGrafu("GRAF_ZLY_WEZEL_PODGRAFU",
                            "węzeł podgrafu wymaga pól 'id' i 'typ'", {"wezel": w})
        atr = {k: v for k, v in w.items() if k not in ("id", "typ")}
        wyniki_w.append(dodaj_wezel(kopia, w["id"], w["typ"], **atr))
    for k in (krawedzie or []):
        if not isinstance(k, dict) or not {"od", "do", "relacja"} <= set(k):
            raise BladGrafu("GRAF_ZLA_KRAWEDZ_PODGRAFU",
                            "krawędź podgrafu wymaga pól 'od', 'do', 'relacja'",
                            {"krawedz": k})
        atr = {x: v for x, v in k.items() if x not in ("od", "do", "relacja")}
        wyniki_k.append(dodaj_krawedz(kopia, k["od"], k["do"], k["relacja"], **atr))
    # sukces całości — dopiero teraz mutacja oryginału (jedna podmiana list)
    graf["wezly"][:] = kopia["wezly"]
    graf["krawedzie"][:] = kopia["krawedzie"]
    return {"wezly_dodane": sum(1 for r in wyniki_w if r.get("dodano")),
            "wezly_idempotentne": sum(1 for r in wyniki_w if r.get("idempotentny")),
            "krawedzie_dodane": sum(1 for r in wyniki_k if r.get("dodano")),
            "krawedzie_idempotentne": sum(1 for r in wyniki_k if r.get("idempotentny"))}


# ── pełny przebieg integralności ─────────────────────────────────────────────

def _cykle_wynika_z(wezly_id: set, krawedzie: list[dict]) -> list[list[str]]:
    """Cykle w podgrafie relacji `wynika_z` (DFS z kolorowaniem).

    Implementacja ITERACYJNA (jawny stos) — graf sprawy może mieć łańcuch
    `wynika_z` dłuższy niż limit rekurencji Pythona, a `graf_waliduj` ma taki
    patologiczny graf WYKRYĆ, nie wywrócić się na nim RecursionError (H8)."""
    nastepcy: dict[str, list[str]] = {}
    for k in krawedzie:
        if k.get("relacja") == "wynika_z":
            nastepcy.setdefault(k.get("od"), []).append(k.get("do"))
    BIALY, SZARY, CZARNY = 0, 1, 2
    kolor = {w: BIALY for w in set(nastepcy) | {x for n in nastepcy.values() for x in n}}
    cykle: list[list[str]] = []

    for start in list(kolor):
        if kolor[start] != BIALY:
            continue
        sciezka: list[str] = [start]          # bieżąca ścieżka = węzły SZARE
        stos = [(start, iter(nastepcy.get(start, ())))]
        kolor[start] = SZARY
        while stos:
            w, it = stos[-1]
            nast = next(it, None)
            if nast is None:                  # następcy wyczerpani — zejście
                stos.pop()
                sciezka.pop()
                kolor[w] = CZARNY
                continue
            c = kolor.get(nast, BIALY)
            if c == SZARY:                    # krawędź wsteczna → cykl
                if nast in sciezka:
                    cykle.append(sciezka[sciezka.index(nast):] + [nast])
            elif c == BIALY:                  # wejście w głąb
                kolor[nast] = SZARY
                sciezka.append(nast)
                stos.append((nast, iter(nastepcy.get(nast, ()))))
    return cykle


def graf_waliduj(graf: dict) -> dict:
    """Pełny przebieg integralności grafu. Zwraca {ok, problemy: [...]};
    ok=False wyłącznie przy problemach wagi 'blad' (brak pewności = ostrzeżenie)."""
    graf = graf or {}
    wezly = graf.get("wezly", []) or []
    krawedzie = graf.get("krawedzie", []) or []
    problemy: list[dict] = []

    widziane: dict[str, dict] = {}
    for w in wezly:
        wid = w.get("id")
        if wid in widziane:
            problemy.append({"kod": "GRAF_DUPLIKAT_WEZLA", "waga": WAGA_BLAD,
                             "opis": f"zduplikowany węzeł '{wid}'", "id": wid})
        else:
            widziane[wid] = w
        if w.get("typ") not in TYPY_WEZLOW:
            problemy.append({"kod": "GRAF_ZLY_TYP_WEZLA", "waga": WAGA_BLAD,
                             "opis": f"węzeł '{wid}': typ '{w.get('typ')}' "
                                     f"spoza słownika", "id": wid})
        if not str(w.get("pewnosc", "") or "").strip():
            problemy.append({"kod": "GRAF_WEZEL_BEZ_PEWNOSCI",
                             "waga": WAGA_OSTRZEZENIE,
                             "opis": f"węzeł '{wid}' bez pewności", "id": wid})

    klucze: set[tuple] = set()
    for k in krawedzie:
        klucz = _klucz_krawedzi(k)
        if klucz in klucze:
            problemy.append({"kod": "GRAF_DUPLIKAT_KRAWEDZI", "waga": WAGA_BLAD,
                             "opis": f"zduplikowana krawędź {klucz}",
                             "krawedz": list(klucz)})
        klucze.add(klucz)
        if k.get("relacja") not in RELACJE:
            problemy.append({"kod": "GRAF_ZLA_RELACJA", "waga": WAGA_BLAD,
                             "opis": f"krawędź {klucz}: relacja spoza słownika",
                             "krawedz": list(klucz)})
        sieroty = [x for x in (k.get("od"), k.get("do")) if x not in widziane]
        if sieroty:
            problemy.append({"kod": "GRAF_SIEROCA_KRAWEDZ", "waga": WAGA_BLAD,
                             "opis": f"krawędź {klucz} wskazuje nieistniejące "
                                     f"węzły: {sieroty}",
                             "krawedz": list(klucz), "brak": sieroty})

    for cykl in _cykle_wynika_z(set(widziane), krawedzie):
        problemy.append({"kod": "GRAF_CYKL_WYNIKA_Z", "waga": WAGA_BLAD,
                         "opis": f"cykl w relacjach wynika_z: {' -> '.join(cykl)}",
                         "cykl": cykl})

    return {"ok": not any(p["waga"] == WAGA_BLAD for p in problemy),
            "problemy": problemy,
            "wezly": len(wezly), "krawedzie": len(krawedzie)}


if __name__ == "__main__":
    g = {"wezly": [], "krawedzie": []}
    print(dodaj_wezel(g, "F1", "fakt", pewnosc="wysoka"))
    print(dodaj_wezel(g, "N1", "norma"))
    print(dodaj_krawedz(g, "F1", "N1", "wynika_z"))
    try:
        dodaj_krawedz(g, "F1", "X", "wynika_z")
    except BladGrafu as e:
        print("oczekiwany:", e.kod)
    print(graf_waliduj(g))
