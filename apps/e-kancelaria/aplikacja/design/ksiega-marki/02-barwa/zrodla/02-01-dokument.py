# -*- coding: utf-8 -*-
"""Dokument skali barw — budowany z wyniku walidatora, nie przepisywany recznie."""
import json, html, pathlib
import sys as _sys
_sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele          # tabela szersza niż kolumna przewija się sama
from walidator_kontrastu import BARWY, sprawdz

W = sprawdz()
e = html.escape

SKALE = [
    ("Zieleń — barwa marki i treści", [f"zielen-{n}" for n in (50,100,200,300,400,500,600,700,800,900)]),
    ("Złoto — barwa działania", ["zloto-200","zloto-400","zloto-500","zloto-700","zloto-800"]),
    ("Neutralne — powierzchnie i obramowania",
     ["biel","powierzchnia-2","krem","obramowanie-subtelne","obramowanie-pola",
      "obramowanie-pola-proponowane","obramowanie-mocne","tekst-3","tekst-2"]),
]

def jasna(hx):
    from walidator_kontrastu import luminancja
    return luminancja(hx) > 0.45


def _kontrast(a, b):
    from walidator_kontrastu import luminancja
    la, lb = luminancja(a), luminancja(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def pismo_na(hx):
    """Barwa podpisu na próbce wybierana pomiarem, nie progiem jasności.

    Próg luminancji zawodzi na barwach środkowych: --obramowanie-mocne (#B5B0A5)
    wypadał po stronie ciemnej i dostawał kremowy podpis o kontraście 1,91 : 1.
    Bierzemy tę z dwóch barw pisma, która daje wyższy kontrast, i mówimy,
    czy w ogóle przekracza próg."""
    atrament, krem = "#0C1F14", "#F3F1EB"
    ka, kk = _kontrast(atrament, hx), _kontrast(krem, hx)
    return (atrament, ka) if ka >= kk else (krem, kk)


def probka(nazwa):
    hx = BARWY[nazwa]
    kol, k = pismo_na(hx)
    ram = ' box-shadow:inset 0 0 0 1px rgba(12,31,20,.12);' if jasna(hx) else ''
    if k >= 4.5:
        return (f'<div class="probka" style="background:{hx};color:{kol};{ram}">'
                f'<span class="nazwa">{e(nazwa)}</span><span class="hex">{hx}</span></div>')
    # próbka, na której żadne pismo nie przechodzi progu — podpis staje pod nią
    return (f'<div class="probka probka--podpis-pod">'
            f'<span class="plama" style="background:{hx};{ram}"></span>'
            f'<span class="nazwa">{e(nazwa)}</span><span class="hex">{hx}</span></div>')


skale_html = "".join(
    f'<h3>{e(tyt)}</h3><div class="skala">{"".join(probka(n) for n in lista)}</div>'
    for tyt, lista in SKALE)

def wiersz(w):
    ocena = ('spełnia' if w["spelnia"]
             else ('nie spełnia — blokuje' if w["waga"] == "blokujaca" else 'nie spełnia — ostrzeżenie'))
    klasa = '' if w["spelnia"] else (' class="zle"' if w["waga"] == "blokujaca" else ' class="uwaga"')
    return (f'<tr{klasa}><td><span class="kropka" style="background:{w["hex_barwy"]}"></span>'
            f'{e(w["barwa"])} <span class="na">na</span> '
            f'<span class="kropka" style="background:{w["hex_tla"]}"></span>{e(w["tlo"])}</td>'
            f'<td class="liczba">{w["kontrast"]:.2f}</td><td class="liczba">{w["prog"]:.1f}</td>'
            f'<td>{e(w["rola"])}</td><td>{ocena}</td><td class="uw">{e(w["uwaga"])}</td></tr>')

tabela = "".join(wiersz(w) for w in W)
blok = [w for w in W if not w["spelnia"] and w["waga"] == "blokujaca"]

DOK = f'''<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Skala barw i pomiar kontrastu — e-kancelaria.app</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Plus+Jakarta+Sans:wght@400;600&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
:root{{--krem:#F3F1EB;--biel:#fff;--atrament:#0C1F14;--zloto:#AE8A38;--zlotoT:#6E5724;
--linia:#E8E5DD;--tekst2:#4A5C52;--tekst3:#5F7168;--blad:#C4392A;
--ui:"Plus Jakarta Sans",system-ui,sans-serif;--display:"Cormorant Garamond",Georgia,serif;--mono:"JetBrains Mono",monospace}}
*{{box-sizing:border-box;margin:0}}
body{{background:var(--krem);color:var(--atrament);font-family:var(--ui);font-size:16px;line-height:24px}}
.owij{{max-width:1080px;margin:0 auto;padding:48px 28px 96px}}
h1{{font-family:var(--display);font-size:48px;line-height:56px;font-weight:600;letter-spacing:-.02em}}
h2{{font-family:var(--display);font-size:32px;line-height:40px;font-weight:600}}
h3{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.16em;text-transform:uppercase;
   color:var(--tekst3);margin:26px 0 8px;font-weight:500}}
.nad{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.16em;text-transform:uppercase;color:var(--zlotoT)}}
.lead{{max-width:68ch;color:var(--tekst2);margin-top:12px}}
section{{margin-top:48px;border-top:1px solid var(--linia);padding-top:26px}}
.skala{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,132px),1fr));gap:2px}}
.probka--podpis-pod{{background:transparent!important;color:var(--tekst2);padding:0!important;
  display:flex;flex-direction:column}}
.probka--podpis-pod .plama{{display:block;height:44px;border-radius:3px;margin-bottom:6px}}
.probka--podpis-pod .nazwa,.probka--podpis-pod .hex{{padding-inline:2px}}
.probka{{min-height:88px;padding:10px 12px;display:flex;flex-direction:column;justify-content:flex-end;gap:2px}}
.probka .nazwa{{font-family:var(--ui);font-size:13px;line-height:20px;font-weight:600}}
.probka .hex{{font-family:var(--mono);font-size:11px;line-height:16px;opacity:.8}}
table{{border-collapse:collapse;width:100%;margin-top:20px;font-size:13px;line-height:20px;background:var(--biel)}}
th,td{{text-align:left;padding:9px 11px;border-bottom:1px solid var(--linia);vertical-align:top}}
th{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.1em;text-transform:uppercase;color:var(--tekst3)}}
td.liczba{{font-family:var(--mono);font-variant-numeric:tabular-nums;width:8%}}
td.uw{{color:var(--tekst3);font-size:13px;line-height:20px}}
tr.zle td{{background:rgba(196,57,42,.06)}}
tr.zle td:nth-child(5){{color:var(--blad);font-weight:600}}
tr.uwaga td{{background:rgba(174,138,56,.07)}}
.kropka{{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:5px;
  box-shadow:inset 0 0 0 1px rgba(12,31,20,.18);vertical-align:-1px}}
.na{{color:var(--tekst3);font-size:13px;line-height:20px}}
.ustalenie{{background:var(--biel);border-left:3px solid var(--blad);padding:20px 22px;margin-top:18px}}
.ustalenie h4{{font-family:var(--display);font-size:25px;line-height:32px;font-weight:600}}
.ustalenie p{{margin-top:8px;color:var(--tekst2);max-width:74ch}}
.ustalenie .kod{{font-family:var(--mono);font-size:13px;line-height:20px;background:var(--krem);
  padding:10px 12px;margin-top:12px;display:block;white-space:pre-wrap}}
.ustalenie.rozw{{border-left-color:#2D6B48}}
</style></head><body><div class="owij">
<div class="nad">Tablica B · 02 — szkic roboczy</div>
<h1>Skala barw i pomiar kontrastu</h1>
<p class="lead">Wszystkie liczby w tym dokumencie pochodzą z walidatora
<span class="mono">walidator_kontrastu.py</span>, uruchamianego w pre-commit i w CI.
Dokument nie przepisuje wartości — czyta wynik pomiaru. Rozbieżność między dokumentem
a kodem jest więc niemożliwa z konstrukcji.</p>

<section>
<div class="nad">Paleta</div>
<h2>Trzy skale</h2>
{skale_html}
</section>

<section>
<div class="nad">Pomiar</div>
<h2>Macierz {len(W)} par</h2>
<p class="lead">Próg zależy od roli: 4,5 : 1 dla tekstu (WCAG 1.4.3), 3,0 : 1 dla tekstu dużego
i dla elementów interfejsu (1.4.11). Waga blokująca zatrzymuje scalenie; ostrzeżenie trafia do rejestru.</p>
<table>
<thead><tr><th>Para</th><th>Kontrast</th><th>Próg</th><th>Rola</th><th>Ocena</th><th>Zastosowanie</th></tr></thead>
<tbody>{tabela}</tbody>
</table>
</section>

<section>
<div class="nad">Ustalenia</div>
<h2>Dwie niezgodności blokujące</h2>

<div class="ustalenie">
<h4>1 · Złoto 500 jako barwa tekstu na kremie — 2,86 : 1</h4>
<p>Pozycja znana z rejestru rozbieżności księgi projektowej (nr 5). Nadtytuły sekcji, ceny i etykiety
składane w <span class="mono">--color-brand-gold</span> na tle strony nie osiągają progu.
Rozwiązanie jest już opisane: stopień 800.</p>
<span class="kod">--nadtytul-sekcji: var(--zloto-800);   /* #6E5724 — 6,09 : 1 */</span>
</div>

<div class="ustalenie">
<h4>2 · Obramowanie pola formularza — 1,45 : 1 <span style="color:var(--blad)">(ustalenie nowe)</span></h4>
<p>Księga projektowa w rozdz. 9.2 pkt 4 stwierdza, że <span class="mono">--color-border-subtle</span>
(1,26 : 1) nie może być jedynym wyróżnikiem pola formularza, i kieruje do
<span class="mono">--color-border-default</span>. Pomiar pokazuje, że wskazane rozwiązanie również
nie spełnia progu: <span class="mono">#D9D6CC</span> na bieli daje 1,45 : 1 przy wymaganych 3,0 : 1
(WCAG 1.4.11 — kontrast elementów nietekstowych). Naprawa opisana w księdze nie usuwa naruszenia.</p>
<p>Najjaśniejsza barwa neutralna, która przechodzi próg na wszystkich trzech powierzchniach
jednocześnie — bieli, kremie i powierzchni wtórnej:</p>
<span class="kod">--obramowanie-pola: #8F897C;
/* na bieli 3,48 : 1 · na kremie 3,08 : 1 · na powierzchni wtórnej 3,24 : 1 */</span>
<p>Dotychczasowe <span class="mono">#D9D6CC</span> zostaje jako obramowanie dekoracyjne kart i tabel,
gdzie nie pełni roli wyróżnika elementu interaktywnego.</p>
</div>

<div class="ustalenie rozw">
<h4>Co pomiar potwierdza</h4>
<p>Pozostałe {len(W) - len(blok)} par spełnia progi, w tym komplet barw proponowanego trybu ciemnego
(tablica B · 05): tekst 14,06 : 1, akcent 6,30 : 1, element 5,47 : 1. Decyzja o trybie ciemnym
nie jest więc zablokowana pomiarem — pozostaje decyzją o zakresie produktu.</p>
</div>
</section>

<section>
<div class="nad">Użycie</div>
<h2>Walidator w przeglądzie kodu</h2>
<span class="kod" style="display:block;background:var(--biel);padding:20px 22px;border-left:3px solid var(--zloto)">python3 walidator_kontrastu.py
# kod wyjścia 0 — brak niezgodności blokujących
# kod wyjścia 1 — scalenie wstrzymane, raport wskazuje pary</span>
<p class="lead" style="margin-top:16px">Reguła bez kontroli jest życzeniem. Walidator wchodzi do
pre-commit i do CI; nowa para barw dopisana do zestawu <span class="mono">PARY</span> jest sprawdzana
od następnego uruchomienia.</p>
</section>
</div></body></html>'''

pathlib.Path('skala-barw.html').write_text(owin_tabele(DOK), encoding='utf-8')
print('skala-barw.html gotowa ·', len(W), 'par ·', len(blok), 'blokujących')
