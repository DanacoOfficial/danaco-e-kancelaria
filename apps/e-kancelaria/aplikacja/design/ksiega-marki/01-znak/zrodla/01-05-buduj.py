# -*- coding: utf-8 -*-
"""Rozdział I · 1.5 — znak w układzie poziomym z sygnaturą."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent)); sys.path.insert(0, str(K))
from wspolne import glowa, metryczka      # noqa: E402
from znak import sygnet        # noqa: E402
import znak_poziomy as P       # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

U = json.loads((K / "ustalenia.json").read_text(encoding="utf-8"))
WYM = json.loads((K.parent / "konstrukcja" / "wymiary.json").read_text(encoding="utf-8"))
PROD = (K / "logo-poziomy-produkcja.svg").read_text(encoding="utf-8")
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")
WAGA = {"krytyczna": "w-kryt", "poważna": "w-pow"}

def ustalenia():
    return "".join(f"""<div class="ust">
  <div class="ust-glowa"><span class="waga {WAGA[u["waga"]]}">{e(u["waga"])}</span>
    <b>{e(u["co"])}</b></div>
  <code class="ust-pomiar">{e(u["pomiar"])}</code>
  <p class="ust-opis">{e(u["opis"])}</p>
  <p class="ust-nap"><span>naprawa</span>{e(u["naprawa"])}</p>
</div>""" for u in U["ustalenia"])

def zdrowe():
    return "".join(
        f'<tr><td>{e(z["co"])}</td><td class="dobra-t mono">{e(z["wynik"])}</td>'
        f'<td>{e(z["dlaczego"])}</td></tr>' for z in U["zdrowe"])

def prod_svg(w=300):
    return PROD.replace('width="369" height="64"', f'width="{w}" height="{round(w * 64 / 369)}"')

def wariant(t, w=300):
    return P.poziomy(round(w * 64 / P.SZEROKOSC), t)

DOK = glowa("Znak w układzie poziomym") + """
.usterki{display:grid;gap:14px;margin-top:22px}
.ust{background:var(--biel);border:1px solid var(--linia);border-left:3px solid var(--blad);
  border-radius:14px;padding:18px 20px;display:grid;gap:8px}
