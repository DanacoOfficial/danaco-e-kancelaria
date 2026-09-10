# -*- coding: utf-8 -*-
"""Rozdział IV · 4.11 — tabele danych i lista spraw."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa, metryczka  # noqa: E402
from znak import sygnet     # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

W = json.loads((K / "wzorce.json").read_text(encoding="utf-8"))
U = json.loads((K / "ustalenia.json").read_text(encoding="utf-8"))
e = html.escape
T = U["tabela"]
ZNAK_C = sygnet(26, "ciemne", "flex:none")
PUSTYCH = 84

ZNACZNIK = ('<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
            '<path d="M4 10.5 8 14.5 16 6"/></svg>')
KRZYZYK = ('<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" '
           'stroke-linecap="round" aria-hidden="true"><path d="M6 6l8 8M14 6l-8 8"/></svg>')

def krytyczne():
    return "".join(f"""<div class="ust">
  <div class="ust-glowa"><span class="waga">krytyczna</span><b>{e(u["co"])}</b></div>
  <code class="ust-pomiar">{e(u["pomiar"])}</code>
  <p class="ust-opis">{e(u["opis"])}</p>
  <p class="ust-nap"><span>naprawa</span>{e(u["naprawa"])}</p>
</div>""" for u in U["krytyczne"])

def powazne():
    return "".join(
        f'<tr><td><b>{e(p["co"])}</b></td><td class="mono maly">{e(p["pomiar"])}</td>'
        f'<td>{e(p["opis"])}</td></tr>' for p in U["powazne"])

def zdrowe():
    return "".join(
        f'<tr><td>{e(z["co"])}</td><td class="dobra-t mono">{e(z["wynik"])}</td>'
        f'<td>{e(z["dlaczego"])}</td></tr>' for z in U["zdrowe"])

def gestosc():
    return "".join(
        f'<tr><td><b>{e(g["nazwa"])}</b></td><td class="mono">{g["wiersz"]} px</td>'
        f'<td class="mono">{g["pismo"]} px</td><td class="mono">{g["wnetrze"]} px</td>'
        f'<td>{e(g["gdzie"])}</td></tr>' for g in W["gestosc"])

def wyrownanie():
    return "".join(
        f'<tr><td><b>{e(w["rodzaj"])}</b></td><td class="mono">{e(w["jak"])}</td>'
        f'<td>{e(w["dlaczego"])}</td></tr>' for w in W["wyrownanie"])

def puste():
    znaki = {"krzyżyk": f'<span class="ikn ikn--nie">{KRZYZYK}</span>',
             "znacznik": f'<span class="ikn ikn--tak">{ZNACZNIK}</span>'}

    def znak(p):
        return znaki.get(p["znak"], f'<span class="zn-txt">{e(p["znak"])}</span>')

    return "".join(
        f'<tr><td><b>{e(p["stan"])}</b></td>'
        f'<td class="srodek">{znak(p)}</td>'
        f'<td class="mono">{e(p["tekst_dla_czytnika"])}</td><td>{e(p["kiedy"])}</td></tr>'
        for p in W["puste"])

def przewijanie():
    return "".join(
        f'<tr><td class="mono">{e(p["szerokosc"])}</td><td>{e(p["zachowanie"])}</td>'
        f'<td>{e(p["kolumna"])}</td></tr>' for p in W["przewijanie"])

# ── okaz tabeli zbudowanej według wzorca ──────────────────────────────────────
PAKIETY = [("Demo", "0"), ("Basic", "99"), ("Standard", "179"), ("Pro", "249")]
FUNKCJE = [
    ("Analiza sytuacji prawnej", [1, 1, 1, 1]),
    ("Gotowe pismo procesowe", [0, 1, 1, 1]),
    ("Podstawy prawne z sygnaturami", [0, 1, 1, 1]),
    ("Konsultacja z prawnikiem", [0, 0, 1, 1]),
    ("Termin realizacji", ["—", "48 h", "24 h", "12 h"]),
    ("Dokumentów w pakiecie", ["1", "1", "3", "10"]),
]

def okaz_tabeli():
    glowy = "".join(
        f'<th scope="col"><span class="pk">{e(n)}</span>'
        f'<span class="pc">{e(c)} zł</span></th>' for n, c in PAKIETY)
    wiersze = ""
    for nazwa, war in FUNKCJE:
        kom = ""
        for w in war:
            if w == 1:
                kom += (f'<td class="srodek"><span class="ikn ikn--tak">{ZNACZNIK}</span>'
                        f'<span class="dla-czytnika">jest</span></td>')
            elif w == 0:
                kom += (f'<td class="srodek"><span class="ikn ikn--nie">{KRZYZYK}</span>'
                        f'<span class="dla-czytnika">nie ma</span></td>')
            elif w == "—":
                kom += '<td class="srodek pusto">—<span class="dla-czytnika">brak danych</span></td>'
            else:
                kom += f'<td class="liczba">{e(w)}</td>'
        wiersze += f'<tr><th scope="row">{e(nazwa)}</th>{kom}</tr>'
    return f"""<div class="tab-okno"><table class="tab-okaz">
  <caption>Porównanie pakietów — zakres i termin realizacji</caption>
  <thead><tr><th scope="col" class="rog">Funkcja</th>{glowy}</tr></thead>
  <tbody>{wiersze}</tbody>
