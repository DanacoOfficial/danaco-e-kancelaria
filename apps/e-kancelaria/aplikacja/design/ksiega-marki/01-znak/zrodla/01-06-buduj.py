# -*- coding: utf-8 -*-
"""Rozdział I · 1.6 — znak w druku jednobarwnym i w tłoczeniu."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa                    # noqa: E402
from znak import sygnet, RAMA, LITERA_E, LITERA_K   # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

D = json.loads((K / "dane.json").read_text(encoding="utf-8"))
P = json.loads((K / "przeswity.json").read_text(encoding="utf-8"))
WYM = json.loads((K.parent / "konstrukcja" / "wymiary.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")
NAJW = P["najwezszy_przeswit_j"]
POL = P["polozenie_najwezszego"]

def techniki():
    out = ""
    for t in D["techniki"]:
        mm = t["minimum_mm"]
        przeswit = round(NAJW / 50.2 * mm, 3)
        zle = przeswit < 0.20
        out += (f'<tr><td><b>{e(t["nazwa"])}</b></td><td class="mono">{mm} mm</td>'
                f'<td class="mono {"zle" if zle else "dobra-t"}">{przeswit:.3f} mm</td>'
                f'<td class="mono">{e(t["przyrost"])}</td>'
                f'<td class="mono">{e(t["wariant"])}</td>'
                f'<td class="szara">{e(t["uwaga"])}</td></tr>')
    return out

def warianty():
    return "".join(
        f'<tr><td><b>{e(w["nazwa"])}</b></td><td>{e(w["kiedy"])}</td>'
        f'<td class="szara">{e(w["uwaga"])}</td></tr>' for w in D["warianty"])

def kontur():
    """Wariant konturowy: litery jako obrys o tej samej grubości co rama."""
    return (f'<svg viewBox="4 4 56 56" width="120" height="120" aria-hidden="true">'
            f'<path d="{RAMA}" fill="none" stroke="#0C1F14" stroke-width="2.2" '
            f'stroke-linejoin="round"/>'
            f'<path transform="translate(17.00,44.58)" d="{LITERA_E}" fill="none" '
            f'stroke="#0C1F14" stroke-width="1.1" stroke-linejoin="round"/>'
            f'<path transform="translate(29.36,44.58)" d="{LITERA_K}" fill="none" '
            f'stroke="#0C1F14" stroke-width="1.1" stroke-linejoin="round"/></svg>')

def rysunek_przeswitu():
    r = NAJW / 2
    return f"""<svg viewBox="4 4 56 56" class="rys" role="img"
  aria-label="Znak z zaznaczonym najwęższym prześwitem o szerokości {NAJW} jednostki">
  <path d="{RAMA}" fill="none" stroke="#D9D6CC" stroke-width="2.2" stroke-linejoin="round"/>
  <path transform="translate(17.00,44.58)" d="{LITERA_E}" fill="#D9D6CC"/>
  <path transform="translate(29.36,44.58)" d="{LITERA_K}" fill="#B5B0A5"/>
  <circle cx="{POL["x_j"]}" cy="{POL["y_j"]}" r="{r:.2f}" fill="none" stroke="#C4392A"
    stroke-width=".4"/>
  <circle cx="{POL["x_j"]}" cy="{POL["y_j"]}" r="{r * 3.4:.2f}" fill="none" stroke="#C4392A"
    stroke-width=".3" stroke-dasharray="1 1"/>
  <path d="M{POL["x_j"] + r * 3.4:.2f} {POL["y_j"]} H54" stroke="#C4392A" stroke-width=".3"/>
  <text x="54.4" y="{POL["y_j"] + 0.9}" font-family="JetBrains Mono, monospace"
    font-size="2.4" fill="#C4392A">{NAJW}</text>
</svg>"""

DOK = glowa("Znak w druku jednobarwnym", wycofane=("4,19 mm", "4.19 mm")) + """
.rys{width:100%;max-width:340px;height:auto;display:block;margin:0 auto}
.pojemnik{background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:26px 24px;margin-top:22px}
.dwie{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));
  margin-top:22px}
.wpole{background:var(--biel);border:1px solid var(--linia);border-radius:16px;padding:24px;
  display:grid;gap:14px;justify-items:center;text-align:center}
.wpole--ciemne{background:var(--atrament)}
.wpole-e{font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--tekst3)}
.wpole--ciemne .wpole-e{color:rgba(243,241,235,.6)}
.wpole-o{font-size:12.5px;color:var(--tekst2);line-height:1.5}
.wpole--ciemne .wpole-o{color:rgba(243,241,235,.72)}
td.szara{color:var(--tekst3);font-size:12.5px}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział I · 1.6 — szkic roboczy</div>
<h1>Druk jednobarwny i tłoczenie</h1>
<p class="lead">{e(D["zasada"])}</p>

