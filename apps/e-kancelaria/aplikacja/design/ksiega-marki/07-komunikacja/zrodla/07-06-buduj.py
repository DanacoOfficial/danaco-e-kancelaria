# -*- coding: utf-8 -*-
"""Rozdział VII · 7.6 — media społecznościowe."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent)); sys.path.insert(0, str(K))
from wspolne import glowa, metryczka  # noqa: E402
from znak import sygnet     # noqa: E402
import generuj as G         # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

U = json.loads((K / "ustalenia.json").read_text(encoding="utf-8"))
D = json.loads((K / "karty.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")
WAGA = {"poważna": "w-pow", "średnia": "w-sr"}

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

def strony():
    return "".join(
        f'<tr><td class="mono">{e(s["adres"])}</td>'
        f'<td class="mono {"zle" if s["tytul_znakow"] > 60 else ""}">{s["tytul_znakow"]}</td>'
        f'<td class="mono {"zle" if not s["og_obraz"] else ""}">'
        f'{e(s["og_obraz"] or "brak")}</td>'
        f'<td class="mono {"dobra-t" if s["obraz_alt"] else "zle"}">'
        f'{"jest" if s["obraz_alt"] else "brak"}</td></tr>' for s in U["strony"])

def formaty():
    return "".join(
        f'<tr><td><b>{e(f["nazwa"])}</b></td><td class="mono">{f["szer"]} × {f["wys"]}</td>'
        f'<td>{e(f["gdzie"])}</td></tr>' for f in D["formaty"])

def rodzaje():
    return "".join(
        f'<tr><td><b>{e(r["nazwa"])}</b></td><td>{e(r["opis"])}</td></tr>' for r in D["rodzaje"])

def karty(szer=480):
    wys = round(szer * 630 / 1200)
    return "".join(
        f'<div class="kk"><div class="kk-e">{e(k["rodzaj"])}</div>'
        f'{G.karta(k, szer, wys)}</div>' for k in D["karty"])

DOK = glowa("Media społecznościowe") + """
.usterki{display:grid;gap:14px;margin-top:22px}
.ust{background:var(--biel);border:1px solid var(--linia);border-left:3px solid var(--blad);
  border-radius:14px;padding:18px 20px;display:grid;gap:8px}
