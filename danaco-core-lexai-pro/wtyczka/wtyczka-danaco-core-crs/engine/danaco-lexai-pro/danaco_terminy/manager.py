#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Danaco Calendar (N2) — manager doręczeń i kaskad terminów
=========================================================

Nadbudowa nad `danaco_terminy.magistrala` (która liczy realnie, art. 165 § 1 KPC
+ dni wolne) i `danaco_audit.terminy` (tabela TERMINY_USTAWOWE). Zamienia plugin
z „liczenia pojedynczego terminu" w „prowadzenie sprawy w czasie": po doręczeniu
pisma jednym wywołaniem rejestruje termin biegnący ORAZ proponuje czynności
następcze (kaskada). Alert kaskady jest NIEBLOKUJĄCY (kontrakt C-2): doręczenie
nie wprowadza sprawy w stan CZEKA_NA_DANE.

API (osadzane jako narzędzia serwera terminy_manager_*):
    rejestruj_doreczenie(katalog, sygnatura, doreczenie) -> {termin_id, data_uplywu, kaskada}
    kaskada(typ_dokumentu, rezim[, data_doreczenia])     -> [{czynnosc, termin_dni, data_uplywu}]
    stagnacja(katalog_portfela[, prog_dni])              -> [sprawy bez biegnącego terminu]
