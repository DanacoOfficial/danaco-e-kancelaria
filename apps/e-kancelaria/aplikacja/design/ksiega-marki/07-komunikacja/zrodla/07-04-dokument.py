# -*- coding: utf-8 -*-
"""Taksonomia widokow — rysunek proporcji liczony z inwentarza, nie rysowany recznie."""
import json, html, pathlib
from collections import defaultdict
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele, metryczka   # tabela przewija się sama; metryczka = skąd liczby

D = json.load(open("inwentarz.json", encoding="utf-8"))
K = D["klasy"]
e = html.escape
RAZEM = sum(x["liczba"] for x in K)
SZABLONY = defaultdict(int)
for x in K:
    SZABLONY[x["szablon"]] += x["liczba"]

BARWY = ["#0C1F14", "#1A4D2E", "#2D6B48", "#3D8B66", "#4FA87D", "#7CC29A",
         "#AE8A38", "#C49E4A", "#8C6F2D", "#6E5724"]
BARWA = {s: BARWY[i % len(BARWY)] for i, s in enumerate(sorted(SZABLONY))}


def _lin(c):
    c /= 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _lum(hx):
    hx = hx.lstrip("#")
    r, g, b = (int(hx[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)


def kontrast(a, b):
    la, lb = _lum(a), _lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def barwa_podpisu(tlo):
    """Podpis na segmencie bierze barwe z segmentu, nie z gustu.
    Wybieramy z dwoch barw pisma te, ktora daje wyzszy kontrast — i tylko wtedy,
    gdy przekracza prog 4,5 : 1 dla tekstu."""
    krem, atrament = "#F3F1EB", "#0C1F14"
    kk, ka = kontrast(krem, tlo), kontrast(atrament, tlo)
    wybor, k = (krem, kk) if kk >= ka else (atrament, ka)
    return wybor, round(k, 2)

def pasek(pary, szerokosc=1000):
    """Pasek proporcji: szerokosc segmentu = udzial w liczbie stron."""
    x, seg = 0, []
    for nazwa, n in pary:
        w = n / RAZEM * szerokosc
        seg.append(f'<rect x="{x:.1f}" y="0" width="{max(w-1,0.6):.1f}" height="46" fill="{BARWA[nazwa]}"/>')
        if w > 42:
            pismo, k = barwa_podpisu(BARWA[nazwa])
            if k >= 4.5:                      # ponizej progu podpis nie wchodzi na segment
                seg.append(f'<text x="{x+6:.1f}" y="28" font-family="JetBrains Mono, monospace" '
                           f'font-size="10" fill="{pismo}">{n}</text>')
            else:                             # wtedy staje nad paskiem, na tle strony
                seg.append(f'<text x="{x+6:.1f}" y="-6" font-family="JetBrains Mono, monospace" '
                           f'font-size="10" fill="#4A5C52">{n}</text>')
        x += w
    return "".join(seg)

wiersze = "".join(
    f'<tr><td>{e(x["klasa"])}</td>'
    f'<td><span class="kropka" style="background:{BARWA[x["szablon"]]}"></span>{e(x["szablon"])}</td>'
    f'<td class="liczba">{x["liczba"]}</td>'
    f'<td class="mono male">{e(", ".join(x["przyklady"][:3]))}</td>'
    f'<td>{"tak" if x["indeksowane"] else "nie"}</td></tr>'
    for x in sorted(K, key=lambda y: -y["liczba"]))

legenda = "".join(
    f'<div class="leg"><span class="kropka" style="background:{BARWA[s]}"></span>'
    f'<b>{e(s)}</b><span class="n">{n} stron</span></div>'
    for s, n in sorted(SZABLONY.items(), key=lambda y: -y[1]))

DOK = f'''<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Taksonomia widoków</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&family=Plus+Jakarta+Sans:wght@400;600&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
:root{{--krem:#F3F1EB;--biel:#fff;--atrament:#0C1F14;--zloto:#AE8A38;--zlotoT:#6E5724;
--linia:#E8E5DD;--tekst2:#4A5C52;--tekst3:#5F7168;
--ui:"Plus Jakarta Sans",system-ui,sans-serif;--display:"Cormorant Garamond",Georgia,serif;--mono:"JetBrains Mono",monospace}}
*{{box-sizing:border-box;margin:0}}
body{{background:var(--krem);color:var(--atrament);font-family:var(--ui);font-size:16px;line-height:24px}}
.owij{{max-width:1080px;margin:0 auto;padding:48px 28px 96px}}
h1{{font-family:var(--display);font-size:48px;line-height:56px;font-weight:600;letter-spacing:-.02em}}
h2{{font-family:var(--display);font-size:32px;line-height:40px;font-weight:600}}
.nad{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.16em;text-transform:uppercase;color:var(--zlotoT)}}
.lead{{max-width:68ch;color:var(--tekst2);margin-top:12px}}
section{{margin-top:46px;border-top:1px solid var(--linia);padding-top:26px}}
.liczby{{display:grid;gap:2px;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));margin-top:24px}}
.liczby div{{background:var(--biel);padding:20px}}
.liczby b{{font-family:var(--display);font-size:38px;font-weight:600;display:block;line-height:1;color:var(--atrament)}}
.liczby span{{font-size:13px;line-height:20px;color:var(--tekst2);display:block;margin-top:8px}}
.pasek{{margin-top:24px}}
.pasek svg{{width:100%;height:auto;display:block}}
.legenda{{display:grid;gap:8px 20px;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));margin-top:16px}}
.leg{{display:flex;align-items:baseline;gap:8px;font-size:13px;line-height:20px}}
.leg b{{font-weight:600}}
.leg .n{{color:var(--tekst3);font-family:var(--mono);font-size:11px;margin-left:auto}}
.kropka{{display:inline-block;width:10px;height:10px;border-radius:2px;flex:none}}
table{{border-collapse:collapse;width:100%;margin-top:22px;font-size:13px;line-height:20px;background:var(--biel)}}
th,td{{text-align:left;padding:10px 11px;border-bottom:1px solid var(--linia);vertical-align:top}}
th{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.1em;text-transform:uppercase;color:var(--tekst3)}}
td.liczba{{font-family:var(--mono);font-variant-numeric:tabular-nums;width:7%}}
td.male{{font-size:11px;color:var(--tekst3)}}
.wniosek{{background:var(--biel);border-left:3px solid var(--zloto);padding:22px 24px;margin-top:22px}}
.wniosek p{{max-width:74ch;color:var(--tekst2);margin-top:8px}}
</style></head><body><div class="owij">
<div class="nad">Tablica A · 01 — szkic roboczy</div>
<h1>Taksonomia widoków</h1>
<p class="lead">Spis nie powstał z rozmowy ani z nawigacji, tylko z odczytu
<span class="mono">sitemap.xml</span> witryny produkcyjnej. {D["zrodlo"].split(", ")[1].capitalize()}.</p>

<div class="liczby">
  <div><b>{RAZEM}</b><span>widoków łącznie</span></div>
  <div><b>{sum(x["liczba"] for x in K if x["indeksowane"])}</b><span>w mapie witryny</span></div>
  <div><b>{len(SZABLONY)}</b><span>szablonów do zaprojektowania</span></div>
  <div><b>{max(SZABLONY.values())}</b><span>stron na jednym szablonie</span></div>
</div>

<section>
<div class="nad">Proporcje</div>
<h2>Dziesięć szablonów obsługuje {RAZEM} stron</h2>
<p class="lead">Szerokość segmentu odpowiada liczbie stron. Pojedynczy szablon strony lokalnej
odpowiada za blisko połowę serwisu — i to on decyduje o tym, ile pracy wymaga zmiana układu.</p>
<div class="pasek"><svg viewBox="0 -16 1000 62" role="img"
  aria-label="Udział szablonów w liczbie stron">{pasek(sorted(SZABLONY.items(), key=lambda y: -y[1]))}</svg></div>
<div class="legenda">{legenda}</div>
</section>

<section>
<div class="nad">Spis</div>
<h2>Czternaście klas widoku</h2>
<table>
<thead><tr><th>Klasa</th><th>Szablon</th><th>Stron</th><th>Przykłady</th><th>W mapie</th></tr></thead>
<tbody>{wiersze}</tbody>
</table>
</section>

<section>
<div class="nad">Wniosek</div>
<h2>Co ten spis zmienia w wycenie</h2>
<div class="wniosek">
<b style="font-family:var(--display);font-size:25px;line-height:32px">Projektuje się dziesięć układów, nie dwieście pięćdziesiąt stron</b>
<p>Bez tego spisu zakres prac wygląda na dwieście pięćdziesiąt widoków. Po zgrupowaniu okazuje się,
że 176 stron — strony lokalne, artykuły przepisów i poradnik — obsługują trzy szablony parametryczne.
Praca projektowa dotyczy dziesięciu układów i warstwy danych, która je wypełnia.</p>
<p>Druga konsekwencja jest odwrotna: zmiana szablonu strony lokalnej dotyka 120 stron naraz.
Ten szablon wymaga najwięcej uwagi i jako jedyny powinien mieć przegląd wizualny przed każdym wdrożeniem.</p>
<p>Trzecia: sekcja przepisów liczy 73 strony, a nie ma jej w nawigacji ani w opracowaniach marki.
Karta przepisu i spis kodeksu to dwa szablony, których nie przewiduje żadna z dotychczasowych ksiąg.</p>
</div>
</section>
{metryczka(D, "taksonomia/inwentarz.json")}
</div></body></html>'''

pathlib.Path("taksonomia.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("taksonomia.html gotowa ·", RAZEM, "widokow ·", len(SZABLONY), "szablonow")
