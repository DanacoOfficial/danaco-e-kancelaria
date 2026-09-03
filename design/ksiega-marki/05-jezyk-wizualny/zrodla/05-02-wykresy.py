# -*- coding: utf-8 -*-
"""Rysunki informacyjne — generowane z danych, nie rysowane ręcznie.
Każdy rysunek ma tekst zastępczy i tę samą skalę dla znaczników, podziałki i podpisów."""
import html

e = html.escape
MONO = 'font-family="JetBrains Mono, monospace"'
UI = 'font-family="Plus Jakarta Sans, system-ui, sans-serif"'


def os_terminu(t, szer=560, wys=132):
    """Oś terminu: doręczenie — dziś — upływ. Zawsze z datą, nigdy z samą liczbą dni."""
    m = 34
    y = 62
    w = szer - 2 * m
    uplynelo = (t["dni"] - t["pozostalo"]) / t["dni"]
    x_dzis = m + w * uplynelo
    pilne = t["pozostalo"] <= 3
    barwa = "#C4392A" if pilne else "#2D6B48"
    alt = (f'Oś terminu: {t["dni"]} dni od doręczenia {t["doreczenie"]} '
           f'do upływu {t["uplyw"]}. Dziś {t["dzis"]}, pozostały {t["pozostalo"]} dni.')
    return f"""<svg viewBox="0 0 {szer} {wys}" class="rys" role="img"
  aria-label="{e(alt)}">
  <line x1="{m}" y1="{y}" x2="{szer - m}" y2="{y}" stroke="#D9D6CC" stroke-width="8"
    stroke-linecap="round"/>
  <line x1="{m}" y1="{y}" x2="{x_dzis:.1f}" y2="{y}" stroke="{barwa}" stroke-width="8"
    stroke-linecap="round"/>
  <line x1="{m}" y1="{y - 13}" x2="{m}" y2="{y + 13}" stroke="#5F7168" stroke-width="1.5"/>
  <line x1="{szer - m}" y1="{y - 13}" x2="{szer - m}" y2="{y + 13}" stroke="{barwa}"
    stroke-width="2.5"/>
  <circle cx="{x_dzis:.1f}" cy="{y}" r="7" fill="#fff" stroke="{barwa}" stroke-width="3"/>
  <text x="{m}" y="{y - 24}" {MONO} font-size="10.5" fill="#5F7168">DORĘCZENIE</text>
  <text x="{m}" y="{y + 30}" {UI} font-size="13" fill="#0C1F14">{t["doreczenie"]}</text>
  <text x="{szer - m}" y="{y - 24}" {MONO} font-size="10.5" fill="{barwa}"
    text-anchor="end">UPŁYW TERMINU</text>
  <text x="{szer - m}" y="{y + 30}" {UI} font-size="13" font-weight="600" fill="{barwa}"
    text-anchor="end">{t["uplyw"]}</text>
  <text x="{x_dzis:.1f}" y="{y + 46}" {MONO} font-size="10" fill="#5F7168"
    text-anchor="middle">DZIŚ {t["dzis"]}</text>
  <text x="{szer / 2:.0f}" y="20" {UI} font-size="13" font-weight="600" fill="#0C1F14"
    text-anchor="middle">{e(t["tytul"])} · {t["dni"]} dni · {e(t["podstawa"])}</text>
  <text x="{szer / 2:.0f}" y="{wys - 6}" {UI} font-size="12.5" fill="{barwa}"
    text-anchor="middle">Pozostały {t["pozostalo"]} dni</text>
</svg>"""


SZER_ZNAKU = 0.60          # szerokość znaku pisma jednoelementowego w stosunku do stopnia


def _pasy(punkty, poz, m, szer, stopien=9.5):
    """Rozdziela podpisy na pasy tak, żeby się nie nachodziły.
    Pasy: 0 — nad osią blisko, 1 — pod osią blisko, 2 — nad daleko, 3 — pod daleko."""
    zajete = {0: [], 1: [], 2: [], 3: []}
    wynik = []
    for i, k in enumerate(punkty):
        tekst = k["etykieta"].upper()
        w = len(tekst) * stopien * SZER_ZNAKU
        kotwica = "start" if i == 0 else ("end" if i == len(punkty) - 1 else "middle")
        x = m if i == 0 else (szer - m if i == len(punkty) - 1 else poz(k["rok"]))
        lewy = x if kotwica == "start" else (x - w if kotwica == "end" else x - w / 2)
        prawy = lewy + w
        for pas in (0, 1, 2, 3):
            if all(prawy + 6 < a or lewy - 6 > b for a, b in zajete[pas]):
                zajete[pas].append((lewy, prawy))
                wynik.append((pas, kotwica, x))
                break
        else:
            zajete[3].append((lewy, prawy))
            wynik.append((3, kotwica, x))
    return wynik


