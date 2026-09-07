#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoPetlaWynikow — sprzezenie zwrotne na wynikach (Danaco Core CRS Pro / F4)
=============================================================================

Dzis sprawa konczy sie pismem; brakuje petli zwrotnej. Petla wynikow domyka ten
brak: po zapadnieciu orzeczenia operator odnotowuje ROZSTRZYGNIECIE (uwzglednione/
oddalone/czesciowo, w jakim zakresie) wraz z LINIA ARGUMENTACYJNA, ktora zadecydowala.
Na tak zebranym, zamknietym materiale Prognosta (DanacoStrategia / DanacoPrognoza)
kalibruje ocene szans — system uczy sie na wlasnej historii Danaco, a nie tylko na
heurystyce grafu.

Zgodnie z ARCHITEKTURA_AGENTOWA.md (§7): usluga czyta istniejace `.danaco-index` per
sprawa — bez osobnego modelu danych. Rozstrzygniecie zapisywane jest jako sekcja sprawy,
a korpus kalibracyjny powstaje przez skan portfela (jak magistrala terminow).

Kompetencja agenta Prognosta (DanacoPrognoza). Brak nowej bramki — pomiar historyczny,
nie kontrola jakosci pisma.

API:
    zapisz_rozstrzygniecie(katalog, sygnatura, rozstrzygniecie)  # wpis do .danaco-index
    odczytaj_rozstrzygniecia(katalog, sygnatura)                  # rozstrzygniecia sprawy
    skanuj_rozstrzygniecia(katalog_portfela)                      # korpus zamknietych spraw
    statystyki_wynikow(rozstrzygniecia[, grupuj_wg])              # win-rate wg linii/profilu/rezimu
    kalibracja_prognozy(katalog_portfela[, profil, rezim, linia]) # feed dla Prognosty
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

SEKCJA_ROZSTRZYGNIECIA = "rozstrzygniecia"

# Kanon wynikow rozstrzygniecia. Merytoryczne wchodza do win-rate; proceduralne nie.
WYNIKI_MERYTORYCZNE = ("uwzglednione", "czesciowo", "oddalone")
WYNIKI_PROCEDURALNE = ("umorzone", "odrzucone")
WYNIKI_KANON = WYNIKI_MERYTORYCZNE + WYNIKI_PROCEDURALNE

# Synonimy operatora -> postac kanoniczna (naturalny zapis, polskie znaki/ASCII).
_SYNONIMY = {
    "uwzglednione": "uwzglednione", "uwzględnione": "uwzglednione",
    "wygrane": "uwzglednione", "wygrana": "uwzglednione", "zasadzone": "uwzglednione",
    "czesciowo": "czesciowo", "częściowo": "czesciowo",
    "czesciowo uwzglednione": "czesciowo", "polowicznie": "czesciowo",
    "oddalone": "oddalone", "oddalona": "oddalone", "przegrane": "oddalone",
    "umorzone": "umorzone", "umorzona": "umorzone",
    "odrzucone": "odrzucone", "odrzucona": "odrzucone", "zwrocone": "odrzucone",
}


def normalizuj_wynik(s: Optional[str]) -> Optional[str]:
    """Sprowadza zapis wyniku do postaci kanonicznej; nieznany -> None."""
    if not s:
        return None
    return _SYNONIMY.get(str(s).strip().lower())


def waliduj_rozstrzygniecie(r: dict) -> dict:
    """
    Sprawdza kompletnosc wpisu rozstrzygniecia. Wymagane: rozpoznawalny `wynik` oraz
    `linia_decydujaca` (sedno petli zwrotnej — bez niej nie ma czego kalibrowac).
    Zwraca {ok, braki[], wynik_kanon}.
    """
    braki = []
    wynik = normalizuj_wynik(r.get("wynik"))
    if wynik is None:
        braki.append({"pole": "wynik", "wymagane": f"jeden z {WYNIKI_KANON}",
                      "faktyczne": r.get("wynik")})
    linia = (r.get("linia_decydujaca") or "").strip()
    if not linia:
        braki.append({"pole": "linia_decydujaca",
                      "wymagane": "linia argumentacyjna, ktora zadecydowala", "faktyczne": linia})
    if wynik == "czesciowo":
        zp = r.get("zakres_procent")
        if zp is not None and not (0 <= _num(zp) <= 100):
            braki.append({"pole": "zakres_procent", "wymagane": "0–100", "faktyczne": zp})
    return {"ok": not braki, "braki": braki, "wynik_kanon": wynik}


def _num(x) -> float:
    try:
        return float(x)
    except (TypeError, ValueError):
        return -1.0


