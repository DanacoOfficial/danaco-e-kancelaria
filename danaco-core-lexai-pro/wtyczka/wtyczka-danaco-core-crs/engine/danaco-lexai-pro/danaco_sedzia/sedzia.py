#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoSedzia — próbny sąd wiodącej linii (Danaco Core CRS Pro)
=============================================================

Po wyborze wiodącej linii (armaty głównej przez DanacoTrigger) niezależny agent
dostaje JEDNO zadanie: **obalić ją** najlepszym kontrargumentem i orzecznictwem
obalającym. Wynik to NIE liczba ani objętość — to **werdykt**:

    BRONI_SIE      — linia przetrwała najmocniejszy cios,
    UPADA          — cios przewrócił tezę,
    DO_PRZEBUDOWY  — linia trzyma się częściowo, wymaga przebudowy ogniwa.

Różnica wobec DanacoContra (czerwony zespół): Contra buduje MACIERZ ≥ 6
kontrargumentów we wszystkich wymiarach (pełne pokrycie ryzyk). DanacoSedzia robi
coś przeciwnego — szuka JEDNEGO ciosu, który przewraca wybraną oś. Tego nie da
się „zaliczyć" objętością: albo cios przewraca tezę, albo nie. Dlatego kontrakt
DanacoSedzia NIE ma progu ilościowego — bramką jest celność ciosu, nie liczba.

Wymuszenia (jakość pojedynczego ciosu, nie wolumen):
- werdykt musi być jednym z trzech dopuszczonych,
- cios mierzony w punkt nośny linii (ognisko — węzeł/ogniwo grafu),
- podstawa obalenia z prowenancją (norma/orzeczenie z bazy, nie z pamięci),
- uzasadnienie werdyktu o realnej treści (nie hasło).

API:
    from danaco_sedzia.sedzia import szkielet_proby, uruchom_sedzia
"""
from __future__ import annotations

import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

_TU = Path(__file__).resolve().parent
sys.path.insert(0, str(_TU.parent))
sys.path.insert(0, str(_TU.parent / "danaco_rejestr"))

from danaco_graf import graf as G          # noqa: E402
from rejestr import DanacoRejestr          # noqa: E402

# Werdykty (klucze kanoniczne) + etykiety wyświetlane (zgodne z kontraktem)
WERDYKTY = ("BRONI_SIE", "UPADA", "DO_PRZEBUDOWY")
ETYKIETY = {"BRONI_SIE": "BRONI SIĘ", "UPADA": "UPADA", "DO_PRZEBUDOWY": "DO PRZEBUDOWY"}

# Progi JAKOŚCI pojedynczego ciosu (nie progi objętości — liczby ciosów nie ma)
MIN_DLUGOSC_KONTRTEZY = 50
MIN_DLUGOSC_UZASADNIENIA = 80


class SedziaError(RuntimeError):
    """Błąd wymuszenia DanacoSedzia (werdykt/cios niespełniający kontraktu)."""


def _teraz() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def normalizuj_werdykt(w: object) -> Optional[str]:
    """Sprowadza etykietę werdyktu do klucza kanonicznego; None gdy nieznany.

    Akceptuje 'UPADA', 'upada', 'DO PRZEBUDOWY', 'do_przebudowy', 'BRONI SIĘ' itd.
    """
    if not isinstance(w, str) or not w.strip():
        return None
    klucz = w.strip().upper().replace(" ", "_").replace("Ę", "E").replace("Ł", "L")
    # BRONI_SIE / BRONI_SIĘ
    if klucz in ("BRONI_SIE", "BRONISIE"):
        return "BRONI_SIE"
    if klucz == "UPADA":
        return "UPADA"
    if klucz in ("DO_PRZEBUDOWY", "PRZEBUDOWA", "DO_PRZEBUDOWA"):
        return "DO_PRZEBUDOWY"
    return klucz if klucz in WERDYKTY else None


def szkielet_proby(katalog_sprawy: str, sygnatura: str) -> dict:
    """Materiał do JEDNEGO ciosu w wiodącą linię — nie macierz, lecz punkt nośny.

    Surowiec próbnego sądu: wybrana wiodąca linia (z sekcji `armata`), jej
    najsłabsze ogniwo (naturalny punkt nacisku) oraz oręż przeciwnika przecinający
    linię (normy/orzeczenia z relacją podważa/wyklucza). Agent celuje w ten punkt
    JEDNYM rozstrzygającym ciosem, zamiast budować listę zagrożeń.

    Zwraca {wiodaca_linia, najslabsze_ogniwo, przeciecia_przeciwnika, podpowiedz}.
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    idx = rej._wczytaj_index()
    graf = idx.get("graf", {})
    armata = rej.odczytaj_sekcje("armata") or {}
    wiodaca = armata.get("armata_glowna") if isinstance(armata, dict) else None
    if not wiodaca:
        return {"_brak_wiodacej_linii": True,
                "powod": "brak wybranej wiodacej linii — najpierw DanacoTrigger (selekcja armaty)"}
    najslabsze = G.najslabsze_ogniwo(graf)
    przeciecia = G.przeciecia_przeciwnika(graf)
    return {
        "wiodaca_linia": wiodaca,
        "najslabsze_ogniwo": najslabsze,
        "przeciecia_przeciwnika": przeciecia[:5],
        "podpowiedz": ("Wymierz JEDEN cios w punkt nośny linii (najsłabsze ogniwo "
                       "lub oręż przeciwnika z przecięć). Obal go normą/orzeczeniem "
                       "z prowenancją. Wydaj werdykt: BRONI SIĘ / UPADA / DO PRZEBUDOWY. "
                       "Nie buduj macierzy — to robi DanacoContra."),
    }


