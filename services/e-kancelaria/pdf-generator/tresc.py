# -*- coding: utf-8 -*-
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Tekst wyniku engine → bezpieczny HTML: polska typografia, indeksy górne z zapisu LEX,
rozbiór komparycji, petitum i podpisu. Bez zgadywania: brakujące dane zostają w nawiasach kwadratowych."""
import hashlib
import html
import re
from datetime import date, datetime, timezone

NBSP = " "
INDEKS = str.maketrans("0123456789abcdefgh", "⁰¹²³⁴⁵⁶⁷⁸⁹ᵃᵇᶜᵈᵉᶠᵍʰ")
MIESIACE = ("stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia",
            "września", "października", "listopada", "grudnia")
MAX_POLA = 120_000

ENUM = re.compile(r"^\s*((?:\d{1,2}|[a-z])[.)]|[IVXLC]{1,6}\.|[–—•-])\s+(.*)$")
NAGLOWEK_RZYMSKI = re.compile(r"^([IVXLC]{1,6})\.\s+(\S.{0,180})$")
SLAD_TECHNICZNY = re.compile(r"\s*Kontrola wierności cytatu[^.]*?(?:\d,\d+[^.]*?)?\.(?=\s|$)")


def tekst(wartosc):
    """Pole wejściowe jako tekst: tylko str, bez CR, z limitem długości."""
    if not isinstance(wartosc, str):
        return ""
    return wartosc.replace("\r\n", "\n").replace("\r", "\n")[:MAX_POLA].strip()


def bez_sladow(t):
    """Usuwa ślady narzędzi analitycznych (np. wynik kontroli wierności cytatu)."""
    return SLAD_TECHNICZNY.sub("", t).strip()


def typografia(t):
    """Twarde spacje po spójnikach jednoliterowych, w „art. 5”, „§ 2”, „4 800 zł”, „2026 r.”."""
    t = re.sub(r"(?<![\w])([wzioauWZIOAU]) ", r"\1" + NBSP, t)
    t = re.sub(r"(?<!\w)(art\.|ust\.|pkt|nr|sygn\.|zd\.|§) ", r"\1" + NBSP, t)
    t = re.sub(r"(\d) (\d{3})\b", r"\1" + NBSP + r"\2", t)
    t = re.sub(r"([\d\]]) (r\.|zł|KPC|KC|k\.c\.|k\.p\.c\.|§)", r"\1" + NBSP + r"\2", t)
    return re.sub(r" (—|–) ", NBSP + r"\1 ", t)


def indeksy(t):
    """Zapis LEX „505[29a]” → „505²⁹ᵃ” (znaki Unicode, przeszukiwalne w warstwie tekstu PDF)."""
    return re.sub(r"(\d)\[([0-9a-h]{1,4})\]",
                  lambda m: m[1] + '<span class="ind">' + m[2].translate(INDEKS) + "</span>", t)


def T(t):
    """Tekst źródłowy → HTML z typografią i indeksami."""
    return indeksy(typografia(html.escape(t or "", quote=False)))


def numer_sprawy(id_sprawy, chwila=None):
    """EK-RRRR/MM/NNNN: rok i miesiąc z chwili utworzenia wyniku, NNNN stabilnie z identyfikatora."""
    d = data_z(chwila) or date.today()
    nnnn = int(hashlib.sha256(str(id_sprawy).encode()).hexdigest(), 16) % 10000
    return f"EK-{d.year}/{d.month:02d}/{nnnn:04d}"


def data_z(wartosc):
    """ISO 8601 albo znacznik czasu w ms/s → date; None, gdy nie da się odczytać."""
    if wartosc in (None, ""):
        return None
    try:
        if isinstance(wartosc, (int, float)):
            s = wartosc / 1000 if wartosc > 1e11 else wartosc
            return datetime.fromtimestamp(s, tz=timezone.utc).date()
        return datetime.fromisoformat(str(wartosc).replace("Z", "+00:00")).date()
    except (ValueError, OverflowError, OSError):
        return None


def data_slownie(wartosc):
    d = data_z(wartosc)
    return f"{d.day} {MIESIACE[d.month - 1]} {d.year} r." if d else ""


def bloki(t):
    """Tekst → lista bloków: ("p", linie) albo ("li", znacznik, tekst). Pusta linia rozdziela bloki."""
    wynik, akapit = [], []

    def zamknij():
        if akapit:
            wynik.append(("p", list(akapit)))
            akapit.clear()

    for linia in t.split("\n"):
        if not linia.strip():
            zamknij()
            continue
        m = ENUM.match(linia)
        if m and not NAGLOWEK_RZYMSKI.match(linia.strip()):
            zamknij()
            wynik.append(("li", m[1], m[2].strip()))
        elif wynik and wynik[-1][0] == "li" and not akapit and linia.startswith((" ", "\t")):
            znak, tresc = wynik[-1][1], wynik[-1][2]
            wynik[-1] = ("li", znak, tresc + " " + linia.strip())
        else:
            akapit.append(linia.strip())
    zamknij()
    return wynik


def html_blokow(t, klasa_p="", wciecie=False):
    """Bloki jako HTML; kolejne punkty składają się w listę z zachowaniem oryginalnych znaczników."""
    out, lista = [], []

    def zamknij_liste():
        if lista:
            out.append('<ol class="pkt">' + "".join(
                f'<li><span class="zn">{html.escape(z)}</span>{T(x)}</li>' for z, x in lista) + "</ol>")
            lista.clear()

    for b in bloki(t):
        if b[0] == "li":
            lista.append((b[1], b[2]))
            continue
        zamknij_liste()
        k = f' class="{klasa_p}"' if klasa_p else ""
        out.append(f"<p{k}>" + "<br>".join(T(x) for x in b[1]) + "</p>")
    zamknij_liste()
    return "".join(out)


def wersaliki(linia):
    litery = [c for c in linia if c.isalpha()]
    return len(litery) >= 6 and sum(c.isupper() for c in litery) / len(litery) > 0.85
