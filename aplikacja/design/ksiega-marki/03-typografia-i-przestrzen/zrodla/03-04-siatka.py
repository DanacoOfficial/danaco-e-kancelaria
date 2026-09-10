# -*- coding: utf-8 -*-
"""Siatka bazowa i rytm pionowy — rysunki wyliczane z wartosci tokenow, nie rysowane recznie."""
import json, pathlib, html
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

# Pomiar rytmu z siatka/zmierz.cjs. Rozdział, który podaje moduł, ale nie sprawdza,
# czy dokumenty się do niego stosują, jest deklaracją, a nie ustaleniem.
_R = pathlib.Path(__file__).parent / "rytm.json"
RYTM_POMIAR = json.loads(_R.read_text(encoding="utf-8")) if _R.is_file() else None

MODUL = 4          # jednostka skali odstepow (0,25 rem)
RYTM = 16          # rytm pionowy tekstu podstawowego (16 px / 1,50 = 24 px wiersza)
RYNNA = 24
KONTENER_MAX = 1400
KONTENER_WASKI = 800

PUNKTY = [
    # nazwa, szerokosc okna, margines boczny, kolumny
    ("baza",  375,  20, 4),
    ("sm",    640,  24, 4),
    ("md",    768,  32, 8),
    ("lg",   1024,  40, 12),
    ("xl",   1280,  48, 12),
    ("2xl",  1536,  48, 12),
]

def wymiary(okno, margines, kolumny):
    kontener = min(okno - 2 * margines, KONTENER_MAX)
    kol = (kontener - (kolumny - 1) * RYNNA) / kolumny
    return kontener, round(kol, 1)

def rysunek(nazwa, okno, margines, kolumny, wys=150):
    kontener, kol = wymiary(okno, margines, kolumny)
    skala = 560 / okno                      # rysunek zawsze 560 jednostek szerokosci
    m = margines * skala
    k = kontener * skala
    sz = kol * skala
    r = RYNNA * skala
    slupki = "".join(
        f'<rect x="{m + i*(sz+r):.2f}" y="26" width="{sz:.2f}" height="{wys-52}" fill="#2D6B48" opacity=".10"/>'
        for i in range(kolumny))
    # rytm pionowy: linie co 16 px w skali rysunku
    # rytm rysowany w skali rysunku, bez wspolczynnika korygujacego
    krok = RYTM * skala
    # co czwarta linia mocniejsza: 4 x 16 = 64 px, czyli wysokosc grupy w karcie
    linie = "".join(
        f'<path d="M{m:.2f} {26 + j*krok:.2f}H{m+k:.2f}" stroke="#AE8A38" '
        f'stroke-width="{".7" if j % 4 == 0 else ".3"}" opacity="{".6" if j % 4 == 0 else ".3"}"/>'
        for j in range(1, int((wys - 52) / krok) + 1))
    return f'''<figure class="rys">
  <figcaption><b>{html.escape(nazwa)}</b> · okno {okno} px · margines {margines} px · {kolumny} kolumn
    · kontener {kontener:g} px · kolumna {kol:g} px</figcaption>
  <svg viewBox="0 0 560 {wys}" role="img" aria-label="Siatka {html.escape(nazwa)}">
    <rect width="560" height="{wys}" fill="#FFFFFF"/>
    <rect x="{m:.2f}" y="26" width="{k:.2f}" height="{wys-52}" fill="none" stroke="#1A4D2E" stroke-width=".8"/>
    {slupki}{linie}
    <g font-family="JetBrains Mono, monospace" font-size="7" fill="#5F7168">
      <text x="4" y="16">0</text>
      <text x="{m:.2f}" y="16">{margines}</text>
      <text x="{m+k-26:.2f}" y="16">{int(margines+kontener)}</text>
      <text x="4" y="{wys-8}">rytm {RYTM} px · rynna {RYNNA} px · modul {MODUL} px</text>
    </g>
  </svg>
</figure>'''

# skala odstepow: wielokrotnosci modulu dopuszczone w ukladach
SKALA = [(1,"0.25rem","odstęp wewnątrz plakietki"),(2,"0.5rem","ikona do etykiety"),
         (3,"0.75rem","wiersze w karcie"),(4,"1rem","akapit do akapitu"),
         (6,"1.5rem","wnętrze karty"),(8,"2rem","nagłówek do treści"),
         (12,"3rem","blok do bloku"),(16,"4rem","sekcja na telefonie"),
         (24,"6rem","sekcja na ekranie szerokim")]

