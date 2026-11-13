# -*- coding: utf-8 -*-
"""Rozdział VIII · 8.4 — plan migracji kodu zastanego."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa, metryczka  # noqa: E402
from znak import sygnet     # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

P = json.loads((K / "plan.json").read_text(encoding="utf-8"))
U = json.loads((K / "ustalenia.json").read_text(encoding="utf-8"))
e = html.escape
A = U["arkusz"]
G = U["strona_glowna"]
ZNAK_C = sygnet(26, "ciemne", "flex:none")
RYZYKO = {"żadne": "r-zadne", "niskie": "r-niskie", "średnie": "r-srednie"}

def etapy():
    out = ""
    for et in P["etapy"]:
        powod = et.get("dlaczego_pierwszy") or et.get("dlaczego_teraz") or et.get("dlaczego_ostatni")
        out += f"""<div class="et">
  <div class="et-nr">{et["nr"]}</div>
  <div class="et-tresc">
    <div class="et-glowa">
      <b>{e(et["nazwa"])}</b>
      <span class="ryz {RYZYKO[et["ryzyko"]]}">ryzyko {e(et["ryzyko"])}</span>
      <span class="czas">{e(et["czas"])}</span>
    </div>
    <p class="et-co">{e(et["co"])}</p>
    <p class="et-miara"><i>miara</i>{e(et["miara"])}</p>
    <p class="et-powod"><i>dlaczego w tym miejscu</i>{e(powod)}</p>
  </div>
</div>"""
    return out

def miary():
    out = ""
    for m in P["miary"]:
        def liczba(t):
            c = "".join(x for x in t if x.isdigit())
            return int(c) if c else 0
        teraz, cel = liczba(m["teraz"]), liczba(m["cel"])
        rosnie = cel > teraz
        naj = max(teraz, cel) or 1
        out += f"""<tr>
  <td>{e(m["nazwa"])}</td>
  <td class="mono {'dobra-t' if rosnie else 'zle'}">{e(m["teraz"])}</td>
  <td class="pas"><span class="pas-tor">
    <span class="pas-teraz" style="width:{teraz / naj * 100:.0f}%"></span>
    <span class="pas-cel" style="left:min(calc(100% - 2px), {cel / naj * 100:.0f}%)"></span>
  </span></td>
  <td class="mono dobra-t">{e(m["cel"])}</td>
  <td class="szara">{e(m["skad"])}</td>
</tr>"""
    return out

def nie_robimy():
    return "".join(
        f'<tr><td class="zle">{e(x["co"])}</td><td>{e(x["dlaczego"])}</td></tr>'
        for x in P["czego_nie_robimy"])

def literaly():
    naj = A["najczestsze_literaly"][0]["uzyc"]
    return "".join(
        f'<tr><td class="mono">{e(l["wartosc"])}</td>'
        f'<td class="pas"><span class="pas-tor"><span class="pas-teraz" '
        f'style="width:{l["uzyc"] / naj * 100:.0f}%"></span></span></td>'
        f'<td class="mono">{l["uzyc"]}</td></tr>' for l in A["najczestsze_literaly"])

DOK = glowa("Plan migracji kodu zastanego") + """
.et{display:grid;grid-template-columns:52px minmax(0,1fr);gap:18px;padding:22px 0;
  border-top:1px solid var(--linia)}
.et:first-child{border-top:0}
.et-nr{font-family:var(--display);font-size:34px;font-weight:600;line-height:1;
  color:var(--zlotoT);font-variant-numeric:tabular-nums}
