# -*- coding: utf-8 -*-
"""Rozdział V · 5.4 — ruch i przejścia."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa, metryczka  # noqa: E402
from znak import sygnet     # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

S = json.loads((K / "skala.json").read_text(encoding="utf-8"))
U = json.loads((K / "ustalenia.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")
O = U["ognisko"]
R = U["redukcja_ruchu"]
KOSZT = {"niski": "k-niski", "średni": "k-sredni", "wysoki": "k-wysoki", "zakazane": "k-zakaz"}

def czasy():
    naj = max(c["ms"] for c in S["czasy"]) or 1
    out = ""
    for c in S["czasy"]:
        out += f"""<div class="cz">
  <div class="cz-n"><b>{e(c["nazwa"])}</b><span>{c["ms"]} ms</span></div>
  <div class="cz-tor"><span style="width:{max(c["ms"] / naj * 100, 1.5):.1f}%"></span></div>
  <div class="cz-r">{e(c["rola"])}<i>{e(c["zasada"])}</i></div>
</div>"""
    return out

def krzywe():
    return "".join(
        f'<tr><td><b>{e(k["nazwa"])}</b></td><td class="mono">{e(k["zapis"])}</td>'
        f'<td>{e(k["rola"])}</td></tr>' for k in S["krzywe"])

def co_animujemy():
    return "".join(
        f'<tr><td class="mono">{e(w["wlasciwosc"])}</td>'
        f'<td><span class="koszt {KOSZT[w["koszt"]]}">{e(w["koszt"])}</span></td>'
        f'<td>{e(w["uwaga"])}</td></tr>' for w in S["co_animujemy"])

def czasy_dzis():
    naj = U["czasy"][0]["uzyc"]
    return "".join(
        f'<tr><td class="mono">{e(c["czas"])}</td>'
        f'<td class="pas"><span class="pas-tor"><span style="width:{c["uzyc"] / naj * 100:.0f}%"></span></span></td>'
        f'<td class="mono">{c["uzyc"]}</td></tr>' for c in U["czasy"])

def bez_konca():
    return "".join(
        f'<tr><td class="mono">{e(a["nazwa"])}</td><td class="mono">{e(a["czas"])}</td>'
        f'<td>{e(a["gdzie"])}</td></tr>' for a in U["animacje_bez_konca"])

def lista(klucz):
    return "".join(f"<li>{e(x)}</li>" for x in S[klucz])

def css():
    L = ["/* ruch — cztery czasy, trzy krzywe */", ":root {"]
    for c in S["czasy"]:
        n = (c["nazwa"].replace("ó", "o").replace("ł", "l").replace("ś", "s")
             .replace("ą", "a").replace("ę", "e").replace("ż", "z").replace("ć", "c"))
        L.append(f'  --czas-{n}: {c["ms"]}ms;')
    L.append("")
    for k in S["krzywe"]:
        n = k["nazwa"].replace("ś", "s").replace("ó", "o").replace("ł", "l")
        L.append(f'  --krzywa-{n}: {k["zapis"]};')
    L += ["}", "",
          "/* wskazanie ogniska nigdy nie jest animowane */",
          ":focus-visible { transition-property: none; }", "",
          "@media (prefers-reduced-motion: reduce) {",
          "  *, *::before, *::after {",
          "    animation-duration: 1ms !important;",
          "    animation-iteration-count: 1 !important;",
          "    transition-duration: 1ms !important;",
          "    scroll-behavior: auto !important;",
          "  }",
          "}", "",
          "// ruch sterowany skryptem sprawdza to sam — reguła stylu go nie wyłączy:",
          "const bezRuchu = matchMedia('(prefers-reduced-motion: reduce)').matches;",
          "if (bezRuchu) element.style.opacity = '1';   // treść widoczna od razu"]
    return "\n".join(L)

DOK = glowa("Ruch i przejścia") + """
.cz{display:grid;grid-template-columns:132px 130px minmax(0,1fr);gap:18px;align-items:start;
  padding:14px 0;border-top:1px solid var(--linia)}
.cz:first-child{border-top:0}
.cz-n{display:grid;gap:2px}
.cz-n b{font-size:14.5px}
.cz-n span{font-family:var(--mono);font-size:11px;color:var(--zlotoT);
  font-variant-numeric:tabular-nums}
.cz-tor{height:12px;background:var(--pow2);border:1px solid var(--linia);border-radius:3px;
  overflow:hidden;margin-top:4px}
.cz-tor span{display:block;height:100%;background:var(--zielen600);border-radius:2px}
.cz-r{font-size:13px;color:var(--tekst2);line-height:1.5}
.cz-r i{display:block;font-style:normal;font-size:12.5px;color:var(--tekst3);margin-top:5px;
  border-left:2px solid var(--linia2);padding-left:10px}
@media (max-width:640px){
  .cz{grid-template-columns:minmax(0,1fr);gap:8px}
  .cz-n{display:flex;gap:10px;align-items:baseline}
  .cz-tor{margin-top:0}
}
.pojemnik{background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:22px 24px;margin-top:22px}
.koszt{font-family:var(--mono);font-size:9.5px;letter-spacing:.06em;padding:3px 8px;
  border-radius:999px;white-space:nowrap}
