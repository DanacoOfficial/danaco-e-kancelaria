# -*- coding: utf-8 -*-
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Rozbiór pola „pismo” z wyniku engine na części układu pisma procesowego (art. 126 KPC).
Engine podaje komparycję w polu „komparycja” albo na początku „petitum”; obie postacie są obsłużone.
Uwagi organizacyjne, pouczenia i „uwaga_o_pelnomocniku” nie trafiają do pisma."""
import re

from tresc import NAGLOWEK_RZYMSKI, tekst, wersaliki

LUKA = "[do uzupełnienia]"
RE_DATA = re.compile(r"^\[?[^\n]{0,40}\]?,\s*(dnia\s+)?\[?[^\n]{0,30}\]?\s*(r\.)?$")
RE_SYGN = re.compile(r"^sygn(?:atura)?\.?\s*(?:akt)?\s*:?\s*(.+)$", re.I)
RE_WPS = re.compile(r"^warto[śs][ćc] przedmiotu sporu\s*:?\s*(.+)$", re.I)
RE_STRONA = re.compile(r"^([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(?:\s[a-ząćęłńóśźż]+){0,2})\s*:\s*(.+)$")
RE_SAD = re.compile(r"^(S[ąa]d|Trybuna[łl]|Naczelny|Wojew[óo]dzki|Prokuratura|Komornik|Urz[ąa]d)\b")
RE_KONIEC_PODPISU = re.compile(r"^(UWAGA|Pouczenie|POUCZENIE|Uwaga)\b")
RE_KRESKI = re.compile(r"^[.\s_…-]{6,}$")
ODREBNE_POLA = re.compile(r",\s*(?=PESEL|KRS|NIP|REGON|adres|zam\.)", re.I)


def _linie(t):
    return [x.rstrip() for x in t.split("\n")]


def _tytul_w(linie):
    """Indeks linii tytułu pisma (wersaliki), pomijając nagłówek „UZASADNIENIE”."""
    for i, l in enumerate(linie):
        s = l.strip()
        if s and wersaliki(s) and not s.upper().startswith("UZASADNIENIE") and len(s) < 140:
            return i
    return None


def podziel_petitum(pismo):
    """(komparycja, petitum). Gdy brak pola „komparycja”, wycina ją z początku petitum aż do tytułu."""
    kompar, petitum = tekst(pismo.get("komparycja")), tekst(pismo.get("petitum"))
    if kompar or not petitum:
        return kompar, petitum
    linie = _linie(petitum)
    i = _tytul_w(linie)
    if i is None or i == 0:
        return "", petitum
    poczatek = "\n".join(linie[:i])
    if not (re.search(r"S[ąa]d|Sygn|Pozwan|Pow[óo]d|Wnioskodawc", poczatek)):
        return "", petitum
    j = i + 1
    while j < len(linie) and linie[j].strip():
        j += 1
    return "\n".join(linie[:j]), "\n".join(linie[j:]).strip()


def komparycja(tekst_k, pismo):
    """Struktura komparycji. Każde pole bez danych zostaje czytelną luką w nawiasach kwadratowych."""
    k = {"miejsce_data": "", "sad": [], "sygnatura": "", "strony": [], "wps": "", "tytul": "", "podtytul": []}
    linie = [l.strip() for l in _linie(tekst_k)]
    i_tyt = _tytul_w(linie) if linie else None
    for n, l in enumerate(linie):
        if not l:
            continue
        if i_tyt is not None and n >= i_tyt:
            if n == i_tyt:
                k["tytul"] = l
            elif not k["podtytul"] or linie[n - 1]:
                k["podtytul"].append(l)
            continue
        if not k["miejsce_data"] and not k["sad"] and RE_DATA.match(l) and ("[" in l or re.search(r"\d{4}", l)):
            k["miejsce_data"] = l
        elif m := RE_SYGN.match(l):
            k["sygnatura"] = m[1].strip()
        elif m := RE_WPS.match(l):
            k["wps"] = m[1].strip()
        elif (m := RE_STRONA.match(l)) and not RE_SAD.match(l):
            k["strony"].append((m[1], ODREBNE_POLA.sub("\n", m[2].strip())))
        elif not k["sygnatura"] and not k["strony"]:
            k["sad"].append(l)
    if not k["sad"]:
        k["sad"] = sad_z_pola(tekst(pismo.get("sad")))
    k["tytul"] = k["tytul"] or tekst(pismo.get("rodzaj")) or "Pismo procesowe"
    k["miejsce_data"] = k["miejsce_data"] or "[miejscowość], dnia [data] r."
    k["sygnatura"] = k["sygnatura"] or "[sygnatura akt]"
    k["sad"] = k["sad"] or ["[oznaczenie sądu]", "[adres sądu]"]
    return k


def sad_z_pola(t):
    """Pole „sad” bywa opisem („…, VI Wydział Cywilny (e-sąd) — sąd, który wydał…”): bierze samo oznaczenie."""
    if not t:
        return []
    t = re.split(r"\s[—–-]\s|\.\s", t, maxsplit=1)[0]
    t = re.sub(r"\s*\([^)]*\)", "", t)
    czesci = [c.strip() for c in t.split(",") if c.strip()]
    if len(czesci) >= 3 and re.match(r"(ul\.|al\.|pl\.)", czesci[2]):
        return [czesci[0], czesci[1], ", ".join(czesci[2:])]
    return czesci[:3]


def uzasadnienie(t):
    """Lista sekcji (nagłówek, numer, treść). Tekst przed pierwszym nagłówkiem ma nagłówek pusty."""
    t = re.sub(r"^\s*UZASADNIENIE\s*\n", "", t, flags=re.I)
    sekcje, biezaca = [], {"nr": "", "naglowek": "", "linie": []}
    for l in _linie(t):
        s = l.strip()
        m = NAGLOWEK_RZYMSKI.match(s)
        if (m and len(s) < 180 and not s.endswith((",", ";"))) or (s and wersaliki(s) and len(s) < 100):
            if biezaca["linie"] or biezaca["naglowek"]:
                sekcje.append(biezaca)
            biezaca = {"nr": m[1] + "." if m else "", "naglowek": m[2] if m else s, "linie": []}
        else:
            biezaca["linie"].append(l)
    if biezaca["linie"] or biezaca["naglowek"]:
        sekcje.append(biezaca)
    return [{"nr": s["nr"], "naglowek": s["naglowek"], "tresc": "\n".join(s["linie"]).strip()} for s in sekcje]


def podpis(t):
    """(formuła, linie pod podpisem, załączniki z podpisu). Uwagi i pouczenia dla składającego pominięte."""
    formula, pod, zal, stan = [], [], [], "formula"
    for l in _linie(t):
        s = l.strip()
        if RE_KONIEC_PODPISU.match(s):
            break
        if re.match(r"^Za[łl][ąa]czniki\s*:?$", s, re.I):
            stan = "zal"
            continue
        if not s:
            if stan == "pod" and pod:
                stan = "po"
            continue
        if RE_KRESKI.match(s):
            stan = "pod"
            continue
        if stan == "formula":
            formula.append(s)
        elif stan == "pod":
            pod.append(s)
        elif stan == "zal":
            zal.append(re.sub(r"^\d+[.)]\s*", "", s))
    return " ".join(formula) or "Z poważaniem", pod or ["[własnoręczny podpis]"], zal


def zalaczniki(t):
    """Lista załączników bez pozycji, które zostają u składającego (np. potwierdzenie nadania)."""
    poz = []
    for l in _linie(t):
        s = l.strip()
        if not s or re.match(r"^Za[łl][ąa]czniki\s*:?$", s, re.I):
            continue
        s = re.sub(r"^\d+[.)]\s*", "", s)
        if "do zachowania" in s.lower():
            continue
        poz.append(s)
    return poz


def wnioski(t):
    """Treść wniosków dowodowych bez powtórzonego nagłówka."""
    t = re.sub(r"^\s*WNIOSKI DOWODOWE\s*\n", "", t, flags=re.I)
    return t
