#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoKonflikt — bramka pre-0: konflikt interesów i zgodność przyjęcia (F5)
==========================================================================

Profesjonalny program prawny zaczyna od pytania „czy wolno nam tę sprawę prowadzić",
zanim ją przeanalizuje. Bramka pre-0 (najwcześniejsza kontrola toku, przed bramką 0)
sprawdza dwie rzeczy, kompetencja agenta Recepcja (DanacoIntake / DanacoEntry):

  1. KONFLIKT INTERESÓW — czy strona przeciwna w tej sprawie nie jest naszym klientem
     w innej sprawie portfela (reprezentacja przeciw własnemu klientowi), ani odwrotnie.
     Skan portfela `.danaco-index` — bez osobnego modelu danych.
  2. ZGODNOŚĆ PRZYJĘCIA — identyfikacja klienta oraz podstawa przetwarzania (RODO).
     Kontrola kompletności danych wejściowych, zanim sprawa wejdzie do analizy.

Konwencja danych (metryka sprawy): `klient` (nazwa), opcjonalnie `klient_id`
(PESEL/NIP/KRS), `przeciwnik` lub `przeciwnicy` (lista), `identyfikacja_klienta`
(potwierdzenie tożsamości), `podstawa_rodo` (podstawa przetwarzania danych).

Wynik zapisywany jest do sekcji `konflikt` w `.danaco-index`; bramka pre-0 w DanacoGate
czyta tę sekcję (gdy brak — POMINIĘTA, nigdy fałszywy PASS).

API:
    sprawdz_konflikt(katalog_sprawy, sygnatura, katalog_portfela)
    sprawdz_zgodnosc_przyjecia(metryka)
    ocena_pre0(katalog_sprawy, sygnatura[, katalog_portfela])   # liczy, zapisuje, znaczy log
"""
from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Optional

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU.parent))
sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))

from rejestr import DanacoRejestr, KAT_REJESTR, PLIK_INDEX  # noqa: E402

SEKCJA_KONFLIKT = "konflikt"
# Pola wymagane do zgodności przyjęcia (RODO + identyfikacja klienta).
POLA_ZGODNOSCI = ("klient", "identyfikacja_klienta", "podstawa_rodo")


def _norm(s) -> str:
    return str(s or "").strip().lower()


def _podmiot(x) -> dict:
    """Normalizuje podmiot: string (sama nazwa) albo {nazwa, id/klient_id} → {nazwa, id}."""
    if isinstance(x, dict):
        return {"nazwa": _norm(x.get("nazwa") or x.get("klient")),
                "id": _norm(x.get("id") or x.get("klient_id"))}
    return {"nazwa": _norm(x), "id": ""}


def strony_sprawy(metryka: dict) -> dict:
    """Wyodrębnia z metryki naszego klienta i strony przeciwne (nazwa + ewentualny identyfikator).
    Strona przeciwna może być nazwą lub obiektem {nazwa, id} — identyfikator (PESEL/NIP/KRS)
    pozwala wykryć konflikt mimo odmiennej pisowni nazwy."""
    klient = _norm(metryka.get("klient"))
    klient_id = _norm(metryka.get("klient_id"))
    przeciwnicy = metryka.get("przeciwnicy")
    if not przeciwnicy:
        p = metryka.get("przeciwnik")
        przeciwnicy = [p] if p else []
    return {"klient": klient, "klient_id": klient_id,
            "przeciwnicy": [_podmiot(x) for x in przeciwnicy if x]}


def _zgodne(a: str, a_id: str, b: str, b_id: str) -> bool:
    """Dopasowanie podmiotu: po identyfikatorze (gdy oba znane) albo po nazwie."""
    if a_id and b_id:
        return a_id == b_id
    return bool(a) and a == b


def _indeksy_portfela(katalog_portfela: str, pomin: Optional[Path] = None) -> list[Path]:
    root = Path(katalog_portfela)
    if not root.exists():
        return []
    out = []
    for idx in root.rglob(PLIK_INDEX):
        # porównanie po ścieżkach rozwiązanych — `pomin` jest .resolve(), więc bez
        # .resolve() tutaj własna sprawa nie zostałaby wykluczona ze skanu portfela
        if idx.parent.name == KAT_REJESTR and (pomin is None or idx.resolve() != pomin):
            out.append(idx)
    return sorted(out)


def sprawdz_konflikt(katalog_sprawy: str, sygnatura: str,
                     katalog_portfela: str = "") -> dict:
    """
    Wykrywa konflikt interesów względem portfela: czy strona przeciwna w tej sprawie
    jest naszym klientem w innej (reprezentacja przeciw klientowi), albo nasz klient
    jest stroną przeciwną gdzie indziej. Bez portfela → {sprawdzono: False}.
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    idx = rej._wczytaj_index()
    nasze = strony_sprawy(idx.get("metryka", {}))
    if not katalog_portfela:
        return {"konflikt": False, "kolizje": [], "sprawdzono": False,
                "powod": "brak katalogu portfela — kontrola konfliktu pominięta"}

    kolizje = []
    sciezka_wlasna = rej.sciezka_index.resolve()
    for idx_path in _indeksy_portfela(katalog_portfela, pomin=sciezka_wlasna):
        try:
            obca = json.loads(idx_path.read_text(encoding="utf-8"))
        except Exception:
            continue
        o = strony_sprawy(obca.get("metryka", {}))
        sygn_obca = obca.get("sygnatura", idx_path.parent.parent.name)
        # (a) strona przeciwna u nas == klient w innej sprawie → reprezentacja przeciw klientowi
        for p in nasze["przeciwnicy"]:
            if o["klient"] and _zgodne(p["nazwa"], p["id"], o["klient"], o["klient_id"]):
                kolizje.append({"typ": "przeciw_klientowi", "podmiot": p["nazwa"],
                                "sprawa": sygn_obca,
                                "opis": f"strona przeciwna '{p['nazwa']}' jest naszym klientem w sprawie {sygn_obca}"})
        # (b) nasz klient == strona przeciwna w innej sprawie
        if nasze["klient"]:
            for p in o["przeciwnicy"]:
                if _zgodne(nasze["klient"], nasze["klient_id"], p["nazwa"], p["id"]):
                    kolizje.append({"typ": "klient_jako_przeciwnik", "podmiot": nasze["klient"],
                                    "sprawa": sygn_obca,
                                    "opis": f"nasz klient '{nasze['klient']}' jest stroną przeciwną w sprawie {sygn_obca}"})
    return {"konflikt": bool(kolizje), "kolizje": kolizje, "sprawdzono": True}