.et-tresc{display:grid;gap:8px;min-width:0}
.et-glowa{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap}
.et-glowa b{font-size:16px}
.ryz{font-family:var(--mono);font-size:9.5px;letter-spacing:.06em;padding:3px 8px;border-radius:999px}
.r-zadne{background:rgba(45,107,72,.13);color:var(--zielen700)}
.r-niskie{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.r-srednie{background:rgba(196,57,42,.12);color:#B33324}
.czas{font-family:var(--mono);font-size:11px;color:var(--tekst3)}
.et-co{font-size:14px;color:var(--tekst2);line-height:1.55;max-width:74ch}
.et-miara,.et-powod{font-size:12.5px;color:var(--tekst2);line-height:1.5;max-width:74ch;
  border-left:2px solid var(--linia2);padding-left:12px}
.et-miara i,.et-powod i{display:block;font-style:normal;font-family:var(--mono);font-size:9px;
  letter-spacing:.13em;text-transform:uppercase;color:var(--tekst3);margin-bottom:3px}
.et-miara{border-left-color:var(--zielen600)}

td.pas{width:38%;min-width:120px}
.pas-tor{position:relative;display:block;height:10px;background:var(--pow2);
  border:1px solid var(--linia);border-radius:3px}
.pas-teraz{position:absolute;inset-block:0;left:0;background:var(--blad);opacity:.75;
  border-radius:2px}
.pas-cel{position:absolute;inset-block:-4px;width:2px;background:var(--zielen700)}
td.szara{color:var(--tekst3);font-size:12px}
td.mono{white-space:nowrap}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział VIII · 8.4 — szkic roboczy</div>
<h1>Plan migracji kodu zastanego</h1>
<p class="lead">Pomiar skompilowanego arkusza daje wynik lepszy, niż sugerował rejestr
rozbieżności w księdze projektowej: <b>produkt jest już w {A["udzial_tokenow_procent"]} %
otokenizowany</b>. Z {A["deklaracji_barwy_z_tokenem"] + A["deklaracji_barwy_z_literalem"]}
deklaracji barwy {A["deklaracji_barwy_z_tokenem"]} sięga po token, a
{A["deklaracji_barwy_z_literalem"]} ma wartość wpisaną wprost. To praca wykończeniowa,
nie przebudowa.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Otokenizowane</div>
    <div class="liczba">{A["udzial_tokenow_procent"]}%</div>
    <p>Deklaracji barwy w arkuszu. Pozostaje {A["deklaracji_barwy_z_literalem"]} do domknięcia.</p></div>
  <div class="karta"><div class="glowa">Różnych literałów</div>
    <div class="liczba zla">{A["roznych_literalow"]}</div>
    <p>Z czego większość to jedna barwa w kilku przezroczystościach — dokładnie to,
    do czego służy warstwa apli.</p></div>
  <div class="karta"><div class="glowa">Łańcuchów klas</div>
    <div class="liczba zla">{G["roznych_lancuchow_klas"]}</div>
    <p>Na {G["elementow_sterujacych"]} elementach sterujących strony głównej.
    {G["lancuchow_uzytych_raz"]} z nich użyto raz — to nie są warianty.</p></div>
  <div class="karta"><div class="glowa">Stylów wprost w drzewie</div>
    <div class="liczba">{G["elementow_ze_stylem_wprost"]}</div>
    <p>Zaledwie tyle elementów na stronie głównej ma atrybut stylu. To najmniejszy
    z problemów.</p></div>
</div>

<div class="uwaga">{e(U["wniosek"])}</div>

<section>
<div class="nad">Etapy</div><h2>Siedem kroków, bez dnia przełączenia</h2>
<p class="lead">{e(P["zasada"])}</p>
{etapy()}
</section>

<section>
<div class="nad">Miary</div><h2>Osiem liczb, które mówią, czy to działa</h2>
<p class="lead">Każda z nich jest mierzalna dziś i będzie mierzalna za kwartał tym samym
poleceniem. Czerwony pasek to stan bieżący, zielona kreska — cel.</p>
<div class="przewin"><table>
<tr><th>Miara</th><th>Dziś</th><th></th><th>Cel</th><th>Skąd</th></tr>
{miary()}
</table></div>
</section>

<section>
<div class="nad">Literały</div><h2>Co dokładnie zostało do domknięcia</h2>
<div class="przewin"><table>
<tr><th>Wartość</th><th></th><th>Użyć</th></tr>
{literaly()}
</table></div>
<div class="uwaga">Siedem najczęstszych literałów to biel przy sześciu stopniach krycia
i złoto przy jednym. Warstwa apli z tablicy „Skala barw i pomiar kontrastu” pokrywa wszystkie siedem czterema tokenami.
Pierwszy etap migracji nie zmienia ani jednego piksela — dokłada tokeny, żeby następne
etapy miały po co sięgać.</div>
</section>

<section>
<div class="nad">Zakres</div><h2>Czego ten plan nie zawiera</h2>
<p class="lead">Wypisane wprost, bo to są cztery rzeczy, których zwykle się oczekuje po planie
migracji — i cztery, które ten plan świadomie odrzuca.</p>
<div class="przewin"><table>
<tr><th>Nie robimy</th><th>Dlaczego</th></tr>
{nie_robimy()}
</table></div>
</section>

<section>
<div class="nad">Reguła</div><h2>Jedno zdanie, które egzekwuje samo siebie</h2>
<div class="blok-css"><pre>Plik dotknięty jakąkolwiek zmianą wychodzi z przeglądu
bez własnych wartości wpisanych wprost.

# to znaczy:
#   · nowa funkcja  → jej pliki są otokenizowane
#   · poprawka błędu → plik z poprawką jest otokenizowany
#   · plik nietknięty od roku → zostaje, nie generuje kosztu
#
# kontrola przed scaleniem (etap 3) sprawdza to za recenzenta:
node 99-kontrola/kontrola-pakietu.cjs</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 8.4 — wraz z listą kontrolną z 8.3 i tokenami
z 8.1 domyka tom o utrzymaniu.</span></div></div>
</section>

{metryczka(U, "migracja/ustalenia.json")}
</div></body></html>"""

(K / "plan-migracji.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano plan-migracji.html", len(DOK), "znaków")
