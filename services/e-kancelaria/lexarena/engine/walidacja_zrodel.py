# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Walidacja sygnatur orzeczeń w odpowiedziach LexAreny: sygnatura może paść tylko ze źródeł sesji.

Dozwolone są sygnatury z sekcji ŹRÓDŁA Z LEX (zrodla.orzeczenia[].sygnatura) oraz sygnatury, które padły w opisie
sprawy albo w wypowiedziach uczestnika (jego własna sprawa; model może je powtórzyć). Każda inna sygnatura w odpowiedzi
jest naruszeniem: serwer powtarza bieg raz, a gdy naruszenie zostaje, wycina sygnaturę z odpowiedzi.

Moduł nie wykonuje wejścia/wyjścia i nie loguje treści.
"""

import json
import re

_LITERA = r"[A-ZĄĆĘŁŃÓŚŹŻ]"
_MALE = r"[A-Za-ząćęłńóśźż]"
_NUMER_ROK = r"\d{1,6}\s?/\s?\d{2,4}"
# Sygnatura: [rzymski numer wydziału] [oznaczenie repertorium] numer/rok, np. „I ACa 123/20”, „III CZP 25/19”,
# „II FSK 1234/2020”, oraz samodzielne repertoria bez wydziału („SK 5/14”, „K 12/18”, „KIO 1234/22”) i sprawy TSUE („C-123/20”).
# Numery faktur i pism („FV 12/2020”, „Nr 5/2020”) nie pasują: wymagamy wydziału albo znanego repertorium.
_SYGNATURA = (
    r"(?:[IVXL]{1,6}\s+" + _LITERA + _MALE + r"{0,5}\s+" + _NUMER_ROK + r"|"
    r"(?:SKP|SK|KIO|SNO|BSA|Kpt|Kp|KP|Ts|Tw|Pp|K|P|U)\s+" + _NUMER_ROK + r"|"
    r"C[-‐‑–]\d{1,4}/\d{2})"
)
# Wprowadzenie sygnatury („sygn. akt”, „sygnatura”, „sygn.:”) wycinamy razem z nią.
_WSTEP = r"(?:sygn(?:\.|atur[a-zęąó]*)?\s*(?:akt\.?)?\s*:?\s*)?"
WZORZEC = re.compile(r"(?<![\w/-])(?P<wstep>" + _WSTEP + r")(?P<sygnatura>" + _SYGNATURA + r")(?![\w/])")
_PUSTE_NAWIASY = re.compile(r"\(\s*\)|\[\s*\]")
_SPACJE = re.compile(r"[ \t ]+")


def normalizuj(sygnatura: str) -> str:
    """Postać porównawcza: bez białych znaków, małe litery, jeden rodzaj myślnika."""
    tekst = re.sub(r"\s+", "", str(sygnatura or "")).casefold()
    return re.sub(r"[‐‑–—]", "-", tekst)


def znajdz(tekst: str) -> list[str]:
    """Sygnatury występujące w tekście (jak zapisane, w kolejności)."""
    return [m.group("sygnatura") for m in WZORZEC.finditer(str(tekst or ""))]


def dozwolone(orzeczenia, *teksty) -> set:
    """Zbiór znormalizowanych sygnatur: ze źródeł (lista słowników z polem `sygnatura`) i z podanych tekstów
    (opis sprawy, wypowiedzi uczestnika)."""
    zbior = set()
    for pozycja in orzeczenia if isinstance(orzeczenia, list) else []:
        wartosc = str(pozycja.get("sygnatura") or "") if isinstance(pozycja, dict) else ""
        if not wartosc.strip():
            continue
        zbior.add(normalizuj(wartosc))
        zbior.update(normalizuj(s) for s in znajdz(wartosc))
    for tekst in teksty:
        zbior.update(normalizuj(s) for s in znajdz(tekst))
    return zbior


def _wytnij_z_tekstu(tekst: str, dozwolone_: set, naruszenia: list) -> str:
    wynik = []
    poczatek = 0
    przed = len(naruszenia)
    for m in WZORZEC.finditer(tekst):
        if normalizuj(m.group("sygnatura")) in dozwolone_:
            continue
        naruszenia.append(m.group("sygnatura"))
        wynik.append(tekst[poczatek:m.start()])
        poczatek = m.end()
    if len(naruszenia) == przed:
        return tekst
    wynik.append(tekst[poczatek:])
    return _porzadki("".join(wynik))


def _porzadki(tekst: str) -> str:
    """Po wycięciu: puste nawiasy, spacje przed interpunkcją i podwójne spacje (linie zostają)."""
    tekst = _PUSTE_NAWIASY.sub("", tekst)
    tekst = re.sub(r"([(\[])\s*[,;:]\s*", r"\1", tekst)
    tekst = _SPACJE.sub(" ", tekst)
    tekst = re.sub(r" +([,.;:!?)])", r"\1", tekst)
    tekst = re.sub(r"([,;:])\s*(?=[,;:.])", "", tekst)
    return "\n".join(w.strip(" ") for w in tekst.split("\n")).strip()


def _pole_sygnatura(wartosc: str, dozwolone_: set, naruszenia: list) -> str:
    """Pole `sygnatura` (kierunki orzecznicze): pusty tekst albo sygnatura ze źródeł; inna wartość jest wycinana."""
    if not wartosc.strip():
        return wartosc
    znalezione = znajdz(wartosc)
    if normalizuj(wartosc) in dozwolone_ or (znalezione and all(normalizuj(s) in dozwolone_ for s in znalezione)):
        return wartosc
    naruszenia.append(znalezione[0] if znalezione else wartosc.strip()[:40])
    return ""


def _przejdz(obiekt, dozwolone_: set, naruszenia: list, klucz: str = ""):
    if isinstance(obiekt, str):
        if klucz == "sygnatura":
            return _pole_sygnatura(obiekt, dozwolone_, naruszenia)
        return _wytnij_z_tekstu(obiekt, dozwolone_, naruszenia)
    if isinstance(obiekt, list):
        return [_przejdz(e, dozwolone_, naruszenia, klucz) for e in obiekt]
    if isinstance(obiekt, dict):
        return {k: _przejdz(v, dozwolone_, naruszenia, k if isinstance(k, str) else "") for k, v in obiekt.items()}
    return obiekt


def _jako_json(odpowiedz: str):
    try:
        wartosc = json.loads(odpowiedz)
    except (ValueError, TypeError):
        return None
    return wartosc if isinstance(wartosc, (dict, list)) else None


def przetworz(odpowiedz: str, dozwolone_: set) -> tuple[str, list]:
    """(odpowiedź po wycięciu sygnatur spoza zbioru, lista wyciętych sygnatur). Odpowiedź JSON (ocena, skrypt) jest
    przetwarzana po wartościach tekstowych i zapisywana ponownie tylko wtedy, gdy coś wycięto."""
    naruszenia: list = []
    struktura = _jako_json(odpowiedz)
    if struktura is not None:
        nowa = _przejdz(struktura, dozwolone_, naruszenia)
        return (json.dumps(nowa, ensure_ascii=False) if naruszenia else odpowiedz), naruszenia
    nowy = _wytnij_z_tekstu(str(odpowiedz or ""), dozwolone_, naruszenia)
    return nowy, naruszenia


def naruszenia(odpowiedz: str, dozwolone_: set) -> list:
    """Sygnatury w odpowiedzi spoza zbioru dozwolonych (bez zmiany odpowiedzi)."""
    return przetworz(odpowiedz, dozwolone_)[1]