</table></div>"""

DOK = glowa("Tabele danych i lista spraw") + """
.maly{font-size:11px}
.srodek{text-align:center}
.liczba{text-align:right;font-variant-numeric:tabular-nums;font-family:var(--mono);font-size:13px}
.pusto{color:var(--tekst3)}
.dla-czytnika{position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;
  clip-path:inset(50%);white-space:nowrap}
.ikn{display:inline-flex;width:20px;height:20px}
.ikn svg{width:100%;height:100%}
.ikn--tak{color:var(--zielen600)}
.ikn--nie{color:var(--grafika)}   /* 3,45 : 1 — znacznik niosący znaczenie, WCAG 1.4.11 */
.zn-txt{font-family:var(--mono);font-size:14px;color:var(--tekst3)}

/* ── okaz tabeli ──────────────────────────────────────────────── */
.tab-okno{margin-top:22px;border:1px solid var(--linia);border-radius:16px;overflow-x:auto;
  background:var(--biel)}
.tab-okaz{border-collapse:separate;border-spacing:0;width:100%;min-width:560px;margin:0;
  font-size:14px;background:transparent}
.tab-okaz caption{caption-side:top;text-align:left;padding:18px 20px 12px;
  font-family:var(--mono);font-size:10px;letter-spacing:.13em;text-transform:uppercase;
  color:var(--tekst3)}
.tab-okaz th,.tab-okaz td{padding:0 14px;height:48px;border-bottom:1px solid var(--linia);
  vertical-align:middle;text-align:left;position:relative}
.tab-okaz thead th{background:var(--pow2);font-family:var(--ui);font-weight:600;font-size:13px;
  letter-spacing:0;text-transform:none;color:var(--atrament);height:56px;white-space:nowrap;
  text-align:center;border-bottom:2px solid var(--linia2)}
.tab-okaz thead th.rog{text-align:left}
.tab-okaz tbody th{font-weight:400;font-family:var(--ui);font-size:14px;
  position:sticky;left:0;background:var(--biel);z-index:1;
  box-shadow:1px 0 0 var(--linia);min-width:200px;text-transform:none;letter-spacing:0;
  color:var(--atrament)}
.tab-okaz tbody tr:nth-child(even) th{background:var(--pow2)}
.tab-okaz tbody tr:nth-child(even) td{background:var(--pow2)}
.tab-okaz tbody tr:last-child th,.tab-okaz tbody tr:last-child td{border-bottom:0}
.pk{display:block;font-size:13px}
.pc{display:block;font-family:var(--mono);font-size:11px;color:var(--zlotoT);
  font-variant-numeric:tabular-nums;margin-top:2px}

/* ── usterki ──────────────────────────────────────────────────── */
.usterki{display:grid;gap:14px;margin-top:22px}
.ust{background:var(--biel);border:1px solid var(--linia);border-left:3px solid var(--blad);
  border-radius:14px;padding:18px 20px;display:grid;gap:8px}