.ust-glowa{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
.ust-glowa b{font-size:14.5px}
.waga{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;padding:3px 8px;border-radius:999px;
  white-space:nowrap}
.w-kryt{background:rgba(196,57,42,.12);color:#B33324}
.w-pow{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.ust-pomiar{font-size:11px;color:var(--zlotoT);background:var(--pow2);padding:5px 9px;
  border-radius:6px;justify-self:start;max-width:100%;overflow-wrap:anywhere}
.ust-opis{font-size:13.5px;color:var(--tekst2);line-height:1.55;max-width:74ch}
.ust-nap{font-size:13px;color:var(--zielen700);line-height:1.55;max-width:74ch;
  border-top:1px dashed var(--linia);padding-top:8px}
.ust-nap span{font-family:var(--mono);font-size:9px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--zielen600);margin-right:8px}

.por{display:grid;gap:0;margin-top:22px;border:1px solid var(--linia);border-radius:16px;
  overflow:hidden}
.por-w{padding:26px 24px;display:grid;gap:14px}
.por-w svg{max-width:100%;height:auto;display:block}
.por-e{font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase}
.por--prod{background:var(--krem)} .por--prod .por-e{color:var(--blad)}
.por--jasny{background:var(--krem);border-top:1px solid var(--linia)}
.por--jasny .por-e{color:var(--zielen700)}
.por--ciemny{background:var(--atrament)} .por--ciemny .por-e{color:#7CC29A}
.por-uw{font-size:12.5px;color:var(--tekst2)}
.por--ciemny .por-uw{color:rgba(243,241,235,.7)}

.wym{background:var(--biel);border:1px solid var(--linia);border-radius:16px;padding:26px 24px;
  margin-top:22px;overflow-x:auto}
.wym-r{min-width:520px}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział I · 1.5 — szkic roboczy</div>
<h1>Znak w układzie poziomym</h1>
<p class="lead">Znak poziomy istnieje w produkcji jako jeden plik używany w pasku każdej strony.
Pomiar pokazuje dwie rzeczy naraz: <b>plik niesie kafel</b>, który decyzja właściciela wycofała,
a <b>sygnatura słowna nie przechodzi progu kontrastu na podłożach jasnych</b> — bo ten sam plik
jest używany na ciemnym pasku i na jasnej stronie.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Sygnatura na kremie</div>
    <div class="liczba zla">2,57</div>
    <p>Do jedności. Zieleń 400 przy wymaganych 4,5 : 1 dla tekstu.</p></div>
  <div class="karta"><div class="glowa">Końcówka .app na kremie</div>
    <div class="liczba zla">2,86</div>
    <p>Złoto 500 — ta sama wartość, która zdecydowała o wycofaniu kafla w tablicy „Konstrukcja znaku i wielkości minimalne”.</p></div>
  <div class="karta"><div class="glowa">Odstęp w propozycji</div>
    <div class="liczba">{P.ODSTEP}</div>
    <p>Jednostki — dwa marginesy wewnętrzne znaku. Liczba wyprowadzona, nie dobrana.</p></div>
  <div class="karta"><div class="glowa">Wariantów</div><div class="liczba">4</div>
    <p>Jasny, ciemny i dwa jednobarwne. Wszystkie z jednej funkcji.</p></div>
</div>

<section>
<div class="nad">Porównanie</div><h2>Produkcja i propozycja</h2>
<div class="por">
  <div class="por-w por--prod">
    <div class="por-e">produkcja — kafel wbudowany w rysunek</div>
    {prod_svg(300)}
    <div class="por-uw">Sygnet siedzi na atramentowym kaflu, więc na jasnej stronie kafel jest
    jedynym ciemnym prostokątem w całym pasku. Sygnatura obok — zieleń 400 na kremie, 2,57 : 1.</div>
  </div>
  <div class="por-w por--jasny">
    <div class="por-e">propozycja — wariant jasny</div>
    {wariant("jasne", 300)}
    <div class="por-uw">Bez kafla. Sygnet w złocie 700 i zieleni 700, sygnatura w zieleni 700
    (8,67 : 1), końcówka w złocie 700 (4,20 : 1).</div>
  </div>
  <div class="por-w por--ciemny">
    <div class="por-e">propozycja — wariant ciemny</div>
    {wariant("ciemne", 300)}
    <div class="por-uw">Na atramencie kafel jest zbędny z definicji. Sygnatura w kremie
    (15,22 : 1), końcówka w złocie 500 (5,31 : 1).</div>
  </div>
</div>
</section>

<section>
<div class="nad">Ustalenia</div><h2>Trzy rzeczy do zmiany</h2>
<div class="usterki">{ustalenia()}</div>
</section>

<section>
<div class="nad">Złożenie</div><h2>Skąd bierze się odstęp</h2>
<div class="wym"><div class="wym-r">
  <svg viewBox="0 0 380 96" class="rys" role="img"
    aria-label="Złożenie poziome: sygnet, odstęp {P.ODSTEP} jednostki, sygnatura słowna">
    <g transform="translate(0,10)">{wariant("jasne", 340).split(">", 1)[1].rsplit("</svg>", 1)[0]}</g>
    <path d="M{P.ZNAK_PRAWA} 84 H{P.NOWY_PRZESUN}" stroke="#C4392A" stroke-width="1"/>
    <path d="M{P.ZNAK_PRAWA} 80 V88 M{P.NOWY_PRZESUN} 80 V88" stroke="#C4392A" stroke-width="1"/>
    <text x="{(P.ZNAK_PRAWA + P.NOWY_PRZESUN) / 2}" y="76" text-anchor="middle"
      font-family="JetBrains Mono, monospace" font-size="9" fill="#C4392A">{P.ODSTEP}</text>
    <path d="M{P.ZNAK_LEWA} 92 H{P.ZNAK_PRAWA}" stroke="#5F7168" stroke-width=".8"/>
    <path d="M{P.ZNAK_LEWA} 89 V95 M{P.ZNAK_PRAWA} 89 V95" stroke="#5F7168" stroke-width=".8"/>
    <text x="{(P.ZNAK_LEWA + P.ZNAK_PRAWA) / 2}" y="86" text-anchor="middle"
      font-family="JetBrains Mono, monospace" font-size="8" fill="#5F7168">50,20</text>
  </svg>
</div></div>
<div class="uwaga"><b>Odstęp równa się dwóm marginesom wewnętrznym znaku.</b>
Margines wewnętrzny wynosi {WYM["margines_wewnetrzny"]["lewy"]} jednostki — to odległość
od zewnętrznej krawędzi obrysu do skrajnej litery w sygnecie. Podwojona daje {P.ODSTEP}.
Ta sama liczba wyznacza pole ochronne w tablicy „Konstrukcja znaku i wielkości minimalne”, więc złożenie poziome i pole ochronne
mówią jednym językiem: <b>odstęp obok znaku to dwa razy odstęp w jego środku</b>.
Wersja produkcyjna ma w tym miejscu 22,31 jednostki, czyli o dwa procent więcej — różnica
jest niewidoczna, ale liczba nie ma uzasadnienia.</div>
</section>

<section>
<div class="nad">Co już działa</div><h2>Trzy rzeczy bez zmian</h2>
<div class="przewin"><table>
<tr><th>Co sprawdzono</th><th>Wynik</th><th>Dlaczego</th></tr>
{zdrowe()}
</table></div>
</section>

<section>
<div class="nad">Wytwarzanie</div><h2>Jedna funkcja, cztery pliki</h2>
<div class="blok-css"><pre>python3 znak_poziomy.py        # cztery warianty złożenia poziomego

poziomy(wysokosc=32, tlo="jasne")    # pasek nawigacji na jasnym tle
poziomy(wysokosc=32, tlo="ciemne")   # pasek nawigacji na atramencie
poziomy(wysokosc=64, tlo="mono-czarny")

# odstęp nie jest stałą wpisaną w plik:
ODSTEP = MARGINES_WEWN * 2 == {P.ODSTEP}     # {WYM["margines_wewnetrzny"]["lewy"]} × 2
SZEROKOSC pola = {P.SZEROKOSC} jednostki przy wysokości 64</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 1.5 — margines wewnętrzny z tablicy „Konstrukcja znaku i wielkości minimalne”,
barwy z pomiaru w tablicy „Skala barw i pomiar kontrastu”, zakaz kafla z rejestru, wpis 1.</span></div></div>
</section>

{metryczka(U, "poziomy/ustalenia.json")}
</div></body></html>"""

(K / "znak-poziomy.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano znak-poziomy.html", len(DOK), "znaków")
