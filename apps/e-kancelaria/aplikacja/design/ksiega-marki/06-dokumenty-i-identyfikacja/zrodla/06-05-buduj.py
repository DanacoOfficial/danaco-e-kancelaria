# -*- coding: utf-8 -*-
"""Rozdział VI · 6.5 — podpis poczty elektronicznej."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent)); sys.path.insert(0, str(K))
from wspolne import glowa   # noqa: E402
from znak import sygnet     # noqa: E402
import podpis as PD         # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

D = json.loads((K / "dane.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")
PODPIS = PD.html_podpisu(obraz="pliki/ek-podpis-jasne-2x.png")
TEKST = PD.tekst_podpisu()

def ograniczenia():
    return "".join(
        f'<tr><td><b>{e(o["co"])}</b></td><td class="mono">{e(o["gdzie"])}</td>'
        f'<td>{e(o["skutek"])}</td></tr>' for o in D["ograniczenia"])

def pola():
    return "".join(
        f'<tr><td>{e(p["pole"])}</td><td class="mono">{p["stopien"]} px</td>'
        f'<td class="mono">{p["waga"]}</td><td class="mono">{e(p["barwa"])}</td>'
        f'<td class="mono">{"tak" if p["obowiazkowe"] else "nie"}</td></tr>'
        for p in D["pola"])

def czego_nie_ma():
    return "".join(
        f'<tr><td class="zle">{e(x["co"])}</td><td>{e(x["dlaczego"])}</td></tr>'
        for x in D["czego_nie_ma"])

DOK = glowa("Podpis poczty elektronicznej") + """
.okno{background:var(--biel);border:1px solid var(--linia);border-radius:14px;overflow:hidden;
  margin-top:22px}
.okno-pasek{background:var(--pow2);border-bottom:1px solid var(--linia);padding:10px 16px;
  font-family:var(--mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--tekst3);display:flex;gap:10px;align-items:center}
.okno-pasek::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--linia2)}
.okno-tresc{padding:24px 26px}
/* podpis niesie własne style wpisane wprost; reguły tablicy z powłoki dokumentu
   nie mogą się do niego dostać — inaczej między wierszami pojawiają się kreski,
   których w wiadomości nie będzie */
.okno-tresc table{width:auto;margin:0;background:transparent;font-size:inherit}
.okno-tresc td,.okno-tresc th{border:0;padding:0;text-align:left;
  font-family:inherit;font-size:inherit;letter-spacing:normal;text-transform:none;color:inherit}
.okno-tresc .wiad{font-size:14px;color:var(--tekst2);line-height:1.6;margin-bottom:22px;
  max-width:56ch}
.dwie{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));
  margin-top:22px}
pre.tekstowy{font-family:var(--mono);font-size:12px;line-height:1.7;margin:0;
  white-space:pre-wrap;color:var(--tekst2)}
.blok-jasny{background:var(--biel);border:1px solid var(--linia);border-radius:14px;padding:22px}
.blok-jasny .et{font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;
  text-transform:uppercase;color:var(--tekst3);margin-bottom:14px}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział VI · 6.5 — szkic roboczy</div>
<h1>Podpis poczty elektronicznej</h1>
<p class="lead">{e(D["zasada"])}</p>

<div class="karty">
  <div class="karta"><div class="glowa">Wierszy podpisu</div><div class="liczba">5</div>
    <p>Plus klauzula. Każdy dodatkowy wiersz mnoży się przez liczbę wiadomości w wątku.</p></div>
  <div class="karta"><div class="glowa">Deklaracji stylu</div>
    <div class="liczba">{PODPIS.count("style=")}</div>
    <p>Wszystkie wpisane wprost przy elementach — bo program pocztowy usuwa arkusz zewnętrzny.</p></div>
  <div class="karta"><div class="glowa">Obrazów</div><div class="liczba">1</div>
    <p>Wyłącznie znak. Przy zablokowanych obrazach podpis nadal niesie komplet danych.</p></div>
  <div class="karta"><div class="glowa">Znak w podpisie</div>
    <div class="liczba">{PD.ZNAK_SZER}</div>
    <p>Pikseli szerokości wyświetlania, plik w podwójnej rozdzielczości
    ({PD.ZNAK_SZER * 2} × {PD.ZNAK_WYS * 2}).</p></div>