def wartosc_wygranej(r: dict) -> Optional[float]:
    """
    Wartosc wygranej w skali 0..1 dla rozstrzygniecia merytorycznego:
      uwzglednione -> 1.0 · oddalone -> 0.0 ·
      czesciowo    -> zakres_procent/100 jesli podany, inaczej 0.5.
    Rozstrzygniecie proceduralne (umorzone/odrzucone) -> None (poza win-rate).
    """
    wynik = normalizuj_wynik(r.get("wynik"))
    if wynik == "uwzglednione":
        return 1.0
    if wynik == "oddalone":
        return 0.0
    if wynik == "czesciowo":
        zp = r.get("zakres_procent")
        if zp is not None and 0 <= _num(zp) <= 100:
            return _num(zp) / 100.0
        return 0.5
    return None


def _wpis_kanoniczny(r: dict) -> dict:
    """Normalizuje wpis rozstrzygniecia do zapisu w rejestrze (z postacia kanoniczna wyniku)."""
    return {
        "wynik": normalizuj_wynik(r.get("wynik")) or r.get("wynik"),
        "zakres_procent": r.get("zakres_procent"),
        "kwota_zasadzona": r.get("kwota_zasadzona"),
        "linia_decydujaca": (r.get("linia_decydujaca") or "").strip(),
        "profil": r.get("profil"),
        "rezim": r.get("rezim"),
        "instancja": r.get("instancja"),
        "sygnatura_orzeczenia": r.get("sygnatura_orzeczenia"),
        "data": r.get("data"),
        "uwagi": r.get("uwagi"),
        "wartosc_wygranej": wartosc_wygranej(r),
    }


def zapisz_rozstrzygniecie(katalog_sprawy: str, sygnatura: str, rozstrzygniecie: dict,
                           *, watek: Optional[str] = None) -> dict:
    """
    Dopisuje rozstrzygniecie do sekcji `rozstrzygniecia` w .danaco-index (lista — sprawa
    moze miec wynik per instancja) i znaczy slad w .danaco-log. Waliduje przed zapisem:
    przy brakach NIE zapisuje i zwraca {zapisano: False, ocena}.
    """
    ocena = waliduj_rozstrzygniecie(rozstrzygniecie)
    if not ocena["ok"]:
        return {"zapisano": False, "ocena": ocena}

    rej = DanacoRejestr(katalog_sprawy, sygnatura, watek=watek)
    if not rej.istnieje():
        rej.init()
    wpis = _wpis_kanoniczny(rozstrzygniecie)
    istniejace = rej.odczytaj_sekcje(SEKCJA_ROZSTRZYGNIECIA) or []
    istniejace.append(wpis)
    rej.zapisz_sekcje(SEKCJA_ROZSTRZYGNIECIA, istniejace, etap="DanacoPrognoza")
    rej.dopisz_log("ROZSTRZYGNIECIE_ZAPISANE", etap="DanacoPrognoza",
                   szczegoly={"wynik": wpis["wynik"], "instancja": wpis["instancja"],
                              "linia_decydujaca": wpis["linia_decydujaca"],
                              "wartosc_wygranej": wpis["wartosc_wygranej"]})
    return {"zapisano": True, "ocena": ocena, "rozstrzygniecie": wpis,
            "liczba_w_sprawie": len(istniejace)}


def odczytaj_rozstrzygniecia(katalog_sprawy: str, sygnatura: str,
                             *, watek: Optional[str] = None) -> list[dict]:
    """Lista rozstrzygniec zapisanych dla sprawy (pusta, gdy brak)."""
    rej = DanacoRejestr(katalog_sprawy, sygnatura, watek=watek)
    if not rej.istnieje():
        return []
    return rej.odczytaj_sekcje(SEKCJA_ROZSTRZYGNIECIA) or []


def _indeksy_portfela(katalog_portfela: str) -> list[Path]:
    """Sciezki .danaco-index glownych rejestrow spraw portfela (bez watkow)."""
    root = Path(katalog_portfela)
    if not root.exists():
        return []
    return sorted(idx for idx in root.rglob(PLIK_INDEX) if idx.parent.name == KAT_REJESTR)