<div class="karty">
  <div class="karta"><div class="glowa">Najwęższy prześwit</div>
    <div class="liczba">{NAJW}</div>
    <p>Jednostki — {NAJW / 50.2 * 100:.1f} % szerokości znaku. Mniej niż grubość obrysu
    ({P["grubosc_obrysu_j"]}), więc to prześwit, a nie kreska, wyznacza granicę.</p></div>
  <div class="karta"><div class="glowa">Udział farby</div>
    <div class="liczba">{P["udzial_farby"]}%</div>
    <p>Powierzchni znaku. Reszta to prześwity, których trzeba pilnować.</p></div>
  <div class="karta"><div class="glowa">Technik</div><div class="liczba">{len(D["techniki"])}</div>
    <p>Każda z własnym minimum. Jedna liczba dla wszystkich byłaby albo za ostrożna,
    albo błędna.</p></div>
  <div class="karta"><div class="glowa">Minimum offsetowe</div>
    <div class="liczba">8</div>
    <p>Milimetrów — nie 4,19, jak wynikało z wysokości litery. Poprawka wpisana do rejestru.</p></div>
</div>

<section>
<div class="nad">Pomiar</div><h2>Gdzie znak zamknie się pierwszy</h2>
<div class="pojemnik">{rysunek_przeswitu()}
<p class="podpis" style="font-size:12.5px;color:var(--tekst3);margin-top:14px;text-align:center">
Najwęższy prześwit leży w punkcie ({POL["x_j"]}, {POL["y_j"]}) — w miejscu, gdzie ramię litery
„k” schodzi do jej nogi. Ma {NAJW} jednostki szerokości.</p></div>
<div class="uwaga uwaga--blad"><b>Poprawka do tablicy „Konstrukcja znaku i wielkości minimalne”.</b>
Minimum offsetowe wyliczyłem tam na {WYM["minima"][3]["wielkosc"]:g} mm z wysokości litery „e”.
Pomiar prześwitu pokazuje, że to za mało: przy tej wielkości najwęższy kanał ma
{NAJW / 50.2 * WYM["minima"][3]["wielkosc"]:.3f} mm, a offset zamyka kanały poniżej mniej więcej
0,20 mm. Prawdziwa granica to około 7,5 mm, więc <b>zalecane 8 mm staje się minimum</b>.
Wpis wchodzi do rejestru rozbieżności.</div>
</section>

<section>
<div class="nad">Techniki</div><h2>Sześć technik, sześć minimów</h2>
<div class="przewin"><table>
<tr><th>Technika</th><th>Minimum</th><th>Prześwit przy minimum</th><th>Przyrost</th>
    <th>Wariant</th><th>Uwaga</th></tr>
{techniki()}
</table></div>
</section>

<section>
<div class="nad">Warianty</div><h2>Trzy postacie jednobarwne</h2>
<div class="dwie">
  <div class="wpole"><div class="wpole-e">mono-czarny</div>{sygnet(120, "mono-czarny")}
    <div class="wpole-o">Druk jednobarwny na jasnym podłożu, faks, kopia, pieczęć.</div></div>
  <div class="wpole wpole--ciemne"><div class="wpole-e">mono-biały</div>{sygnet(120, "mono-bialy")}
    <div class="wpole-o">Nadruk na ciemnym materiale, haft, wytłoczenie w ciemnym podłożu.</div></div>
  <div class="wpole"><div class="wpole-e">obrys bez wypełnienia</div>{kontur()}
    <div class="wpole-o">Tłoczenie bezbarwne i grawer. Wypełnione litery w tłoczeniu
    zlewają się w plamę.</div></div>
</div>
<div class="przewin"><table>
<tr><th>Wariant</th><th>Kiedy</th><th>Uwaga</th></tr>
{warianty()}
</table></div>
</section>

<section>
<div class="nad">Zasady</div><h2>Sześć reguł</h2>
<ol class="zasady">{"".join(f"<li>{e(z)}</li>" for z in D["zasady"])}</ol>
<div class="blok-css"><pre>python3 zmierz.py       # rasteryzuje znak i mierzy prześwity

# metoda: transformata odległości od farby.
# Dla każdego piksela bez farby liczymy odległość do najbliższej kreski;
# szczyt tej odległości w kanale to połowa jego szerokości.
#
# najwęższy prześwit          {NAJW} jednostki
# mediana prześwitu           {P["mediana_przeswitu_j"]} jednostki
# udział farby w polu znaku   {P["udzial_farby"]} %
#
# pierwsza wersja pomiaru liczyła serie białych pikseli w wierszach
# i dawała 1 piksel — łapała wygładzone krawędzie zamiast prawdziwych kanałów</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 1.6 — poprawia minimum offsetowe z tablicy „Konstrukcja znaku i wielkości minimalne”;
warianty jednobarwne z rozdziału 1.3.</span></div></div>
</section>

</div></body></html>"""

(K / "jednobarwny.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano jednobarwny.html", len(DOK), "znaków")
