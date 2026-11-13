# -*- coding: utf-8 -*-
"""Rozdział V · 5.3 — ornament i giloszowanie."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
sys.path.insert(0, str(K))
from wspolne import glowa   # noqa: E402
from znak import sygnet     # noqa: E402
import giloszowanie as G    # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

D = json.loads((K / "dane.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")

def okazy():
    out = ""
    for p in G.PARAMETRY:
        svg = G.rozeta_svg(bok=200, warstw=p["warstw"], R=p["R"], r=p["r"], d=p["d"])
        svg = svg.replace('<svg ', '<svg class="rys" ')
        out += f"""<figure class="oz">
  <div class="oz-pole">{svg}</div>
  <figcaption>
    <b>{e(p["nazwa"])}</b>
    <span class="par">R = {p["R"]} · r = {p["r"]} · d = {p["d"]} · warstw {p["warstw"]}</span>
    <span class="ram">{G.ramion(p["R"], p["r"])} ramion</span>
    <span class="op">{e(p["opis"])}</span>
    <span class="gdz">{e(p["gdzie"])}</span>
  </figcaption>
</figure>"""
    return out

def wstega():
    s = G.wstega_svg(dlugosc=760, wysokosc=44)
    return s.replace('<svg ', '<svg class="rys-wstega" ')

def zastosowania():
    return "".join(
        f'<tr><td><b>{e(z["gdzie"])}</b></td><td>{e(z["wzor"])}</td>'
        f'<td class="mono">{e(z["wielkosc"])}</td><td class="mono">{e(z["krycie"])}</td>'
        f'<td>{e(z["uwaga"])}</td></tr>' for z in D["zastosowania"])

def zasady():
    return "".join(f"<li>{e(z)}</li>" for z in D["zasady"])

# okaz znaku wodnego: tekst nad wzorem, z pomiarem kontrastu
ZW = G.rozeta_svg(bok=300, warstw=5, R=13, r=5, d=7).replace('<svg ', '<svg class="zw-rys" ')

DOK = glowa("Ornament i giloszowanie") + """
.ozdoby{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));
  margin-top:24px}
.oz{margin:0;background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:20px;display:grid;gap:14px}
.oz-pole{background:var(--pow2);border-radius:10px;padding:10px}
.rys{width:100%;height:auto;display:block}
figcaption{display:grid;gap:3px;font-size:12.5px;color:var(--tekst2);line-height:1.45}
figcaption b{font-size:14.5px;color:var(--atrament)}
figcaption .par{font-family:var(--mono);font-size:11px;color:var(--zlotoT)}
figcaption .ram{font-family:var(--mono);font-size:10px;color:var(--tekst3)}
figcaption .gdz{border-top:1px dashed var(--linia);padding-top:6px;margin-top:3px;
  font-size:12px;color:var(--tekst3)}

.wstega-pole{background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:24px;margin-top:22px;overflow:hidden}
.rys-wstega{width:100%;height:44px;display:block}

.zw{position:relative;background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:40px 34px;margin-top:22px;overflow:hidden;min-height:320px;
  display:flex;align-items:center}
/* znak wodny mieści się w polu w całości — ucięty wzór wygląda na pomyłkę składu */
.zw-rys{position:absolute;top:50%;right:6%;width:min(260px,42%);height:auto;aspect-ratio:1;
  transform:translateY(-50%);opacity:.07;pointer-events:none}
.zw-tresc{position:relative}
.zw-tresc .nadt{font-family:var(--mono);font-size:10px;letter-spacing:.16em;text-transform:uppercase;
  color:var(--zlotoT)}
.zw-tresc h4{font-family:var(--display);font-size:24px;font-weight:600;margin:6px 0 10px}
.zw-tresc p{font-size:14px;color:var(--tekst2);max-width:60ch;line-height:1.6}
.zw-tresc .klauzula{font-size:11.5px;color:var(--tekst3);margin-top:18px;padding-top:12px;
  border-top:1px solid var(--linia)}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział V · 5.3 — szkic roboczy</div>
<h1>Ornament i giloszowanie</h1>
<p class="lead">{e(D["dlaczego"])}</p>

