# -*- coding: utf-8 -*-
"""Rozdział VI · 6.4 — wizytówka, koperta i teczka.
Rysunki nośników wykreślane w milimetrach, w skali podanej pod każdym."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa      # noqa: E402
from znak import sygnet        # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

N = json.loads((K / "nosniki.json").read_text(encoding="utf-8"))
WYM = json.loads((K.parent / "konstrukcja" / "wymiary.json").read_text(encoding="utf-8"))
e = html.escape
SPAD, BEZP = N["spad"], N["strefa_bezpieczna"]
ZNAK_C = sygnet(26, "ciemne", "flex:none")

def minima_druku():
    return "".join(
        f'<tr><td>{e(m["zastosowanie"])}</td><td class="mono">{m["wielkosc"]:g} mm</td>'
        f'<td class="mono">{m["obrys"]:g} mm</td><td>{e(m["uwaga"])}</td></tr>'
        for m in WYM["minima"] if m["jednostka"] == "mm")

def rysunek(n, skala):
    """Nośnik z zaznaczonym spadem i strefą bezpieczną. Wymiary w milimetrach × skala."""
    sz, wy = n["szer"], n["wys"]
    ciemny = "atramentowym" in n["uszlachetnienie"] or "ciemnym" in n["uszlachetnienie"]
    tlo = "var(--atrament)" if ciemny else "var(--biel)"
    znak = sygnet(round(n["znak_mm"] * skala * 3.7795), "ciemne" if ciemny else "jasne")
    return f"""<figure class="nos">
  <div class="nos-okno"><div class="nos-scena" style="--sz:{sz}; --wy:{wy}; --sk:{skala}; --spad:{SPAD}">
    <div class="nos-spad"></div>
    <div class="nos-arkusz" style="background:{tlo}">
      <div class="nos-bezp"></div>
      <div class="nos-znak">{znak}</div>
    </div>
  </div></div>
  <figcaption>
    <b>{e(n["nazwa"])}</b>
    <span class="wym">{sz} × {wy} mm{" · pionowa" if n["orientacja"] == "pionowa" else ""}</span>
    <span class="pap">{e(n["papier"])}</span>
    <span class="usz">{e(n["uszlachetnienie"])}</span>
    <span class="zn">znak {n["znak_mm"]} mm · spad {SPAD} mm · strefa {BEZP} mm
      · skala 1 : {1 / skala:.1f}</span>
    <span class="uw">{e(n["uwaga"])}</span>
  </figcaption>
</figure>"""

def wizytowka_odwrocie():
    w = N["wizytowka"]["odwrocie"]
    return "".join(
        f'<tr><td>{e(x["rola"])}</td><td class="mono">{x["stopien"]} pt</td>'
        f'<td class="mono">{x["waga"]}</td><td class="mono">{e(x["krój"])}</td></tr>' for x in w)

def zasady():
    return "".join(f"<li>{e(z)}</li>" for z in N["zasady"])

# skale dobrane tak, żeby rysunki mieściły się w kolumnie treści
# Jedna skala dla wszystkich nośników — inaczej rysunki kłamią o proporcjach.
# Wizytówka obok koperty C4 ma wyglądać na trzy i pół raza mniejszą, bo taka jest.
SKALA = 0.30

def nosniki():
    return "".join(rysunek(n, SKALA) for n in N["nosniki"])

DOK = glowa("Wizytówka, koperta i teczka") + """
/* rysunki nośników — 1 mm = var(--sk) razy jednostka mm przeglądarki */
.nosniki{display:grid;gap:26px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));
  margin-top:24px}
.nos{margin:0;background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:22px;display:grid;gap:16px;justify-items:start}
.nos-okno{overflow-x:auto;max-width:100%}
/* pole rysunku obejmuje spad; arkusz po obcięciu leży w środku, więc nic nie wystaje */
.nos-scena{position:relative;flex:none;
  width:calc((var(--sz) + 2 * var(--spad)) * var(--sk) * 1mm);
  height:calc((var(--wy) + 2 * var(--spad)) * var(--sk) * 1mm)}
.nos-spad{position:absolute;inset:0;border:1px dashed var(--blad);border-radius:2px;opacity:.55}
.nos-arkusz{position:absolute;inset:calc(var(--spad) * var(--sk) * 1mm);
  border:1px solid var(--linia2);border-radius:2px;overflow:hidden}
.nos-bezp{position:absolute;inset:calc(5 * var(--sk) * 1mm);
  border:1px dashed var(--zielen600);opacity:.45}
.nos-znak{position:absolute;
  left:calc(5 * var(--sk) * 1mm + 3 * var(--sk) * 1mm);
  top:calc(5 * var(--sk) * 1mm + 3 * var(--sk) * 1mm);
  line-height:0}
.nos-znak svg{display:block;width:auto;height:auto}
figcaption{display:grid;gap:3px;font-size:12.5px;color:var(--tekst2);line-height:1.45}
figcaption b{font-size:14.5px;color:var(--atrament)}
figcaption .wym{font-family:var(--mono);font-size:11.5px;color:var(--zlotoT)}
figcaption .zn{font-family:var(--mono);font-size:10.5px;color:var(--tekst3)}
figcaption .uw{border-top:1px dashed var(--linia);padding-top:6px;margin-top:3px;
  font-size:12px;color:var(--tekst3)}