def sprawdz_zgodnosc_przyjecia(metryka: dict) -> dict:
    """Kontrola identyfikacji klienta i podstawy RODO — kompletność danych przyjęcia."""
    braki = [pole for pole in POLA_ZGODNOSCI if not _norm(metryka.get(pole))]
    return {"ok": not braki, "braki": braki, "wymagane": list(POLA_ZGODNOSCI)}


def ocena_pre0(katalog_sprawy: str, sygnatura: str, katalog_portfela: str = "") -> dict:
    """
    Pełna ocena pre-0: konflikt interesów + zgodność przyjęcia. Zapisuje sekcję
    `konflikt` i znaczy ślad w logu. Status: PASS (wolno prowadzić) / FAIL (blokada
    krytyczna: konflikt lub brak identyfikacji/RODO).
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    idx = rej._wczytaj_index()
    metryka = idx.get("metryka", {})

    konflikt = sprawdz_konflikt(katalog_sprawy, sygnatura, katalog_portfela)
    zgodnosc = sprawdz_zgodnosc_przyjecia(metryka)

    blokady = []
    if konflikt["konflikt"]:
        blokady.append("KONFLIKT_INTERESOW")
    if not zgodnosc["ok"]:
        blokady.append("BRAK_ZGODNOSCI_PRZYJECIA")
    status = "FAIL" if blokady else "PASS"

    sekcja = {"status": status, "blokady": blokady, "konflikt": konflikt,
              "zgodnosc": zgodnosc}
    rej.zapisz_sekcje(SEKCJA_KONFLIKT, sekcja, etap="DanacoEntry")
    rej.dopisz_log("PRE0_KONFLIKT", etap="DanacoEntry",
                   szczegoly={"status": status, "blokady": blokady,
                              "kolizje": len(konflikt["kolizje"])})
    return sekcja


if __name__ == "__main__":
    import tempfile
    tmp = tempfile.mkdtemp(prefix="konflikt_")
    root = Path(tmp)
    # sprawa A: reprezentujemy "Spółka X" przeciw "Jan Kowalski"
    a = DanacoRejestr(str(root / "A"), "I C 1/25")
    a.init(metryka={"rezim": "cywilny", "klient": "Spółka X", "przeciwnik": "Jan Kowalski",
                    "identyfikacja_klienta": "KRS 123", "podstawa_rodo": "art. 6 ust. 1 lit. b"})
    # sprawa B: reprezentujemy "Jan Kowalski" przeciw "Spółka X" → konflikt
    b = DanacoRejestr(str(root / "B"), "I C 2/25")
    b.init(metryka={"rezim": "cywilny", "klient": "Jan Kowalski", "przeciwnik": "Spółka X"})
    print("pre-0 B:", json.dumps(ocena_pre0(str(root / "B"), "I C 2/25", str(root), ),
                                 ensure_ascii=False))
