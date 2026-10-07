#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoDoreczenia — interfejs doręczeń i e-składania (Danaco Core CRS Pro / F6)
=============================================================================

Warstwa wyjściowa do świata: przygotowanie pisma do złożenia w kanale elektronicznym
(e-Doręczenia / Portal Informacyjny / EPU) oraz rejestr doręczeń wiązany z magistralą
terminów — data doręczenia uruchamia bieg terminu. Kompetencja agenta Doręczyciel
(klaster DanacoEgzekucja).

Granica nienaruszalna: system **przygotowuje i porządkuje** — podpis i złożenie pozostają
czynnością człowieka. Moduł nie wysyła niczego; produkuje pakiet i checklistę gotowości.

API:
    przygotuj_pakiet(profil_pisma, kanal, adresat[, zalaczniki])     # checklist gotowości
    zarejestruj_doreczenie(katalog, sygnatura, doreczenie[, termin]) # rejestr + link do terminów
"""
from __future__ import annotations

import sys
from pathlib import Path
from typing import Optional

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU.parent))
sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))

from rejestr import DanacoRejestr  # noqa: E402

SEKCJA_DORECZENIA = "doreczenia"

# Kanały elektroniczne i ich wymagania (checklista gotowości do złożenia).
KANALY = {
    "e-doreczenia": [
        "Adres do Doręczeń Elektronicznych (ADE) adresata lub doręczenie publiczne",
        "Kwalifikowany podpis elektroniczny / pieczęć pełnomocnika",
        "Pismo w formacie PDF (z warstwą tekstową)",
        "Załączniki opisane i ponumerowane",
    ],
    "portal_informacyjny": [
        "Aktywne konto w Portalu Informacyjnym właściwego sądu apelacyjnego",
        "Sygnatura sprawy zgodna z metryką",
        "Pełnomocnictwo procesowe w aktach sprawy",
        "Pismo w formacie akceptowanym przez PI (PDF)",
    ],
    "epu": [
        "Konto w e-Sądzie (EPU) — Sąd Rejonowy Lublin-Zachód",
        "Tryb właściwy dla EPU (elektroniczne postępowanie upominawcze)",
        "Opłata sądowa uiszczona elektronicznie",
        "Podpis elektroniczny powoda/pełnomocnika",
    ],
}
KIERUNKI = ("wychodzace", "przychodzace")


def przygotuj_pakiet(profil_pisma: str, kanal: str, adresat: str,
                     zalaczniki: Optional[list] = None) -> dict:
    """
    Buduje pakiet doręczeniowy i checklistę gotowości dla wskazanego kanału. Nieznany
    kanał → {_brak} z listą dostępnych. Nie składa pisma — podpis i wysyłka to czynność
    człowieka (jawnie odnotowane).
    """
    k = (kanal or "").strip().lower()
    if k not in KANALY:
        return {"_brak": True, "powod": f"nieznany kanał: {kanal}",
                "dostepne": sorted(KANALY)}
    checklista = [{"wymog": w, "spelnione": None} for w in KANALY[k]]
    return {
        "kanal": k,
        "profil_pisma": profil_pisma,
        "adresat": adresat,
        "zalaczniki": list(zalaczniki or []),
        "checklista": checklista,
        "gotowe_do_zlozenia": False,   # potwierdza prowadzący po weryfikacji checklisty
        "uwaga": ("Pakiet przygotowawczy. System NIE składa ani nie podpisuje pisma — "
                  "podpis kwalifikowany i złożenie w kanale pozostają czynnością człowieka. "
                  "Po złożeniu odnotuj doręczenie (zarejestruj_doreczenie), aby powiązać je "
                  "z magistralą terminów."),
    }


def zarejestruj_doreczenie(katalog_sprawy: str, sygnatura: str, doreczenie: dict,
                           termin: Optional[dict] = None, *,
                           watek: Optional[str] = None) -> dict:
    """
    Dopisuje doręczenie do sekcji `doreczenia` (.danaco-index) i znaczy ślad w logu.
    doreczenie: {pismo, kanal, kierunek (wychodzace/przychodzace), adresat, data_doreczenia}.

    Gdy `termin` podany (np. doręczenie wyroku → bieg terminu apelacji), rejestruje także
    węzeł czasu w magistrali terminów z datą zdarzenia = data doręczenia. termin:
    {nazwa, profil, rezim, termin_dni, podstawa}. Zwraca {doreczenie, termin: wezel|None}.
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura, watek=watek)
    if not rej.istnieje():
        rej.init()

    wpis = {
        "pismo": doreczenie.get("pismo"),
        "kanal": (doreczenie.get("kanal") or "").lower() or None,
        "kierunek": (doreczenie.get("kierunek") or "wychodzace").lower(),
        "adresat": doreczenie.get("adresat"),
        "data_doreczenia": doreczenie.get("data_doreczenia"),
        "uwagi": doreczenie.get("uwagi"),
    }
    istniejace = rej.odczytaj_sekcje(SEKCJA_DORECZENIA) or []
    istniejace.append(wpis)
    rej.zapisz_sekcje(SEKCJA_DORECZENIA, istniejace, etap="DanacoDoreczenia")

    wezel = None
    if termin and wpis["data_doreczenia"]:
        from danaco_terminy import magistrala as M
        t = {
            "nazwa": termin.get("nazwa") or termin.get("profil") or "termin z doręczenia",
            "profil": termin.get("profil"),
            "rezim": termin.get("rezim"),
            "data_zdarzenia": wpis["data_doreczenia"],   # bieg terminu od doręczenia
            "termin_dni": termin.get("termin_dni"),
            "miesiace": termin.get("miesiace"),          # termin miesięczny (ETPCz/wznowienie/skarga konst.)
            "podstawa": termin.get("podstawa"),
            "opis": f"termin biegnący od doręczenia pisma „{wpis.get('pismo') or '?'}\"",
        }
        wezel = M.zarejestruj_termin(katalog_sprawy, sygnatura, t, watek=watek)

    rej.dopisz_log("DORECZENIE_ZAREJESTROWANE", etap="DanacoDoreczenia",
                   szczegoly={"pismo": wpis["pismo"], "kanal": wpis["kanal"],
                              "kierunek": wpis["kierunek"],
                              "data_doreczenia": wpis["data_doreczenia"],
                              "termin": bool(wezel)})
    return {"doreczenie": wpis, "termin": wezel, "liczba_w_sprawie": len(istniejace)}


if __name__ == "__main__":
    import json, tempfile
    print("pakiet:", json.dumps(przygotuj_pakiet("apelacja", "portal_informacyjny", "SO Warszawa"),
                                ensure_ascii=False)[:200])
    tmp = tempfile.mkdtemp(prefix="dorecz_")
    out = zarejestruj_doreczenie(str(Path(tmp) / "S"), "I C 1/25",
        {"pismo": "wyrok z uzasadnieniem", "kanal": "portal_informacyjny",
         "kierunek": "przychodzace", "adresat": "pełnomocnik", "data_doreczenia": "2026-06-01"},
        termin={"nazwa": "apelacja", "profil": "apelacja", "rezim": "cywilny",
                "termin_dni": 14, "podstawa": "art. 369 KPC"})
    print("termin z doreczenia, dni:", out["termin"]["dni_pozostalo"] if out["termin"] else None)