"""
from __future__ import annotations

from typing import Optional, Union

from danaco_terminy import magistrala as M

# Kaskada następczych czynności: (typ doręczonego dokumentu, reżim) → lista czynności.
# Dni liczone realnie przez magistralę (art. 165 § 1 KPC + dni wolne) — tu tylko reguła.
# Podstawy prawne zachowawcze; tabelę można rozszerzać (jak TERMINY_USTAWOWE).
KASKADY = {
    ("pozew", "cywilny"): [
        {"czynnosc": "Odpowiedź na pozew", "termin_dni": 14,
         "podstawa": "art. 205(1) § 1 KPC", "profil": "odpowiedz_na_pozew"}],
    ("nakaz_zaplaty", "cywilny"): [
        {"czynnosc": "Sprzeciw / zarzuty od nakazu zapłaty", "termin_dni": 14,
         "podstawa": "art. 480(2) § 2 / 505(1) KPC", "profil": "sprzeciw"}],
    ("wyrok_z_uzasadnieniem", "cywilny"): [
        {"czynnosc": "Apelacja", "termin_dni": 14, "podstawa": "art. 369 § 1 KPC", "profil": "apelacja"}],
    ("postanowienie", "cywilny"): [
        {"czynnosc": "Zażalenie", "termin_dni": 7, "podstawa": "art. 394 § 2 KPC", "profil": "zazalenie"}],
    ("wyrok_z_uzasadnieniem", "karny"): [
        {"czynnosc": "Apelacja", "termin_dni": 14, "podstawa": "art. 445 § 1 KPK", "profil": "apelacja"}],
    ("postanowienie", "karny"): [
        {"czynnosc": "Zażalenie", "termin_dni": 7, "podstawa": "art. 460 KPK", "profil": "zazalenie"}],
    ("decyzja", "administracyjny"): [
        {"czynnosc": "Odwołanie", "termin_dni": 14, "podstawa": "art. 129 § 2 KPA", "profil": "odwolanie"}],
    ("decyzja_sko", "sadowoadministracyjny"): [
        {"czynnosc": "Skarga do WSA", "termin_dni": 30, "podstawa": "art. 53 § 1 PPSA", "profil": "skarga_wsa"}],
}


def _norm(s) -> str:
    return str(s or "").lower().strip()


def kaskada(typ_dokumentu, rezim, data_doreczenia: Optional[str] = None) -> list:
    """Proponowane czynności następcze po doręczeniu (BEZ zapisu — propozycja).

    Gdy podano `data_doreczenia`, dolicza realną datę upływu każdej czynności przez
    magistralę (art. 165 § 1 KPC + dni wolne). Nieznany typ/reżim → pusta lista.
    """
    proto = KASKADY.get((_norm(typ_dokumentu), _norm(rezim)), [])
    out = []
    for c in proto:
        item = dict(c)
        if data_doreczenia:
            w = M.wezel_czasu({
                "nazwa": c["czynnosc"], "profil": c.get("profil"), "rezim": rezim,
                "podstawa": c["podstawa"], "data_zdarzenia": data_doreczenia,
                "termin_dni": c["termin_dni"]})
            item["data_uplywu"] = w.get("data_uplywu")
            item["dni_pozostalo"] = w.get("dni_pozostalo")
            item["poziom"] = w.get("poziom")
        out.append(item)
    return out


def rejestruj_doreczenie(katalog_sprawy: str, sygnatura: str, doreczenie: dict,
                         *, watek: Optional[str] = None) -> dict:
    """Rejestruje doręczenie jako biegnący termin + proponuje kaskadę czynności.

    doreczenie: {data_doreczenia, typ_dokumentu, rezim, kanal?, termin_dni_bieg?,
                 nazwa?, podstawa?}. Termin liczony realnie (magistrala). Wynik:
    {ok, zarejestrowano, termin_id, data_uplywu, dni_pozostalo, poziom, regula,
     kaskada_zaproponowana[]}. Alert NIEBLOKUJĄCY (C-2)."""
    d = dict(doreczenie or {})
    rezim = d.get("rezim") or ""
    typ = d.get("typ_dokumentu") or d.get("typ") or ""
    data_dor = d.get("data_doreczenia") or d.get("data")
    if not data_dor:
        return {"ok": False, "blad": {"kod": "BRAK_POLA", "pole": "data_doreczenia"}}

    proto = KASKADY.get((_norm(typ), _norm(rezim)), [])
    termin_dni = d.get("termin_dni_bieg") or (proto[0]["termin_dni"] if proto else None)
    podstawa = d.get("podstawa") or (proto[0]["podstawa"] if proto else "art. 165 § 1 KPC")
    nazwa = d.get("nazwa") or (proto[0]["czynnosc"] if proto else f"Termin po doręczeniu ({typ or 'pismo'})")
    profil = proto[0].get("profil") if proto else None

    if not termin_dni:
        # Brak reguły terminu (nieznany typ/reżim) — degradacja, nie błąd: zwracamy
        # propozycję pustą + ostrzeżenie; operator może podać termin_dni_bieg jawnie.
        return {"ok": True, "zarejestrowano": False, "powod": "BRAK_REGULY_TERMINU",
                "ostrzezenia": ["TYP_LUB_REZIM_NIEZNANY — podaj termin_dni_bieg jawnie"],
                "kaskada_zaproponowana": []}

    termin = {
        "nazwa": nazwa, "profil": profil, "rezim": rezim, "podstawa": podstawa,
        "data_zdarzenia": data_dor, "termin_dni": int(termin_dni),
        "opis": f"Bieg od doręczenia: {typ or 'pismo'}"
                + (f" (kanał: {d.get('kanal')})" if d.get("kanal") else ""),
    }
    w = M.zarejestruj_termin(katalog_sprawy, sygnatura, termin, watek=watek)
    return {
        "ok": True, "zarejestrowano": True,
        "termin_id": w.get("nazwa"), "data_uplywu": w.get("data_uplywu"),
        "dni_pozostalo": w.get("dni_pozostalo"), "poziom": w.get("poziom"),
        "regula": f"{podstawa} + dni wolne (art. 165 § 1 KPC)",
        "kaskada_zaproponowana": kaskada(typ, rezim, data_dor),
    }


def stagnacja(katalog_portfela: str, prog_dni: int = 30,
              dzis: Optional[Union[str]] = None) -> dict:
    """Sprawy w stagnacji: bez żadnego wymiernego (biegnącego) terminu — kandydaci do
    czynności (NP-1 Danaco Watch). Pełna wersja (brak czynności > N dni z logu) — M2.

    Zwraca {prog_dni, stagnujace:[{sygnatura, liczba_terminow}], liczba}."""
    portfel = M.skanuj_portfel(katalog_portfela, dzis)
    sprawy = portfel.get("sprawy") or portfel.get("pozycje") or []
    stagn = []
    for s in sprawy:
        najbl = s.get("najblizszy")
        liczba_a = s.get("liczba_alertow", 0)
        if not najbl and not liczba_a:
            stagn.append({"sygnatura": s.get("sygnatura"),
                          "liczba_terminow": s.get("liczba_terminow", 0)})
    return {"prog_dni": prog_dni, "stagnujace": stagn, "liczba": len(stagn)}
