# -*- coding: utf-8 -*-
"""Rozdział VIII · 8.3 — lista kontrolna przeglądu.
Każdy punkt ma źródło: pomiar, który go wywołał."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa   # noqa: E402
from znak import sygnet     # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

L = json.loads((K / "lista.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")
PUNKTOW = sum(len(g["punkty"]) for g in L["grupy"])
MASZYNOWO = len(L["grupy"][0]["punkty"])

NARZEDZIE = {
    "kontrola-pakietu.cjs": "skrypt",
    "tokeny/kontrola_tokenow.py": "skrypt",
    "sprawdz-render.cjs": "skrypt",
    "wydanie.py": "skrypt",
    "document.fonts.check": "skrypt",
    "klawiatura": "klawiatura",
    "czytnik ekranu": "czytnik",
    "przeglądarka bez skryptów": "przeglądarka",
    "podgląd wydruku": "wydruk",
    "przegląd": "oko",
}

def grupy():
    out = ""
    for i, g in enumerate(L["grupy"]):
        punkty = ""
        for j, p in enumerate(g["punkty"]):
            rodzaj = NARZEDZIE.get(p["narzedzie"], "oko")
            punkty += f"""<li class="pkt">
  <span class="pkt-nr">{i + 1}.{j + 1}</span>
  <div class="pkt-tresc">
    <b>{e(p["co"])}</b>
    <span class="pkt-skad"><i>skąd ten punkt</i>{e(p["skad"])}</span>
  </div>
  <span class="pkt-narz narz--{rodzaj}">{e(p["narzedzie"])}</span>
</li>"""
        out += f"""<section>
  <div class="nad">Grupa {i + 1} · {len(g["punkty"])} punktów</div>
  <h2>{e(g["nazwa"])}</h2>
  <p class="lead">{e(g["opis"])}</p>
  <ol class="lista">{punkty}</ol>
</section>"""
    return out

def rytm():
    return "".join(
        f'<tr><td><b>{e(r["kiedy"])}</b></td><td>{e(r["co"])}</td>'
        f'<td class="mono">{e(r["kto"])}</td></tr>' for r in L["rytm"])

DOK = glowa("Lista kontrolna przeglądu") + """
.lista{list-style:none;padding:0;margin:22px 0 0;display:flex;flex-direction:column;gap:0}
.pkt{display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:14px;align-items:start;
  padding:16px 0;border-top:1px solid var(--linia)}
.pkt:first-child{border-top:0}
.pkt-nr{font-family:var(--mono);font-size:11.5px;color:var(--zlotoT);padding-top:2px;
  font-variant-numeric:tabular-nums}
.pkt-tresc{display:grid;gap:6px;min-width:0}
.pkt-tresc b{font-size:14.5px;line-height:1.4}
.pkt-skad{font-size:12.5px;color:var(--tekst2);line-height:1.5;display:block;
  border-left:2px solid var(--linia2);padding-left:12px}
.pkt-skad i{display:block;font-style:normal;font-family:var(--mono);font-size:9px;
  letter-spacing:.13em;text-transform:uppercase;color:var(--tekst3);margin-bottom:3px}
.pkt-narz{font-family:var(--mono);font-size:9.5px;letter-spacing:.05em;padding:4px 9px;
  border-radius:999px;white-space:nowrap;align-self:start}
.narz--skrypt{background:rgba(45,107,72,.13);color:var(--zielen700)}
.narz--klawiatura{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.narz--czytnik{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.narz--przeglądarka{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.narz--wydruk{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.narz--oko{background:var(--pow2);color:var(--tekst2);border:1px solid var(--linia2)}
@media (max-width:640px){
  .pkt{grid-template-columns:38px minmax(0,1fr)}
  .pkt-narz{grid-column:2}
}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział VIII · 8.3 — szkic roboczy</div>
<h1>Lista kontrolna przeglądu</h1>
<p class="lead">{e(L["zasada"])} Przy każdym punkcie stoi pomiar, który go wywołał — jeśli
kiedyś przestanie mieć sens, będzie wiadomo, co trzeba sprawdzić, żeby go usunąć.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Punktów</div><div class="liczba">{PUNKTOW}</div>
    <p>W trzech grupach. Żaden nie jest ogólną dobrą praktyką — każdy pochodzi z pomiaru.</p></div>
  <div class="karta"><div class="glowa">Sprawdza skrypt</div><div class="liczba">{MASZYNOWO}</div>
    <p>Ponad jedna trzecia. Te punkty nie trafiają do dyskusji — wynik ujemny zatrzymuje
    scalenie.</p></div>
  <div class="karta"><div class="glowa">Wymaga klawiatury</div><div class="liczba">3</div>
    <p>Kolejność czytania, Escape i pułapka ogniska. Nie ma na to skryptu, który by wystarczył.</p></div>
  <div class="karta"><div class="glowa">Wymaga czytnika</div><div class="liczba">2</div>
    <p>Ogłaszanie stanu i znaczenie komórki. Dwie usterki krytyczne w tym produkcie dotyczą
    właśnie tego.</p></div>
</div>

{grupy()}

<section>
<div class="nad">Rytm</div><h2>Kiedy która grupa</h2>
<div class="przewin"><table>
<tr><th>Kiedy</th><th>Co</th><th>Kto</th></tr>
{rytm()}
</table></div>
<div class="uwaga">Ostatni wiersz jest najważniejszy dla samej księgi: kontrola pakietu musi
przejść bez uwag na wszystkich dokumentach, zanim wydanie wyjdzie. Ta zasada już raz zadziałała —
przy pierwszym przebiegu jedenaście z dwudziestu czterech dokumentów miało uwagi,
w tym podgląd prymitywów, który w ogóle się nie renderował.</div>
</section>

<section>
<div class="nad">Uruchomienie</div><h2>Trzy polecenia</h2>
<div class="blok-css"><pre>node 99-kontrola/kontrola-pakietu.cjs          # cały pakiet, cztery szerokości
node 99-kontrola/kontrola-pakietu.cjs <i>plik</i>     # jeden dokument
node 99-kontrola/sprawdz-render.cjs <i>plik</i>       # czy strona faktycznie coś rysuje

# wyjątek deklaruje się w dokumencie, nigdy w kontroli:
&lt;div data-kontrola="okaz-niezgodny" data-powod="pokazuje, co się dzieje bez apli"&gt;
&lt;html data-arkusz="A4"&gt;                        &lt;!-- dokument do druku --&gt;
&lt;a data-pole-inline="true"&gt;                    &lt;!-- odnośnik w zdaniu --&gt;</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 8.3 — lista wynika z rozdziałów 2.2, 3.1, 4.3,
4.4, 4.10, 4.11 i 5.2.</span></div></div>
</section>

</div></body></html>"""

(K / "lista-kontrolna.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano lista-kontrolna.html", len(DOK), "znaków")