<div class="uwaga uwaga--blad"><b>Ostrzeżenie, które wchodzi do księgi razem ze wzorem.</b>
{e(D["ostrzezenie"])}</div>

<section>
<div class="nad">Wzory</div><h2>Trzy rozety, każda z trzech liczb</h2>
<p class="lead">Gilosz powstaje z hipotrochoidy: punktu na kole toczącym się wewnątrz
drugiego koła. Trzy liczby — promień zewnętrzny R, promień wewnętrzny r i odległość
punktu od środka d — wyznaczają rysunek jednoznacznie. To znaczy, że wzór da się odtworzyć
za dziesięć lat bez pliku źródłowego.</p>
<div class="ozdoby">{okazy()}</div>
<div class="uwaga">Liczba ramion nie jest dobierana na oko. Wynika z arytmetyki: R podzielone
przez największy wspólny dzielnik R i r. Dla rozety dokumentu (13 i 5) daje to
{G.ramion(13, 5)} ramion, dla gęstej (17 i 6) — {G.ramion(17, 6)}, dla rzadkiej (9 i 4) —
{G.ramion(9, 4)}.</div>
</section>

<section>
<div class="nad">Wstęga</div><h2>Wzór podłużny nad stopką</h2>
<div class="wstega-pole">{wstega()}</div>
<p class="podpis" style="font-size:12.5px;color:var(--tekst3);margin-top:10px">
Suma dwóch sinusoid o okresach w stosunku złotego podziału, w sześciu przesuniętych fazach.
Rozdziela treść dokumentu od klauzuli informacyjnej — zamiast kreski, która wyglądałaby
jak koniec pisma.</p>
</section>

<section>
<div class="nad">Znak wodny</div><h2>Sześć procent krycia i pomiar kontrastu</h2>
<div class="zw">
  {ZW}
  <div class="zw-tresc">
    <div class="nadt">Wynik analizy · EK-2026/04/0847</div>
    <h4>Roszczenie jest przedawnione</h4>
    <p>Termin trzyletni upłynął w 2019 roku, a pozew wniesiono w 2026. Cesja wierzytelności
    nie przerywa biegu przedawnienia. Rekomendujemy złożenie sprzeciwu w ustawowym terminie
    czternastu dni.</p>
    <div class="klauzula">e-kancelaria.app · opracowanie informacyjne, nie stanowi porady prawnej</div>
  </div>
</div>
<div class="uwaga">Krycie {D["zastosowania"][0]["krycie"]} nie jest wartością dobraną na oko —
wynika z tego samego pomiaru, którym sprawdzamy fotografię w rozdziale 5.1: tekst leżący nad
wzorem musi zachować próg 4,5 : 1 w każdym punkcie. Klauzula w stopce mówi wprost, czym
dokument jest; wzór jej nie zastępuje.</div>
</section>

<section>
<div class="nad">Zastosowania</div><h2>Pięć miejsc i nic poza nimi</h2>
<div class="przewin"><table>
<tr><th>Gdzie</th><th>Wzór</th><th>Wielkość</th><th>Krycie</th><th>Uwaga</th></tr>
{zastosowania()}
</table></div>
</section>

<section>
<div class="nad">Zasady</div><h2>Sześć reguł</h2>
<ol class="zasady">{zasady()}</ol>
<div class="blok-css"><pre>python3 giloszowanie.py        # wytwarza cztery pliki wzoru

# rozeta bierze trzy liczby:
rozeta_svg(R=13, r=5, d=7, warstw=5)     # 13 ramion — znak wodny dokumentu
rozeta_svg(R=17, r=6, d=8, warstw=6)     # 17 ramion — tłoczenie na teczce
rozeta_svg(R=9,  r=4, d=6, warstw=4)     #  9 ramion — pieczęć 24 mm

# liczba ramion wynika z arytmetyki, nie z policzenia na rysunku:
ramion(R, r) == R // gcd(R, r)</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 5.3 — pomiar krycia jak w 5.1, zakaz wchodzenia
w pole ochronne jak w tablicy „Konstrukcja znaku i wielkości minimalne”.</span></div></div>
</section>

</div></body></html>"""

(K / "ornament.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano ornament.html", len(DOK), "znaków")
