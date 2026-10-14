# -*- coding: utf-8 -*-
"""Karty do serwisów społecznościowych — wytwarzane z danych, jedna funkcja na rodzaj.

Stopień pisma dobrany tak, żeby karta była czytelna w podglądzie: obraz 1200 px
szerokości bywa wyświetlany na 320 px, więc każdy stopień dzielimy przez 3,75,
żeby sprawdzić, ile zostanie na ekranie.
"""
import json, html, pathlib

K = pathlib.Path(__file__).parent
D = json.loads((K / "karty.json").read_text(encoding="utf-8"))
e = html.escape

B = {"atrament": "#0C1F14", "krem": "#F3F1EB", "zloto": "#AE8A38",
     "zlotoJ": "#EAD79B", "zielen": "#4FA87D"}
UI = "'Plus Jakarta Sans', system-ui, sans-serif"
DISP = "'Cormorant Garamond', Georgia, serif"
MONO = "'JetBrains Mono', monospace"
BEZP = 0.08                      # strefa bezpieczna: 8 % z każdej strony


def _znak(rozmiar=64):
    import sys
    sys.path.insert(0, str(K.parent))
    from znak import sygnet
    return sygnet(rozmiar, "ciemne")


def karta(k, szer=1200, wys=630):
    """Zwraca fragment HTML jednej karty. Skala liczona od szerokości 1200."""
    s = szer / 1200
    m = round(szer * BEZP)
    rodzaj = k["rodzaj"]
    if rodzaj == "liczba":
        tresc = (f'<div style="font-family:{DISP};font-size:{round(240 * s)}px;'
                 f'font-weight:600;line-height:.9;color:{B["zlotoJ"]}">{e(k["tresc"])}</div>'
                 f'<div style="font-family:{UI};font-size:{round(38 * s)}px;'
                 f'color:{B["krem"]};margin-top:{round(16 * s)}px;max-width:20ch">'
                 f'{e(k["podpis"])}</div>')
    elif rodzaj == "teza":
        tresc = (f'<div style="font-family:{DISP};font-size:{round(62 * s)}px;'
                 f'font-weight:600;line-height:1.2;color:{B["krem"]};max-width:20ch">'
                 f'{e(k["tresc"])}</div>')
    else:
        tresc = (f'<div style="font-family:{DISP};font-size:{round(72 * s)}px;'
                 f'font-weight:600;line-height:1.15;color:{B["krem"]};max-width:18ch">'
                 f'{e(k["tresc"])}</div>')
    return f"""<div class="karta" style="width:{szer}px;height:{wys}px;background:{B['atrament']};
  position:relative;overflow:hidden;box-sizing:border-box;padding:{m}px">
  <div style="position:absolute;inset-inline:0;bottom:0;height:{round(10 * s)}px;
    background:{B['zloto']}"></div>
  <div style="height:100%;display:flex;flex-direction:column;justify-content:space-between">
    <div style="font-family:{MONO};font-size:{round(22 * s)}px;letter-spacing:.16em;
      text-transform:uppercase;color:{B['zloto']}">{e(k['nadtytul'])}</div>
    <div>{tresc}</div>
    <div style="display:flex;align-items:center;gap:{round(18 * s)}px">
      <div style="line-height:0">{_znak(round(56 * s))}</div>
      <div style="font-family:{MONO};font-size:{round(22 * s)}px;color:rgba(243,241,235,.72)">
        {e(k['stopka'])}</div>
    </div>
  </div>
</div>"""


def strona_html(szer=1200, wys=630):
    karty = "".join(karta(k, szer, wys) for k in D["karty"])
    return (f'<!doctype html><meta charset="utf-8">'
            f'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
            f'family=Cormorant+Garamond:wght@600&family=Plus+Jakarta+Sans:wght@400;600&'
            f'family=JetBrains+Mono:wght@400;500&display=swap">'
            f'<body style="margin:0;background:#fff;display:flex;flex-direction:column;gap:24px">'
            f'{karty}</body>')


if __name__ == "__main__":
    (K / "zrodla").mkdir(exist_ok=True)
    (K / "zrodla" / "podglad-kart.html").write_text(strona_html(), encoding="utf-8")
    print(f"kart: {len(D['karty'])} · strefa bezpieczna {round(BEZP * 100)} % · "
          f"stopień tytułu 72 px = {72 / 3.75:.0f} px w podglądzie 320 px")