def bieg_przedawnienia(p, szer=560, wys=196):
    m = 40
    y = 96
    w = szer - 2 * m
    rok0 = p["punkty"][0]["rok"]
    rokN = p["punkty"][-1]["rok"]
    poz = lambda r: m + (r - rok0) / (rokN - rok0) * w
    koniec = next(x for x in p["punkty"] if x["rodzaj"] == "koniec")
    x_koniec = poz(koniec["rok"])
    # pas: (przesunięcie roku, przesunięcie etykiety) względem osi
    PAS = {0: (-24, -38), 1: (30, 44), 2: (-52, -66), 3: (58, 72)}
    uklad = _pasy(p["punkty"], poz, m, szer)
    znaki = ""
    for (pas, kotwica, xp), k in zip(uklad, p["punkty"]):
        x = poz(k["rok"])
        dr, de = PAS[pas]
        barwa = {"start": "#2D6B48", "zdarzenie": "#AE8A38",
                 "koniec": "#C4392A", "po": "#5F7168"}[k["rodzaj"]]
        # podpis nie dziedziczy barwy znaku: złoto 500 daje na bieli 3,23 : 1,
        # czyli poniżej progu dla tekstu. Znak zostaje złoty, napis schodzi do złota 700.
        barwa_pisma = "#6E5724" if k["rodzaj"] == "zdarzenie" else barwa
        ksztalt = (f'<circle cx="{x:.1f}" cy="{y}" r="6" fill="#fff" stroke="{barwa}" stroke-width="3"/>'
                   if k["rodzaj"] != "koniec"
                   else f'<rect x="{x - 5:.1f}" y="{y - 10}" width="10" height="20" rx="2" fill="{barwa}"/>')
        znaki += (f'<line x1="{x:.1f}" y1="{y + (dr if dr < 0 else 12)}" x2="{x:.1f}" '
                  f'y2="{y + (-12 if dr < 0 else dr - 12)}" stroke="{barwa}" stroke-width="1" '
                  f'opacity=".45"/>{ksztalt}'
                  f'<text x="{xp:.1f}" y="{y + dr}" {UI} font-size="12" fill="#0C1F14" '
                  f'text-anchor="{kotwica}">{k["rok"]}</text>'
                  f'<text x="{xp:.1f}" y="{y + de}" {MONO} font-size="9.5" fill="{barwa_pisma}" '
                  f'text-anchor="{kotwica}">{e(k["etykieta"].upper())}</text>')
    alt = (f'Oś biegu przedawnienia: {p["lat"]} lata od {rok0}, upływ w {koniec["rok"]}, '
           f'pozew w {rokN} — {rokN - koniec["rok"]} lat po upływie terminu.')
    return f"""<svg viewBox="0 0 {szer} {wys}" class="rys" role="img" aria-label="{e(alt)}">
  <rect x="{m}" y="{y - 5}" width="{x_koniec - m:.1f}" height="10" rx="5" fill="#2D6B48" opacity=".22"/>
  <rect x="{x_koniec:.1f}" y="{y - 5}" width="{szer - m - x_koniec:.1f}" height="10" rx="5"
    fill="#C4392A" opacity=".14"/>
  <line x1="{m}" y1="{y}" x2="{szer - m}" y2="{y}" stroke="#D9D6CC" stroke-width="1"/>
  {znaki}
  <text x="{(m + x_koniec) / 2:.0f}" y="{wys - 8}" {MONO} font-size="9.5" fill="#2D6B48"
    text-anchor="middle">TERMIN BIEGNIE · {p["lat"]} LATA</text>
  <text x="{(x_koniec + szer - m) / 2:.0f}" y="{wys - 8}" {MONO} font-size="9.5" fill="#C4392A"
    text-anchor="middle">PO UPŁYWIE</text>
  <text x="{szer / 2:.0f}" y="20" {UI} font-size="13" font-weight="600" fill="#0C1F14"
    text-anchor="middle">{e(p["tytul"])} · {e(p["podstawa"])}</text>
</svg>"""