.legenda3{display:flex;flex-wrap:wrap;gap:18px;margin-top:16px;font-size:12.5px;color:var(--tekst2)}
.legenda3 i{display:inline-block;width:22px;border-top:1px dashed;margin-right:7px;vertical-align:4px}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział VI · 6.4 — szkic roboczy</div>
<h1>Wizytówka, koperta i teczka</h1>
<p class="lead">{e(N["zasada"])}</p>

<div class="karty">
  <div class="karta"><div class="glowa">Nośników</div><div class="liczba">{len(N["nosniki"])}</div>
    <p>Pięć formatów, jedna siatka i jeden zestaw reguł odległości od krawędzi.</p></div>
  <div class="karta"><div class="glowa">Spad</div><div class="liczba">{SPAD}</div>
    <p>Milimetry poza formatem po obcięciu. Tło sięga tu zawsze, znak nigdy.</p></div>
  <div class="karta"><div class="glowa">Strefa bezpieczna</div><div class="liczba">{BEZP}</div>
    <p>Milimetry od krawędzi po obcięciu. Wewnątrz stoi wszystko, co ma być przeczytane.</p></div>
  <div class="karta"><div class="glowa">Najmniejszy znak</div>
    <div class="liczba">{min(n["znak_mm"] for n in N["nosniki"])}</div>
    <p>Milimetry — na kopercie DL. Przy druku offsetowym granica to
    {[m for m in WYM["minima"] if m["jednostka"] == "mm"][0]["wielkosc"]:g} mm.</p></div>
</div>

<div class="legenda3">
  <span><i style="border-color:var(--blad)"></i>spad — tło sięga tu zawsze</span>
  <span><i style="border-color:var(--linia2);border-top-style:solid"></i>format po obcięciu</span>
  <span><i style="border-color:var(--zielen600)"></i>strefa bezpieczna — treść nie wychodzi poza nią</span>
</div>

<section>
<div class="nad">Nośniki</div><h2>Pięć formatów w skali</h2>
<p class="lead">Rysunki wykreślone są w milimetrach: przeglądarka zna jednostkę mm, więc
proporcje i odległości od krawędzi zgadzają się z tym, co pójdzie do drukarni.</p>
<div class="nosniki">{nosniki()}</div>
</section>

<section>
<div class="nad">Wielkości minimalne</div><h2>Skąd biorą się liczby przy znaku</h2>
<p class="lead">Te wartości nie są przyjęte — wynikają z pomiaru obrysu znaku w tablicy „Konstrukcja znaku i wielkości minimalne”.
Obrys stanowi {WYM["udzial_obrysu"]} % szerokości znaku, więc każda technika druku wyznacza
własne minimum.</p>
<div class="przewin"><table>
<tr><th>Technika</th><th>Wielkość znaku</th><th>Obrys</th><th>Skąd ta liczba</th></tr>
{minima_druku()}
</table></div>
<div class="uwaga">Tłoczenie bezbarwne na wizytówce wymaga 12 mm. Przy 90 mm szerokości nośnika
znak zajmuje więc {12 / 90 * 100:.0f} % szerokości — i to jest powód, dla którego wizytówka
nie ma na licu nic poza znakiem. Zmniejszenie znaku poniżej 12 mm oznacza zmianę techniki,
nie zmianę projektu.</div>
</section>

<section>
<div class="nad">Wizytówka</div><h2>Odwrocie — pięć wierszy i nic więcej</h2>
<div class="przewin"><table>
<tr><th>Wiersz</th><th>Stopień</th><th>Waga</th><th>Krój</th></tr>
{wizytowka_odwrocie()}
</table></div>
<div class="uwaga">Stopnie podane w punktach typograficznych, bo to nośnik drukowany.
Adres elektroniczny i telefon idą krojem jednoelementowym — to dane do przepisania,
nie tekst do czytania. Cyfry tabelaryczne sprawiają, że numer telefonu ma stałą szerokość
niezależnie od cyfr.</div>
</section>

<section>
<div class="nad">Zasady</div><h2>Sześć reguł</h2>
<ol class="zasady">{zasady()}</ol>
<div class="blok-css"><pre>/* nośnik rysowany w milimetrach — te same liczby idą do drukarni */
.nos-scena {{ width: calc(var(--sz) * var(--sk) * 1mm);
              height: calc(var(--wy) * var(--sk) * 1mm); }}
.nos-spad  {{ inset: calc(-{SPAD} * var(--sk) * 1mm); }}
.nos-bezp  {{ inset: calc({BEZP} * var(--sk) * 1mm); }}

# wielkości znaku pochodzą z pomiaru, nie z proporcji nośnika:
# udział obrysu w szerokości znaku      {WYM["udzial_obrysu"]} %
# minimum offsetowe                     {[m for m in WYM["minima"] if m["jednostka"] == "mm"][0]["wielkosc"]:g} mm
# minimum dla tłoczenia                 12 mm
# minimum dla haftu                     20 mm</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 6.4 — korzysta z pomiaru znaku z tablicy „Konstrukcja znaku i wielkości minimalne”
i z papieru firmowego z rozdziału 6.1.</span></div></div>
</section>

</div></body></html>"""

(K / "identyfikacja.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano identyfikacja.html", len(DOK), "znaków")