def waliduj_cios(cios: object) -> list[str]:
    """Problemy pojedynczego ciosu (pusta lista = OK). Jakość, nie liczba.

    cios = {
      kontrteza: str,                 # czym obalamy linię (treść ciosu)
      ognisko: str,                   # punkt nośny linii pod ostrzałem (id węzła/ogniwa)
      podstawa: {rodzaj: 'norma'|'orzeczenie', oznaczenie: str, prowenancja: str},
      skutek_dla_linii: str,          # co dzieje się z linią, jeśli cios trafia
    }
    """
    problemy: list[str] = []
    if not isinstance(cios, dict):
        return ["cios: wymagany obiekt {kontrteza, ognisko, podstawa, skutek_dla_linii}"]

    kontrteza = (cios.get("kontrteza") or "").strip()
    if len(kontrteza) < MIN_DLUGOSC_KONTRTEZY:
        problemy.append(f"cios.kontrteza za krótka ({len(kontrteza)} zn., wymagane "
                        f"≥ {MIN_DLUGOSC_KONTRTEZY}) — cios ma przewracać tezę, nie ją zaznaczać.")

    if not (cios.get("ognisko") or "").strip():
        problemy.append("cios.ognisko: wskaż punkt nośny linii pod ostrzałem "
                        "(id węzła/ogniwa) — cios generyczny nie obala osi.")

    podstawa = cios.get("podstawa")
    if not isinstance(podstawa, dict):
        problemy.append("cios.podstawa: wymagana {rodzaj, oznaczenie, prowenancja} "
                        "— obalenie bez normy/orzeczenia z bazy jest cytatem z pamięci.")
    else:
        if (podstawa.get("rodzaj") or "").strip().lower() not in ("norma", "orzeczenie"):
            problemy.append("cios.podstawa.rodzaj: 'norma' albo 'orzeczenie'.")
        if not (podstawa.get("oznaczenie") or "").strip():
            problemy.append("cios.podstawa.oznaczenie: wskaż przepis/sygnaturę.")
        if not (podstawa.get("prowenancja") or "").strip():
            problemy.append("cios.podstawa.prowenancja: brak śladu bazy (ścieżka/hash) "
                            "— bez prowenancji obalenie jest niedopuszczalne.")

    if not (cios.get("skutek_dla_linii") or "").strip():
        problemy.append("cios.skutek_dla_linii: opisz, co dzieje się z linią, gdy cios trafia.")
    return problemy


