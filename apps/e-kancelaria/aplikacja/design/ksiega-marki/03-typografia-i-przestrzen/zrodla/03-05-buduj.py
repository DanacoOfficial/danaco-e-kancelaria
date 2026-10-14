# -*- coding: utf-8 -*-
"""Tablica B · 05 — skala odstępów, promieni, obramowań i wyniesienia."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa, metryczka  # noqa: E402
from znak import sygnet              # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

P = json.loads((K / "przestrzen.json").read_text(encoding="utf-8"))
U = json.loads((K / "ustalenia.json").read_text(encoding="utf-8"))
e = html.escape
M = P["modul"]
ZNAK_C = sygnet(26, "ciemne", "flex:none")

def okazy_odstepow():
    naj = max(o["px"] for o in P["odstepy"])
    out = ""
    for o in P["odstepy"]:
        out += f"""<div class="wo">
  <div class="wo-n"><b>{o["m"]}</b><span>{o["px"]} px</span></div>
  <div class="wo-b"><span style="width:{o["px"] / naj * 100:.2f}%"></span></div>
  <div class="wo-r">{e(o["rola"])}</div>
</div>"""
    return out

def okazy_promieni():
    out = ""
    for r in P["promienie"]:
        px = "999px" if r["px"] == 999 else f'{r["px"]}px'
        pod = "pigułka" if r["px"] == 999 else f'{r["px"]} px'
        out += f"""<div class="wp">
  <div class="wp-k" style="border-radius:{px}"></div>
  <div class="wp-n">{e(r["nazwa"])}<span>{pod}</span></div>
  <div class="wp-r">{e(r["rola"])}</div>
</div>"""
    return out

def okazy_wyniesienia():
    out = ""
    for w in P["wyniesienie"]:
        out += f"""<div class="ww">
  <div class="ww-k" style="box-shadow:{w["css"]}">{w["poziom"]}</div>
  <div class="ww-r">{e(w["rola"])}</div>
  <code class="ww-c">{e(w["css"])}</code>
</div>"""
    return out

def obramowania():
    return "".join(
        f'<tr><td class="mono">{b["px"]} px</td><td>{e(b["rola"])}</td>'
        f'<td class="mono">var({e(b["barwa"])})</td></tr>' for b in P["obramowania"])

def niepodzielne():
    return ", ".join(f"{n:g}" for n in U["niepodzielne_przez_4"])

def tabela_promieni_dzis():
    return "".join(
        f'<tr><td class="mono">{e(k)}</td><td class="mono">{v}</td>'
        f'<td>{"dwa zapisy tego samego kształtu" if k.startswith(("3.35", "9999")) else ("promień asymetryczny użyty raz" if " " in k and k.count("px") > 1 else "—")}</td></tr>'
        for k, v in U["promienie"])

def css():
    L = [f"/* przestrzeń — moduł {M} px */", ":root {"]
    for o in P["odstepy"]:
        L.append(f'  --odstep-{o["m"]}: {o["px"]}px;')
    L.append("")
    for r in P["promienie"]:
        n = (r["nazwa"].replace("ł", "l").replace("ą", "a").replace("ó", "o")
             .replace("ę", "e").replace("ż", "z").replace("ś", "s").replace("ć", "c"))
        L.append(f'  --promien-{n}: {"999px" if r["px"] == 999 else str(r["px"]) + "px"};')
    L.append("")
    for b in P["obramowania"]:
        L.append(f'  --obramowanie-{b["px"]}: {b["px"]}px solid var({b["barwa"]});')
    L.append("")
    for w in P["wyniesienie"]:
        L.append(f'  --wyniesienie-{w["poziom"]}: {w["css"]};')
    L.append("}")
    return "\n".join(L)

DOK = glowa("Skala odstępów i wyniesienia") + """
/* ── odstępy ──────────────────────────────────────────────────── */
.wo{display:grid;grid-template-columns:74px minmax(0,1fr) minmax(0,1.5fr);gap:16px;align-items:center;
  padding:10px 0;border-top:1px solid var(--obramowanie-subtelne)}
.wo:first-child{border-top:0}
.wo-n{font-family:var(--mono);font-variant-numeric:tabular-nums;display:flex;gap:8px;align-items:baseline}
.wo-n b{font-size:15px;color:var(--zlotoT)}
.wo-n span{font-size:11px;color:var(--tekst3)}
.wo-b{height:14px;background:var(--pow2);border-radius:2px;overflow:hidden}
.wo-b span{display:block;height:100%;background:var(--zielen600);border-radius:2px}
.wo-r{font-size:13px;color:var(--tekst2)}
.pojemnik{background:var(--biel);border:1px solid var(--obramowanie-subtelne);border-radius:16px;
  padding:22px 24px;margin-top:22px}
.pojemnik.przewijany{overflow-x:auto}
.pojemnik .wewn{min-width:520px}

/* ── promienie ────────────────────────────────────────────────── */
.wp{display:grid;grid-template-columns:64px 132px minmax(0,1fr);gap:16px;align-items:center;
  padding:12px 0;border-top:1px solid var(--obramowanie-subtelne)}
.wp:first-child{border-top:0}
.wp-k{width:56px;height:44px;background:var(--pow2);border:2px solid var(--zielen600)}
.wp-n{font-size:14px;font-weight:600;display:flex;flex-direction:column;gap:2px}
.wp-n span{font-family:var(--mono);font-size:11px;font-weight:400;color:var(--tekst3)}
.wp-r{font-size:13px;color:var(--tekst2)}

/* ── wyniesienie ──────────────────────────────────────────────── */
.wyn{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,228px),1fr));
  margin-top:22px}