def skanuj_rozstrzygniecia(katalog_portfela: str) -> dict:
    """
    Buduje korpus kalibracyjny: skanuje wszystkie sprawy portfela i zbiera ich
    rozstrzygniecia (sprawy zamkniete). Kazde rozstrzygniecie wzbogacone o sygnature
    i katalog sprawy. To „zamkniete sprawy Danaco", na ktorych uczy sie Prognosta.
    """
    rozstrzygniecia, sprawy = [], 0
    for idx_path in _indeksy_portfela(katalog_portfela):
        try:
            idx = json.loads(idx_path.read_text(encoding="utf-8"))
        except Exception:
            continue
        sygn = idx.get("sygnatura", idx_path.parent.parent.name)
        katalog = str(idx_path.parent.parent)
        # czytamy sekcję wprost z już sparsowanego indeksu (bez ponownego otwierania
        # DanacoRejestr / drugiego odczytu tego samego pliku — 2× I/O na skan portfela)
        sek = (idx.get("sekcje") or {}).get(SEKCJA_ROZSTRZYGNIECIA)
        lista = sek.get("dane") if isinstance(sek, dict) else None
        if not lista:
            continue
        sprawy += 1
        for r in lista:
            rozstrzygniecia.append({**r, "sygnatura": sygn, "katalog": katalog})
    return {"liczba_spraw": sprawy, "liczba_rozstrzygniec": len(rozstrzygniecia),
            "rozstrzygniecia": rozstrzygniecia}


def statystyki_wynikow(rozstrzygniecia: list[dict],
                       grupuj_wg: str = "linia_decydujaca") -> dict:
    """
    Liczy win-rate na liscie rozstrzygniec, globalnie i w grupach wg `grupuj_wg`
    (linia_decydujaca / profil / rezim). Win-rate liczony tylko z rozstrzygniec
    MERYTORYCZNYCH (uwzglednione/czesciowo/oddalone); proceduralne raportowane osobno.
    """
    def pusty() -> dict:
        return {"n": 0, "n_merytoryczne": 0, "n_proceduralne": 0,
                "suma_wartosci": 0.0, "win_rate": None}

    globalne = pusty()
    grupy: dict[str, dict] = {}
    for r in rozstrzygniecia or []:
        w = wartosc_wygranej(r)
        klucz = str(r.get(grupuj_wg) or "—")
        g = grupy.setdefault(klucz, pusty())
        for cel in (globalne, g):
            cel["n"] += 1
            if w is None:
                cel["n_proceduralne"] += 1
            else:
                cel["n_merytoryczne"] += 1
                cel["suma_wartosci"] += w
    for cel in [globalne, *grupy.values()]:
        if cel["n_merytoryczne"]:
            cel["win_rate"] = round(cel["suma_wartosci"] / cel["n_merytoryczne"], 4)
        cel["suma_wartosci"] = round(cel["suma_wartosci"], 4)
    return {"globalne": globalne, "grupuj_wg": grupuj_wg,
            "grupy": dict(sorted(grupy.items(),
                                 key=lambda kv: (kv[1]["win_rate"] is None, -(kv[1]["win_rate"] or 0))))}


def kalibracja_prognozy(katalog_portfela: str, *, profil: Optional[str] = None,
                        rezim: Optional[str] = None, linia: Optional[str] = None) -> dict:
    """
    Feed dla Prognosty: historyczny win-rate z zamknietych spraw Danaco, opcjonalnie
    zawezony do profilu / rezimu / linii argumentacyjnej. Zwraca {n_merytoryczne,
    win_rate, podstawa, filtr}. Gdy brak danych — win_rate None i jawne `podstawa: 0`.
    """
    korpus = skanuj_rozstrzygniecia(katalog_portfela)["rozstrzygniecia"]

    def pasuje(r: dict) -> bool:
        if profil and (r.get("profil") or "").lower() != profil.lower():
            return False
        if rezim and (r.get("rezim") or "").lower() != rezim.lower():
            return False
        if linia and linia.lower() not in (r.get("linia_decydujaca") or "").lower():
            return False
        return True

    wybrane = [r for r in korpus if pasuje(r)]
    st = statystyki_wynikow(wybrane)["globalne"]
    return {"filtr": {"profil": profil, "rezim": rezim, "linia": linia},
            "podstawa": st["n_merytoryczne"], "n_total": st["n"],
            "win_rate": st["win_rate"],
            "komentarz": ("brak danych historycznych dla filtra — prognoza wlacznie z grafu"
                          if st["n_merytoryczne"] == 0 else
                          f"kalibracja na {st['n_merytoryczne']} zamknietych rozstrzygnieciach Danaco")}


if __name__ == "__main__":
    import tempfile
    tmp = tempfile.mkdtemp(prefix="wyniki_")
    kat = str(Path(tmp) / "I_C_1")
    print("zapis:", zapisz_rozstrzygniecie(kat, "I C 1/25",
          {"wynik": "częściowo", "zakres_procent": 70, "linia_decydujaca": "art. 471 KC — nienalezyte wykonanie",
           "profil": "pozew", "rezim": "cywilny", "instancja": "I"})["zapisano"])
    print("walidacja braku linii:", waliduj_rozstrzygniecie({"wynik": "oddalone"})["ok"])
    print("kalibracja:", json.dumps(kalibracja_prognozy(str(Path(tmp)), rezim="cywilny"), ensure_ascii=False))