wiersze = "".join(
    f'<tr><td class="liczba">{n*MODUL}</td><td class="liczba">{rem}</td>'
    f'<td class="liczba">{n}×</td><td>{html.escape(rola)}</td></tr>'
    for n, rem, rola in SKALA)

rysunki = "\n".join(rysunek(*p) for p in PUNKTY)


def procent(a, b):
    return f"{a / b * 100:.1f}".replace(".", ",") if b else "—"


def sekcja_pomiaru():
    if not RYTM_POMIAR:
        return ""
    s = RYTM_POMIAR["suma"]
    n = s["blokow"]
    dok = [d for d in RYTM_POMIAR["dokumenty"] if d["blokow"]]
    najgorsze = sorted(dok, key=lambda d: d["wierszNaModule"] / d["blokow"])[:4]
    wiersze_n = "".join(
        f'<tr><td class="mono">{html.escape(d["plik"])}</td>'
        f'<td class="liczba">{d["blokow"]}</td>'
        f'<td class="liczba">{procent(d["wierszNaModule"], d["blokow"])} %</td></tr>'
        for d in najgorsze)
    return f"""
<section>
<div class="nad">Pomiar</div>
<h2>Czy pakiet stosuje własny moduł</h2>
<p class="lead">Reguła bez pomiaru jest życzeniem. Kontrola
<span class="mono">siatka/zmierz.cjs</span> otwiera każdy dokument tego pakietu na rzutni
{RYTM_POMIAR["szerokosc"]} px i mierzy wysokość wiersza oraz marginesy pionowe każdego bloku
tekstu — {n} bloków w {len(dok)} dokumentach.</p>

<div class="karty-p">
  <div><b>{procent(s["wierszNaModule"], n)} %</b><span>wysokości wiersza na module {MODUL} px</span></div>
  <div><b>{procent(s["marginesNaModule"], n)} %</b><span>marginesów pionowych na module</span></div>
  <div><b>{procent(s["wierszNaRytmie"], n)} %</b><span>wierszy równych rytmowi {RYTM} px</span></div>
</div>

<p class="lead">Pierwszy przebieg dał <b>17,5 %</b> — i to jest właściwy wynik tego rozdziału.
Tablice pakietu miały własne stopnie (15, 27, 19 px) i wysokość wiersza podaną ilorazem,
więc interlinia lądowała gdzie popadnie, mimo że rozdział 3.1 deklaruje skalę z interlinią
zawsze wielokrotną modułu. Dokumentacja nie była budowana systemem, który opisuje.</p>

<p class="lead">Naprawa nie polegała na poprawianiu liczb w arkuszach, tylko na tym, żeby
powłoka tablic (<span class="mono">wspolne.py</span>) czytała stopnie wprost ze
<span class="mono">skala.json</span>. Zmiana skali przerysowuje teraz wszystkie tablice,
a wynik pomiaru podniósł się do wartości w kartach wyżej.</p>

<div class="przewin"><table>
<thead><tr><th>Dokument</th><th>Bloków</th><th>Na module</th></tr></thead>
<tbody>{wiersze_n}</tbody>
</table></div>
<p class="lead">Reszta odstępstw to trzeci stopień: wielkości podane w rysunkach SVG
i pojedyncze reguły lokalne. Arkusze do druku są z pomiaru wyjęte — deklarują to
atrybutem <span class="mono">data-arkusz</span>, bo rytm strony drukowanej mierzy się
w milimetrach, nie w module ekranowym.</p>
</section>
"""