def uruchom_sedzia(katalog_sprawy: str, sygnatura: str,
                   werdykt: Optional[str] = None,
                   cios: Optional[dict] = None,
                   uzasadnienie: Optional[str] = None,
                   force: bool = False) -> dict:
    """Rejestruje werdykt próbnego sądu nad wiodącą linią.

    Bez progu ilościowego — wymuszana jest JAKOŚĆ jednego ciosu i poprawność
    werdyktu, nie liczba kontrargumentów. Wynik zapisywany do sekcji
    `werdykt_sedziego` i znaczony w dzienniku. Werdykt jest twardym checkpointem:
    zwracane pole `wymaga_reakcji_operatora=True` (maszyna staje i czeka).

    Args:
        werdykt: BRONI SIĘ / UPADA / DO PRZEBUDOWY (etykieta lub klucz).
        cios: pojedynczy rozstrzygający cios (patrz `waliduj_cios`).
        uzasadnienie: dlaczego cios przewraca / nie przewraca linii.
        force: zapisz mimo problemów (zapis z listą problemów; bez wyjątku).
    """
    rej = DanacoRejestr(katalog_sprawy, sygnatura)
    armata = rej.odczytaj_sekcje("armata") or {}
    wiodaca = armata.get("armata_glowna") if isinstance(armata, dict) else None
    if not wiodaca:
        raise SedziaError("DanacoSedzia: brak wybranej wiodącej linii. "
                          "Najpierw DanacoTrigger (selekcja armaty).")

    w_kanon = normalizuj_werdykt(werdykt)
    problemy: list[str] = []
    if w_kanon is None:
        problemy.append("werdykt: wymagany jeden z {BRONI SIĘ, UPADA, DO PRZEBUDOWY}.")
    problemy.extend(waliduj_cios(cios))
    uzas = (uzasadnienie or "").strip()
    if len(uzas) < MIN_DLUGOSC_UZASADNIENIA:
        problemy.append(f"uzasadnienie za krótkie ({len(uzas)} zn., wymagane "
                        f"≥ {MIN_DLUGOSC_UZASADNIENIA}) — werdykt bez uzasadnienia to nie osąd.")

    if problemy and not force:
        raise SedziaError("DanacoSedzia: werdykt niedopuszczony:\n  - " + "\n  - ".join(problemy))

    sekcja = {
        "werdykt": w_kanon,
        "etykieta": ETYKIETY.get(w_kanon, werdykt),
        "cel": {  # atakowana wiodąca linia (z selekcji armaty)
            "sciezka": wiodaca.get("sciezka"),
            "sila": wiodaca.get("sila"),
            "min_ogniwa": wiodaca.get("min_ogniwa"),
            "pulap": wiodaca.get("pulap"),
        },
        "cios": cios,
        "uzasadnienie": uzas,
        "problemy": problemy if force else [],
        "wymaga_reakcji_operatora": True,
        "checkpoint": "WERDYKT_SEDZIEGO",
        "data_werdyktu": _teraz(),
    }
    rej.zapisz_sekcje("werdykt_sedziego", sekcja, etap="DanacoSedzia")
    rej.dopisz_log("SEDZIA_WERDYKT", etap="DanacoSedzia",
                   szczegoly={"werdykt": w_kanon,
                              "ognisko": (cios or {}).get("ognisko") if isinstance(cios, dict) else None,
                              "force": force})
    return {
        "ok": True,
        "sygnatura": sygnatura,
        "werdykt": w_kanon,
        "etykieta": ETYKIETY.get(w_kanon, werdykt),
        "wymaga_reakcji_operatora": True,
        "komunikat": (f"DanacoSedzia — werdykt {ETYKIETY.get(w_kanon, werdykt)}. "
                      "CHECKPOINT- maszyna czeka na reakcję prowadzącego "
                      "(przyjmij / przebuduj linię / świadome dalej)."),
        "problemy": problemy if force else [],
    }


def cli():
    import argparse
    import json
    ap = argparse.ArgumentParser(description="DanacoSedzia — próbny sąd wiodącej linii")
    ap.add_argument("--root", required=True)
    ap.add_argument("--sygnatura", required=True)
    ap.add_argument("--werdykt")
    ap.add_argument("--cios-json", help="Pojedynczy cios w JSON")
    ap.add_argument("--uzasadnienie")
    ap.add_argument("--szkielet", action="store_true", help="Pokaż materiał do ciosu i wyjdź")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    if args.szkielet:
        print(json.dumps(szkielet_proby(args.root, args.sygnatura), ensure_ascii=False, indent=2))
        return
    cios = json.loads(Path(args.cios_json).read_text(encoding="utf-8")) if args.cios_json else None
    try:
        wynik = uruchom_sedzia(args.root, args.sygnatura, werdykt=args.werdykt,
                               cios=cios, uzasadnienie=args.uzasadnienie, force=args.force)
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
    except SedziaError as e:
        print(f"BŁĄD: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    cli()