WAGI = {"silny":    {"n": 3, "b": "#2D6B48", "p": "#2D6B48"},
        "średni":   {"n": 2, "b": "#AE8A38", "p": "#6E5724"},
        "formalny": {"n": 1, "b": "#5F7168", "p": "#4A5C52"}}


def waga_argumentow(lista, szer=560):
    """Waga nie jest wyrażona samą barwą — ma też liczbę wypełnionych pól i podpis."""
    wys = 34 + len(lista) * 44
    wiersze = ""
    for i, a in enumerate(lista):
        y = 34 + i * 44
        w = WAGI[a["waga"]]
        pola = "".join(
            f'<rect x="{392 + j * 15}" y="{y + 2}" width="11" height="11" rx="2" '
            f'fill="{w["b"] if j < w["n"] else "#fff"}" stroke="{w["b"]}" stroke-width="1.2"/>'
            for j in range(3))
        wiersze += (f'<text x="0" y="{y + 12}" {UI} font-size="13.5" fill="#0C1F14">'
                    f'{e(a["teza"])}</text>'
                    f'<text x="0" y="{y + 28}" {MONO} font-size="10" fill="#6E5724">'
                    f'{e(a["podstawa"])}</text>'
                    f'{pola}'
                    f'<text x="{392 + 3 * 15 + 6}" y="{y + 12}" {MONO} font-size="10" '
                    f'fill="{w["p"]}">{e(a["waga"].upper())}</text>'
                    f'<line x1="0" y1="{y + 36}" x2="{szer}" y2="{y + 36}" stroke="#E8E5DD" '
                    f'stroke-width="1"/>')
    alt = "Waga argumentów: " + "; ".join(f'{a["teza"]} — {a["waga"]}' for a in lista)
    return f"""<svg viewBox="0 0 {szer} {wys}" class="rys" role="img" aria-label="{e(alt)}">
  <text x="0" y="14" {MONO} font-size="9.5" fill="#5F7168">ARGUMENT I PODSTAWA</text>
  <text x="{szer}" y="14" {MONO} font-size="9.5" fill="#5F7168" text-anchor="end">WAGA</text>
  {wiersze}
</svg>"""


def porownanie_kosztow(lista, szer=560):
    wys = 30 + len(lista) * 40
    naj = max(x["kwota"] for x in lista) or 1
    m = 168
    w = szer - m - 60
    wiersze = ""
    for i, k in enumerate(lista):
        y = 30 + i * 40
        dl = k["kwota"] / naj * w
        odn = k["rodzaj"] == "odniesienie"
        barwa = "#5F7168" if odn else "#2D6B48"
        pasek = (f'<rect x="{m}" y="{y}" width="{dl:.1f}" height="18" rx="3" fill="{barwa}" '
                 f'opacity="{".35" if odn else "1"}"/>'
                 if k["kwota"] else
                 f'<line x1="{m}" y1="{y + 9}" x2="{m + 14}" y2="{y + 9}" stroke="{barwa}" '
                 f'stroke-width="2.5" stroke-linecap="round"/>')
        wiersze += (f'<text x="{m - 12}" y="{y + 13}" {UI} font-size="13" fill="#0C1F14" '
                    f'text-anchor="end">{e(k["nazwa"])}</text>{pasek}'
                    f'<text x="{max(m + dl, m + 20) + 8:.1f}" y="{y + 13}" {MONO} font-size="12" '
                    f'fill="#0C1F14">{k["kwota"]} {e(k["jednostka"])}</text>')
    alt = "Porównanie kosztów: " + "; ".join(f'{k["nazwa"]} {k["kwota"]} zł' for k in lista)
    return f"""<svg viewBox="0 0 {szer} {wys}" class="rys" role="img" aria-label="{e(alt)}">
  <text x="0" y="12" {MONO} font-size="9.5" fill="#5F7168">KOSZT ANALIZY</text>
  {wiersze}
</svg>"""