.k-niski{background:rgba(45,107,72,.13);color:var(--zielen700)}
.k-sredni{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.k-wysoki{background:rgba(196,57,42,.12);color:#B33324}
.k-zakaz{background:var(--atrament);color:var(--zlotoJ)}
td.pas{width:40%;min-width:110px}
.pas-tor{display:block;height:10px;background:var(--pow2);border:1px solid var(--linia);
  border-radius:3px;overflow:hidden}
.pas-tor span{display:block;height:100%;background:var(--zielen600)}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział V · 5.4 — szkic roboczy</div>
<h1>Ruch i przejścia</h1>
<p class="lead">Skala czasu prawie już istnieje: wartość 0,15 s pokrywa 112 ze 124 użyć.
Problem leży gdzie indziej — <b>cztery animacje bez końca chodzą na każdej stronie</b>,
redukcja ruchu obsłużona jest w jednym module z kilkunastu, a wskazanie ogniska animuje się
razem z resztą, więc pojawia się z opóźnieniem.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Animacji bez końca</div>
    <div class="liczba zla">{len(U["animacje_bez_konca"])}</div>
    <p>Chodzą zawsze, na każdej stronie. Trzy w oknie czatu, jedna w kropce stanu.</p></div>
  <div class="karta"><div class="glowa">Reguł redukcji ruchu</div>
    <div class="liczba zla">{R["regul_w_arkuszu"]}</div>
    <p>Obie wewnątrz modułu czatu. Reszta produktu nie ma żadnej.</p></div>
  <div class="karta"><div class="glowa">Animowane wskazanie ogniska</div>
    <div class="liczba zla">{O["udzial_procent"]}%</div>
    <p>{O["z_animowanym_wskazaniem"]} ze {O["elementow_sterujacych"]} elementów sterujących.
    Pierścień pojawia się przez 0,15 s zamiast natychmiast.</p></div>
  <div class="karta"><div class="glowa">Różnych czasów</div>
    <div class="liczba">{U["roznych_czasow"]}</div>
    <p>Przy dwóch krzywych. Tu akurat prawie nie ma czego naprawiać.</p></div>
</div>

<div class="uwaga">{e(U["wniosek"])}</div>

<section>
<div class="nad">Stan zastany</div><h2>Cztery animacje, które nigdy się nie kończą</h2>
<div class="przewin"><table>
<tr><th>Animacja</th><th>Okres</th><th>Gdzie</th></tr>
{bez_konca()}
</table></div>
<p class="podpis" style="font-size:12.5px;color:var(--tekst3);margin-top:10px">
Wszystkie oznaczone jako powtarzane bez końca. Element pływający, który pulsuje, żeby zwrócić
uwagę, konkuruje z treścią — a treścią jest tu czyjaś sprawa sądowa.</p>
<div class="przewin"><table>
<tr><th>Czas dziś</th><th></th><th>Użyć</th></tr>
{czasy_dzis()}
</table></div>
</section>

<section>
<div class="nad">Czasy</div><h2>Cztery, w tym jeden zerowy</h2>
<div class="pojemnik">{czasy()}</div>
<div class="uwaga">Pierwszy czas jest zerowy i to jest cała reguła dostępności ruchu w jednym
zdaniu: <b>reakcja na klawisz albo kliknięcie nie ma czasu trwania</b>. Dziś
{O["udzial_procent"]} % elementów sterujących animuje swoje wskazanie ogniska, więc przy szybkim
przechodzeniu tabulatorem pierścień nie nadąża za ogniskiem.</div>
</section>

<section>
<div class="nad">Krzywe</div><h2>Trzy, każda z kierunkiem</h2>
<div class="przewin"><table>
<tr><th>Krzywa</th><th>Zapis</th><th>Kiedy</th></tr>
{krzywe()}
</table></div>
</section>

<section>
<div class="nad">Właściwości</div><h2>Co wolno animować</h2>
<div class="przewin"><table>
<tr><th>Właściwość</th><th>Koszt</th><th>Dlaczego</th></tr>
{co_animujemy()}
</table></div>
</section>

<section>
<div class="nad">Redukcja ruchu</div><h2>Cztery reguły zamiast dwóch selektorów</h2>
<p class="lead">Dziś w arkuszu są {R["regul_w_arkuszu"]} reguły ograniczające ruch i
{e(R["gdzie"])}. Pokrywają {e(R["co_pokrywaja"])}; nie pokrywają {e(R["czego_nie_pokrywaja"])}.</p>
<ol class="zasady">{lista("redukcja")}</ol>
<div class="uwaga uwaga--blad">Trzecia reguła jest tu najważniejsza i wynika wprost z ustalenia
z tablicy „Warstwy i kolejność nakładania”: nagłówek strony cennika startuje z zerowym kryciem i czeka na skrypt.
Wyłączenie ruchu nie może wyłączyć treści — element, który bez animacji zostaje przezroczysty,
jest ukryty, nie animowany.</div>
</section>

<section>
<div class="nad">Ruch bez końca</div><h2>Jeden dopuszczalny przypadek</h2>
<ol class="zasady">{lista("bez_konca")}</ol>
</section>

<section>
<div class="nad">Tokeny</div><h2>Cztery czasy, trzy krzywe, jedna reguła</h2>
<div class="blok-css"><pre>{e(css())}</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 5.4 — wskazanie ogniska z rozdziału 4.4,
warstwy z 4.3, stan spoczynku z tablicy „Warstwy i kolejność nakładania”.</span></div></div>
</section>

{metryczka(U, "ruch/ustalenia.json")}
</div></body></html>"""

(K / "ruch.html").write_text(owin_tabele(DOK), encoding="utf-8")
(K / "ruch.css").write_text(css() + "\n", encoding="utf-8")
print("zapisano ruch.html", len(DOK), "znaków; ruch.css")