.ww{background:var(--pow2);border-radius:16px;padding:22px;display:flex;flex-direction:column;gap:12px}
.ww-k{width:100%;height:78px;background:var(--biel);border:1px solid var(--obramowanie-subtelne);border-radius:12px;
  display:flex;align-items:center;justify-content:center;font-family:var(--display);font-size:30px;
  font-weight:600;color:var(--zlotoT)}
.ww-r{font-size:13px;color:var(--tekst2);flex:1}
.ww-c{font-size:10px;line-height:1.5;word-break:break-word;color:var(--tekst3)}

.podpis{font-size:12.5px;color:var(--tekst3);margin-top:10px}
@media (max-width:600px){
  .wp{grid-template-columns:64px minmax(0,1fr);row-gap:8px}
  .wp-r{grid-column:1/-1}
  .ww-c{font-size:9.5px}
}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Tablica B · 05 — szkic roboczy</div>
<h1>Odstępy, promienie i wyniesienie</h1>
<p class="lead">Jedna zmierzona strona używa {U["odstepow_roznych"]} różnych wartości odstępu,
{U["promieni_roznych"]} promieni i {U["cieni_roznych"]} cieni — z czego
{U["cienie_przezroczyste"]} są całkowicie przezroczyste i nie robią nic. Ta tablica sprowadza to
do {len(P["odstepy"])} odstępów liczonych w modułach, {len(P["promienie"])} promieni,
{len(P["obramowania"])} grubości krawędzi i {len(P["wyniesienie"])} poziomów wyniesienia.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Odstępów dziś</div>
    <div class="liczba zla">{U["odstepow_roznych"]}</div>
    <p>Dziewięć z nich nie dzieli się przez {M}: {niepodzielne()}. To nie są wyjątki — 14 px użyte
    256 razy, 10 px 232 razy.</p></div>
  <div class="karta"><div class="glowa">Promieni dziś</div>
    <div class="liczba zla">{U["promieni_roznych"]}</div>
    <p>W tym dwa różne zapisy pigułki i jeden promień asymetryczny użyty raz.</p></div>
  <div class="karta"><div class="glowa">Cieni dziś</div>
    <div class="liczba zla">{U["cieni_roznych"]}</div>
    <p>Cztery z nich są przezroczyste. Trafiają do arkusza, ważą i nic nie zmieniają.</p></div>
  <div class="karta"><div class="glowa">Grubości krawędzi</div>
    <div class="liczba">2</div>
    <p>1 px i 2 px. Jedyna skala w tym pomiarze, która już dziś jest zdrowa — propozycja tylko
    dokłada 3 px na listwę akcentową.</p></div>
</div>

<section>
<div class="nad">Odstępy</div><h2>Dziesięć wartości liczonych w modułach</h2>
<p class="lead">Nazwa mówi, ile modułów po {M} px zajmuje odstęp. <code>--odstep-6</code> to
sześć modułów, czyli 24 px — projektant i programista mówią o tej samej rzeczy bez przeliczania.</p>
<div class="pojemnik przewijany"><div class="wewn">{okazy_odstepow()}</div></div>
<p class="podpis">Belki narysowane są w skali: {P["odstepy"][-1]["px"]} px to pełna szerokość toru.</p>
</section>

<section>
<div class="nad">Promienie</div><h2>Siedem kształtów, jeden zapis pigułki</h2>
<div class="pojemnik">{okazy_promieni()}</div>
<div class="przewin"><table>
<tr><th>Promień dziś</th><th>Użyć</th><th>Uwaga</th></tr>
{tabela_promieni_dzis()}
</table></div>
</section>

<section>
<div class="nad">Krawędzie</div><h2>Trzy grubości, każda z rolą</h2>
<div class="przewin"><table>
<tr><th>Grubość</th><th>Rola</th><th>Barwa</th></tr>
{obramowania()}
</table></div>
</section>

<section>
<div class="nad">Wyniesienie</div><h2>Cztery poziomy, każdy dwuwarstwowy</h2>
<p class="lead">Każdy cień ma warstwę bliską (kontakt z podłożem) i daleką (rozproszenie).
Światło pada z góry, więc przesunięcie jest zawsze dodatnie w pionie i zerowe w poziomie —
poza tym nie ma wyjątków.</p>
<div class="wyn">{okazy_wyniesienia()}</div>
<div class="uwaga uwaga--blad">Cztery deklaracje cienia na zmierzonej stronie mają barwę
<code>rgba(0, 0, 0, 0)</code> — są w pełni przezroczyste. To ślad po narzędziowych klasach
pierścienia, które zostały w arkuszu po zmianie stylu. Kontrola odrzuca taką deklarację jako
błąd, nie jako styl.</div>
</section>

<section>
<div class="nad">Tokeny</div><h2>Cała przestrzeń w jednym pliku</h2>
<div class="blok-css"><pre>{e(css())}</pre>
<div class="stopka">{ZNAK_C}<span>Warstwa prymitywów — wchodzi pod warstwę semantyczną
z tablicy B · 01, razem ze skalą typograficzną z B · 03.</span></div></div>
</section>

<section>
<div class="nad">Zasady</div><h2>Sześć reguł</h2>
<ol class="zasady">{"".join(f"<li>{e(z)}</li>" for z in P["zasady"])}</ol>
</section>

{metryczka(U, "przestrzen/ustalenia.json")}
</div></body></html>"""

(K / "przestrzen.html").write_text(owin_tabele(DOK), encoding="utf-8")
(K / "przestrzen.css").write_text(css() + "\n", encoding="utf-8")
print("zapisano przestrzen.html", len(DOK), "znaków; przestrzen.css")