.ust-glowa{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
.ust-glowa b{font-size:14.5px}
.waga{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;padding:3px 8px;
  border-radius:999px;white-space:nowrap}
.w-pow{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.w-sr{background:var(--pow2);color:var(--tekst2);border:1px solid var(--linia2)}
.ust-pomiar{font-size:11px;color:var(--zlotoT);background:var(--pow2);padding:5px 9px;
  border-radius:6px;justify-self:start;max-width:100%;overflow-wrap:anywhere}
.ust-opis{font-size:13.5px;color:var(--tekst2);line-height:1.55;max-width:74ch}
.ust-nap{font-size:13px;color:var(--zielen700);line-height:1.55;max-width:74ch;
  border-top:1px dashed var(--linia);padding-top:8px}
.ust-nap span{font-family:var(--mono);font-size:9px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--zielen600);margin-right:8px}

/* karty pokazujemy w ich własnej wielkości, w pojemniku przewijanym:
   zmniejszona karta kłamałaby o stopniu pisma, a stopień jest tu całą treścią rozdziału */
.karty-okno{overflow-x:auto;margin-top:24px;padding-bottom:6px}
.karty-siatka{display:flex;gap:22px;width:max-content}
.kk{display:grid;gap:10px;flex:none}
.kk-e{font-family:var(--mono);font-size:9.5px;letter-spacing:.13em;text-transform:uppercase;
  color:var(--tekst3)}
.kk .karta{border-radius:10px}
.obraz-prod{width:100%;max-width:560px;height:auto;display:block;border-radius:10px;
  border:1px solid var(--linia)}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział VII · 7.6 — szkic roboczy</div>
<h1>Media społecznościowe</h1>
<p class="lead">Serwis ma dobrze ustawione znaczniki udostępniania: rodzaj karty, język,
zadeklarowane wymiary, opis alternatywny obrazu. Ma jednak <b>jeden obraz na cały serwis</b> —
a strona z przykładem analizy, jedna z mocniejszych, nie ma go wcale.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Obrazów udostępnienia</div><div class="liczba zla">1</div>
    <p>Ten sam plik na trzech z czterech zbadanych stron. Czwarta nie wskazuje żadnego.</p></div>
  <div class="karta"><div class="glowa">Najdłuższy tytuł</div><div class="liczba zla">78</div>
    <p>Znaków przy około 60 mieszczących się w podglądzie. Utnie się w połowie nazwy własnej.</p></div>
  <div class="karta"><div class="glowa">Rodzajów kart</div><div class="liczba">{len(D["rodzaje"])}</div>
    <p>Karta strony, karta tezy i karta liczby. Wszystkie z jednego skryptu.</p></div>
  <div class="karta"><div class="glowa">Stopień w podglądzie</div><div class="liczba">19</div>
    <p>Pikseli — tyle zostaje z tytułu 72 px, gdy karta 1200 px wyświetla się na 320 px.</p></div>
</div>

<section>
<div class="nad">Stan zastany</div><h2>Jeden obraz, cztery strony</h2>
<img class="obraz-prod" src="og-image-produkcja.png" width="1200" height="630"
  alt="Obraz udostępnienia serwisu: znak bez kafla i sygnatura słowna na tle atramentowym">
<p class="podpis" style="font-size:12.5px;color:var(--tekst3);margin-top:10px">
{e(U["obraz"]["opis"])} Wart odnotowania szczegół: <b>znak na tym obrazie jest bez kafla</b> —
inaczej niż w pliku logo-poziomy.svg, który kafel niesie (rozdział 1.5).</p>
<div class="przewin"><table>
<tr><th>Strona</th><th>Znaków w tytule</th><th>Obraz udostępnienia</th><th>Opis obrazu</th></tr>
{strony()}
</table></div>
</section>

<section>
<div class="nad">Ustalenia</div><h2>Trzy rzeczy do zmiany</h2>
<div class="usterki">{ustalenia()}</div>
</section>

<section>
<div class="nad">Propozycja</div><h2>Trzy rodzaje karty, jeden skrypt</h2>
<p class="lead">Karty poniżej renderują się z pliku danych — ten sam kod wytwarza obraz dla
każdej strony serwisu. Zmiana tytułu strony zmienia obraz udostępnienia bez pracy grafika.</p>
<div class="karty-okno"><div class="karty-siatka">{karty()}</div></div>
<div class="przewin"><table>
<tr><th>Rodzaj</th><th>Kiedy</th></tr>
{rodzaje()}
</table></div>
</section>

<section>
<div class="nad">Formaty</div><h2>Trzy wielkości</h2>
<div class="przewin"><table>
<tr><th>Format</th><th>Wymiary</th><th>Gdzie</th></tr>
{formaty()}
</table></div>
</section>

<section>
<div class="nad">Kontrola wytwarzania</div><h2>Krój, który się nie wczytał, zatrzymuje wydanie</h2>
<p class="lead">Obraz wytwarzany automatycznie ma jedną groźną właściwość: jeśli krój się nie
wczyta, plik wyjdzie z pismem zapasowym i nikt tego nie zauważy aż do publikacji. Skrypt
wytwarzający sprawdza to przed zapisem i przerywa.</p>
<div class="uwaga uwaga--blad"><b>Sprawdzenie kroju nie może polegać na
<code>document.fonts.check</code>.</b> To wywołanie zwraca prawdę także wtedy, gdy arkusz krojów
w ogóle się nie wczytał — sam sprawdziłem: karty wyszły z pismem zapasowym, a kontrola
przepuściła je bez słowa. Wiarygodny sprawdzian mierzy szerokość napisu w kroju docelowym
i w zapasowym: równe szerokości znaczą, że krój nie działa.<br><br>
Uwaga porządkowa do rozdziału 3.2: tam <code>document.fonts.check</code> zwracał
<b>fałsz</b> dla wagi 600 i to ustalenie pozostaje w mocy. Zawodna jest odpowiedź twierdząca,
nie przecząca.</div>
<div class="blok-css"><pre>node wytworz.cjs        # wytwarza karty; przerywa, gdy krój nie działa

const zmierz = (rodzina, zapas) => {{
  const c = document.createElement('canvas').getContext('2d');
  const probka = 'Handgloves 0123456789 ĄĆĘŁŃÓŚŹŻ';
  c.font = `600 64px ${{zapas}}`;              const a = c.measureText(probka).width;
  c.font = `600 64px "${{rodzina}}", ${{zapas}}`; const b = c.measureText(probka).width;
  return Math.abs(a - b) &gt; 0.5;              // różna szerokość = krój działa
}};</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 7.6 — znak z rozdziału 1.5, brzmienie kart
jak w komunikacji z 7.3, podstawy prawne z treści produktu.</span></div></div>
</section>

<section>
<div class="nad">Co już działa</div><h2>Cztery rzeczy bez zmian</h2>
<div class="przewin"><table>
<tr><th>Co sprawdzono</th><th>Wynik</th><th>Dlaczego</th></tr>
{zdrowe()}
</table></div>
</section>

<section>
<div class="nad">Zasady</div><h2>Siedem reguł</h2>
<ol class="zasady">{"".join(f"<li>{e(z)}</li>" for z in D["zasady"])}</ol>
</section>

{metryczka(U, "spolecznosci/ustalenia.json")}
</div></body></html>"""

(K / "spolecznosci.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano spolecznosci.html", len(DOK), "znaków")