DOK = f'''<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Siatka bazowa i rytm pionowy — e-kancelaria.app</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Plus+Jakarta+Sans:wght@400;600&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
:root{{--krem:#F3F1EB;--biel:#fff;--atrament:#0C1F14;--zielen:#1A4D2E;--zloto:#AE8A38;--zlotoT:#6E5724;
--linia:#E8E5DD;--linia2:#D9D6CC;--tekst2:#4A5C52;--tekst3:#5F7168;
--ui:"Plus Jakarta Sans",system-ui,sans-serif;--display:"Cormorant Garamond",Georgia,serif;--mono:"JetBrains Mono",monospace}}
*{{box-sizing:border-box;margin:0}}
body{{background:var(--krem);color:var(--atrament);font-family:var(--ui);font-size:15px;line-height:1.55}}
.owij{{max-width:1000px;margin:0 auto;padding:48px 28px 96px}}
h1{{font-family:var(--display);font-size:44px;font-weight:600;letter-spacing:-.02em}}
h2{{font-family:var(--display);font-size:26px;font-weight:600;margin-top:8px}}
.nad{{font-family:var(--mono);font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--zlotoT)}}
.lead{{max-width:66ch;color:var(--tekst2);margin-top:12px}}
section{{margin-top:52px;border-top:1px solid var(--linia);padding-top:26px}}
.rys{{margin:22px 0 0;background:var(--biel);border:1px solid var(--linia)}}
.rys svg{{width:100%;height:auto;display:block;border-bottom:1px solid var(--linia)}}
.rys figcaption{{padding:10px 14px;font-family:var(--mono);font-size:10.5px;color:var(--tekst3)}}
.rys figcaption b{{color:var(--zlotoT);letter-spacing:.1em;text-transform:uppercase}}
table{{border-collapse:collapse;width:100%;margin-top:20px;font-size:14px}}
th,td{{text-align:left;padding:9px 12px;border-bottom:1px solid var(--linia)}}
th{{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--tekst3)}}
td.liczba{{font-family:var(--mono);font-variant-numeric:tabular-nums;width:15%}}
.reguly li{{margin-top:10px;max-width:74ch;color:var(--tekst2)}}
code{{font-family:var(--mono);font-size:13px}}
.mono{{font-family:var(--mono);font-size:13px;font-variant-numeric:tabular-nums}}
.karty-p{{display:grid;gap:2px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));
  margin-top:24px}}
.karty-p div{{background:var(--biel);padding:22px 20px}}
.karty-p b{{font-family:var(--display);font-size:40px;line-height:44px;font-weight:600;display:block}}
.karty-p span{{display:block;margin-top:8px;font-size:13px;line-height:20px;color:var(--tekst2)}}
.przewin{{overflow-x:auto}}
</style></head><body><div class="owij">
<div class="nad">Tablica A · 02 — szkic roboczy</div>
<h1>Siatka bazowa i rytm pionowy</h1>
<p class="lead">Rysunki nie są narysowane ręcznie — powstają z tych samych liczb, które obowiązują w kodzie:
kontener {KONTENER_MAX} px, rynna {RYNNA} px, moduł {MODUL} px, rytm pionowy {RYTM} px.
Zmiana wartości w jednym miejscu przerysowuje komplet.</p>

<section>
<div class="nad">Sześć szerokości</div>
<h2>Siatka na punktach łamania</h2>
<p class="lead">Liczba kolumn zmienia się trzy razy: 4 na telefonie, 8 na tablecie, 12 od 1024 px.
Kontener nie rośnie powyżej {KONTENER_MAX} px — na szerszym ekranie rosną marginesy, nie kolumny.</p>
{rysunki}
</section>

<section>
<div class="nad">Odstępy</div>
<h2>Skala dopuszczona w układach</h2>
<p class="lead">Dziewięć wartości, wszystkie wielokrotności modułu {MODUL} px. Odstęp spoza tej listy
jest usterką przeglądu — nie kwestią gustu.</p>
<table>
<thead><tr><th>px</th><th>rem</th><th>moduł</th><th>Rola</th></tr></thead>
<tbody>{wiersze}</tbody>
</table>
</section>

{sekcja_pomiaru()}

<section>
<div class="nad">Reguły</div>
<h2>Co z tego wynika</h2>
<ol class="reguly">
<li>Wysokość każdego elementu interaktywnego jest wielokrotnością modułu i nie schodzi poniżej 44 px
(kryterium WCAG 2.5.5).</li>
<li>Odstęp pionowy między blokami pochodzi ze skali; wartość pośrednia oznacza, że blok jest źle zbudowany,
a nie że skala jest za rzadka.</li>
<li>Kolumna tekstu ciągłego nie przekracza {KONTENER_WASKI} px — to około 68 znaków w wierszu przy stopniu 16 px.</li>
<li>Na ekranie szerszym niż {KONTENER_MAX} px rosną marginesy boczne. Kontener zostaje, bo długość wiersza
jest wartością czytelnościową, nie estetyczną.</li>
<li>Punkty łamania pochodzą z jednego zestawu <code>sm md lg xl 2xl</code>; zapisy typu
<code>@media (min-width: 743px)</code> nie występują.</li>
</ol>
</section>
</div></body></html>'''

pathlib.Path('siatka-i-rytm.html').write_text(owin_tabele(DOK), encoding='utf-8')
print('siatka-i-rytm.html gotowa')
for p in PUNKTY:
    k, kol = wymiary(p[1], p[2], p[3])
    print(f'  {p[0]:>4}  okno {p[1]:>4}  kontener {k:>4g}  {p[3]:>2} kolumn  kolumna {kol:g} px')