</div>

<section>
<div class="nad">Podpis</div><h2>Jak wygląda w wiadomości</h2>
<div class="okno">
  <div class="okno-pasek">Odp.: Analiza sprawy EK-2026/04/0847</div>
  <div class="okno-tresc">
    <p class="wiad">Dzień dobry,<br><br>przesyłam gotową analizę wraz z projektem sprzeciwu.
    Termin upływa 26 kwietnia — proszę o potwierdzenie odbioru.<br><br>Pozdrawiam</p>
    {PODPIS}
  </div>
</div>
</section>

<section>
<div class="nad">Ograniczenia</div><h2>Sześć rzeczy, których poczta nie umie</h2>
<p class="lead">To nie są przypuszczenia — to ograniczenia programów pocztowych, które wymuszają
każdą decyzję w tym rozdziale.</p>
<div class="przewin"><table>
<tr><th>Ograniczenie</th><th>Gdzie</th><th>Co z tego wynika</th></tr>
{ograniczenia()}
</table></div>
</section>

<section>
<div class="nad">Postać tekstowa</div><h2>Ta sama treść bez ani jednego stylu</h2>
<div class="dwie">
  <div class="blok-jasny"><div class="et">podpis tekstowy</div>
    <pre class="tekstowy">{e(TEKST)}</pre></div>
  <div class="blok-jasny"><div class="et">dlaczego oddzielnie</div>
    <p style="font-size:13.5px;color:var(--tekst2);line-height:1.6">Część korespondencji idzie
    w postaci czystego tekstu: odpowiedzi z systemów zgłoszeniowych, wiadomości do sądów
    wysyłane przez portale, klienci ustawieni na tekst. Podpis w takiej wiadomości ma być
    czytelny, a nie zamieniony w ciąg znaczników.</p>
    <p style="font-size:13.5px;color:var(--tekst2);line-height:1.6;margin-top:12px">Otwierające
    dwa myślniki to konwencja starsza od poczty internetowej: programy pocztowe rozpoznają po
    niej początek podpisu i zwijają go w wątku.</p></div>
</div>
</section>

<section>
<div class="nad">Pola</div><h2>Sześć wierszy i ich stopnie</h2>
<div class="przewin"><table>
<tr><th>Pole</th><th>Stopień</th><th>Waga</th><th>Barwa</th><th>Obowiązkowe</th></tr>
{pola()}
</table></div>
</section>

<section>
<div class="nad">Zakazy</div><h2>Czego w podpisie nie ma</h2>
<div class="przewin"><table>
<tr><th>Nie ma</th><th>Dlaczego</th></tr>
{czego_nie_ma()}
</table></div>
</section>

<section>
<div class="nad">Zasady</div><h2>Sześć reguł</h2>
<ol class="zasady">{"".join(f"<li>{e(z)}</li>" for z in D["zasady"])}</ol>
<div class="blok-css"><pre>python3 podpis.py        # wytwarza postać HTML i tekstową
node wytworz.cjs         # wytwarza znak w podwójnej rozdzielczości

# podpis dla innej osoby to zmiana pięciu pól w słowniku OSOBA,
# nie edycja znaczników:
OSOBA = {{"imie": "...", "funkcja": "...", "poczta": "...",
         "telefon": "...", "serwis": "e-kancelaria.app"}}</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 6.5 — znak poziomy z rozdziału 1.5,
brzmienie klauzuli jak w dokumentach z 6.2.</span></div></div>
</section>

</div></body></html>"""

(K / "podpis-poczty.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano podpis-poczty.html", len(DOK), "znaków")