.ust-glowa{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
.ust-glowa b{font-size:14.5px}
.waga{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;padding:3px 8px;
  border-radius:999px;background:rgba(196,57,42,.12);color:#B33324;white-space:nowrap}
.ust-pomiar{font-size:11px;color:var(--zlotoT);background:var(--pow2);padding:5px 9px;
  border-radius:6px;justify-self:start;max-width:100%;overflow-wrap:anywhere}
.ust-opis{font-size:13.5px;color:var(--tekst2);line-height:1.55;max-width:74ch}
.ust-nap{font-size:13px;color:var(--zielen700);line-height:1.55;max-width:74ch;
  border-top:1px dashed var(--linia);padding-top:8px}
.ust-nap span{font-family:var(--mono);font-size:9px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--zielen600);margin-right:8px}

/* ── słupek pustych komórek ───────────────────────────────────── */
.pusto-wykres{margin-top:22px;background:var(--biel);border:1px solid var(--linia);
  border-radius:16px;padding:24px}
.pw-tor{display:flex;height:34px;border-radius:6px;overflow:hidden;border:1px solid var(--linia2)}
.pw-tor span{display:block;height:100%}
.pw-a{background:var(--blad);opacity:.85}
.pw-b{background:var(--zielen600)}
.pw-l{display:flex;gap:20px;flex-wrap:wrap;margin-top:12px;font-size:12.5px;color:var(--tekst2)}
.pw-l i{width:14px;height:14px;border-radius:3px;display:inline-block;margin-right:7px;
  vertical-align:-2px}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział IV · 4.11 — szkic roboczy</div>
<h1>Tabele danych</h1>
<p class="lead">Tabela porównania pakietów na stronie cennika ma {T["kolumn"]} kolumn i
{T["wierszy"]} wierszy, czyli {T["komorek"]} komórek. <b>{PUSTYCH} z nich nie mówi nic
osobie korzystającej z czytnika ekranu</b> — bo znaczniki są rysunkami oznaczonymi jako
ozdobne, a komórki „nie ma” są po prostu puste. To strona, na której klient decyduje,
za co zapłaci.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Komórek w tabeli</div><div class="liczba">{T["komorek"]}</div>
    <p>{T["kolumn"]} kolumn na {T["wierszy"]} wierszy. Największa tabela w serwisie.</p></div>
  <div class="karta"><div class="glowa">Pustych dla czytnika</div>
    <div class="liczba zla">{PUSTYCH}</div>
    <p>Ponad połowa. 42 znaczniki mają <code>aria-hidden="true"</code>, 42 komórki „nie ma”
    są puste.</p></div>
  <div class="karta"><div class="glowa">Nagłówków z zakresem</div><div class="liczba zla">0</div>
    <p>Na 7. Bez <code>scope</code> czytnik nie wiąże komórki z nagłówkiem kolumny.</p></div>
  <div class="karta"><div class="glowa">Przewijanie w bok</div>
    <div class="liczba zla">{T["szerokosc"] - T["pojemnik"]}</div>
    <p>Pikseli poza pojemnikiem na rzutni {T["rzutnia"]} px — a pierwsza kolumna nie jest
    przyklejona, więc znika razem z nazwą funkcji.</p></div>
</div>

<div class="pusto-wykres">
  <div class="pw-tor">
    <span class="pw-a" style="width:{PUSTYCH / T["komorek"] * 100:.1f}%"></span>
    <span class="pw-b" style="width:{(T["komorek"] - PUSTYCH) / T["komorek"] * 100:.1f}%"></span>
  </div>
  <div class="pw-l">
    <span><i class="pw-a" style="background:var(--blad);opacity:.85"></i>{PUSTYCH} komórek bez treści dla czytnika ekranu</span>
    <span><i class="pw-b" style="background:var(--zielen600)"></i>{T["komorek"] - PUSTYCH} komórek z treścią</span>
  </div>
</div>

<section>
<div class="nad">Usterki krytyczne</div><h2>Dwie rzeczy, które unieważniają tabelę</h2>
<div class="usterki">{krytyczne()}</div>
</section>

<section>
<div class="nad">Wzorzec</div><h2>Ta sama tabela zbudowana według rozdziału</h2>
<p class="lead">Poniżej działający okaz. Nagłówki mają zakres, tabela ma podpis, każdy znacznik
ma tekst dla czytnika, liczby stoją po prawej w cyfrach tabelarycznych, a pierwsza kolumna
zostaje na miejscu przy przewijaniu w bok — zwęź okno przeglądarki, żeby to sprawdzić.</p>
{okaz_tabeli()}
<p class="podpis" style="font-size:12.5px;color:var(--tekst3);margin-top:10px">
Wiersz ma 48 px z gęstości podstawowej. Komórka „nie ma” niesie krzyżyk i słowo — brak
nie jest wyrażany brakiem.</p>
</section>

<section>
<div class="nad">Puste komórki</div><h2>Pięć stanów, pięć zapisów</h2>
<p class="lead">Najczęstszy błąd tabeli to jeden zapis na trzy różne znaczenia. Brak danych,
świadome wykluczenie i wartość zerowa to nie to samo.</p>
<div class="przewin"><table>
<tr><th>Stan</th><th>Znak</th><th>Dla czytnika</th><th>Kiedy</th></tr>
{puste()}
</table></div>
</section>

<section>
<div class="nad">Gęstość</div><h2>Trzy gęstości, jedna skala</h2>
<div class="przewin"><table>
<tr><th>Gęstość</th><th>Wiersz</th><th>Pismo</th><th>Wnętrze</th><th>Gdzie</th></tr>
{gestosc()}
</table></div>
<div class="uwaga">Wszystkie trzy wysokości są wielokrotnościami modułu 4 px z tablicy B · 05.
Dziś tabela cennika ma sześć różnych wysokości wiersza — 45, 53, 54, 69, 89 i 109 px —
bo wysokość bierze się z treści, a nie ze skali.</div>
</section>

<section>
<div class="nad">Wyrównanie</div><h2>Pięć rodzajów treści</h2>
<div class="przewin"><table>
<tr><th>Rodzaj</th><th>Wyrównanie</th><th>Dlaczego</th></tr>
{wyrownanie()}
</table></div>
</section>

<section>
<div class="nad">Wąska rzutnia</div><h2>Siedem kolumn na telefonie to nie jest tabela</h2>
<div class="przewin"><table>
<tr><th>Szerokość</th><th>Zachowanie tabeli</th><th>Pierwsza kolumna</th></tr>
{przewijanie()}
</table></div>
</section>

<section>
<div class="nad">Co już działa</div><h2>Trzy rzeczy zrobione dobrze</h2>
<div class="przewin"><table>
<tr><th>Co sprawdzono</th><th>Wynik</th><th>Dlaczego to ważne</th></tr>
{zdrowe()}
</table></div>
</section>

<section>
<div class="nad">Usterki poważne</div><h2>Pięć rzeczy do poprawienia</h2>
<div class="przewin"><table>
<tr><th>Co</th><th>Pomiar</th><th>Skutek</th></tr>
{powazne()}
</table></div>
</section>

<section>
<div class="nad">Zasady</div><h2>Osiem reguł</h2>
<ol class="zasady">{"".join(f"<li>{e(z)}</li>" for z in W["zasady"])}</ol>
<div class="blok-css"><pre>&lt;!-- komórka niesie znaczenie, nie tylko rysunek --&gt;
&lt;td class="srodek"&gt;
  &lt;span class="ikn ikn--tak" aria-hidden="true"&gt;&lt;svg&gt;…&lt;/svg&gt;&lt;/span&gt;
  &lt;span class="dla-czytnika"&gt;jest&lt;/span&gt;
&lt;/td&gt;

/* pierwsza kolumna zostaje przy przewijaniu w bok */
tbody th {{ position: sticky; left: 0; background: var(--tlo-powierzchni);
           box-shadow: 1px 0 0 var(--obramowanie-subtelne); }}</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 4.11 — korzysta z gęstości opartej na module
z tablicy B · 05 i z reguły kotwiczenia z B · 06.</span></div></div>
<div class="uwaga uwaga--blad"><b>Pułapka, w którą sam wpadłem przy budowaniu tego okazu.</b>
Tekst widoczny tylko dla czytnika ustawia się bezwzględnie. Jeśli komórka nie jest punktem
odniesienia dla pozycjonowania, taki tekst ucieka poza pojemnik przewijany i zostaje umieszczony
względem całej strony — wtedy to <b>strona</b> zaczyna przewijać się w bok, choć tabela ma własne
przewijanie. Kontrola układu wykryła 196 px przewijania na rzutni 360 px. Naprawa to jedna
deklaracja: <code>position: relative</code> na komórce. Reguła do rozdziału: każdy tekst
dla czytnika jest zakotwiczony w swojej komórce.</div>
</section>

{metryczka(U, "tabele/ustalenia.json")}
</div></body></html>"""

(K / "tabele.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano tabele.html", len(DOK), "znaków")
