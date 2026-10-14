# -*- coding: utf-8 -*-
"""Tablica B · 08 — ognisko klawiatury, kolejność czytania i obsługa bez myszy.
Pierścienie w okazach rysowane są z tych samych liczb, które trafiają do tokenów."""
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
ZNAK_C = sygnet(26, "ciemne", "flex:none")
PI = W["pierscien"]
KON = U["pierscien"]["kontrasty"]
PROP = U["pierscien"]["propozycja_kontrasty"]

def zdrowe():
    return "".join(
        f'<tr><td>{e(z["co"])}</td><td class="dobra-t mono">{e(z["wynik"])}</td>'
        f'<td>{e(z["dlaczego"])}</td></tr>' for z in U["zdrowe"])

def usterki():
    return "".join(
        f'<tr><td class="zle">{e(u["co"])}</td><td class="mono">{u["ile"]}</td>'
        f'<td>{e(u["opis"])}</td></tr>' for u in U["usterki"])

def rodziny():
    return "".join(
        f'<tr><td><b>{e(r["nazwa"])}</b></td><td class="mono">{e(r["selektory"])}</td>'
        f'<td>{e(r["efekt"])}</td></tr>' for r in U["rodziny_pierscienia_w_arkuszu"])

def kontrasty():
    out = ""
    for c in KON:
        zle = c["pierscien"] < 3
        out += (f'<tr><td>{e(c["nazwa"])}</td><td class="mono">{e(c["tlo"])}</td>'
                f'<td class="mono {"zle" if zle else "dobra-t"}">{c["pierscien"]:.2f} : 1</td>'
                f'<td class="mono">{c["halo"]:.2f} : 1</td>'
                f'<td>{"poniżej progu — ratuje halo" if zle else "powyżej progu 3 : 1"}</td></tr>')
    return out

def okazy_pierscienia():
    """Ten sam pierścień na czterech podłożach — barwa zależna od podłoża, halo jako przerwa."""
    h, g = PI["halo"], PI["grubosc"]
    out = ""
    for c in PROP:
        ciemne = c["tlo"] == "#0c1f14"
        tekst = "var(--krem)" if ciemne else "var(--atrament)"
        out += f"""<div class="ok" style="background:{c["tlo"]}">
  <button class="ok-p" style="background:{"rgba(243,241,235,.06)" if ciemne else "var(--biel)"};
    color:{tekst};border-color:{"rgba(243,241,235,.28)" if ciemne else "var(--linia2)"};
    box-shadow:0 0 0 {h}px {c["tlo"]}, 0 0 0 {h + g}px {c["barwa"]}">Rozpocznij analizę</button>
  <div class="ok-e" style="color:{"rgba(243,241,235,.6)" if ciemne else "var(--tekst3)"}">
    {e(c["nazwa"])}<br><span class="ok-k">{c["barwa"]} · {c["kontrast"]:.2f} : 1</span></div>
</div>"""
    return out

def tabela_propozycji():
    return "".join(
        f'<tr><td>{e(c["nazwa"])}</td><td class="mono">{e(c["tlo"])}</td>'
        f'<td class="mono">{e(c["barwa"])}</td>'
        f'<td class="mono dobra-t">{c["kontrast"]:.2f} : 1</td></tr>' for c in PROP)

def skroty():
    return "".join(
        f'<tr><td><kbd>{e(s["klawisz"])}</kbd></td><td>{e(s["co"])}</td>'
        f'<td class="szara">{e(s["gdzie"])}</td></tr>' for s in W["skroty"])

def kolejnosc():
    return "".join(
        f'<li><span class="knr">{k["nr"]}</span><b>{e(k["co"])}</b><span>{e(k["uwaga"])}</span></li>'
        for k in W["kolejnosc"])

def css():
    return "\n".join([
        "/* ognisko klawiatury — jedna rodzina wskazania */",
        ":root {",
        f'  --ognisko-grubosc: {PI["grubosc"]}px;',
        f'  --ognisko-halo: {PI["halo"]}px;',
        "  --ognisko-barwa: var(--marka);            /* podłoża jasne */",
        "  --ognisko-halo-barwa: var(--tlo-powierzchni);",
        f'  --ognisko-promien-dodatkowy: {PI["promien_dodatkowy"]}px;',
        "}",
        "",
        ":focus-visible {",
        f'  {PI["zapis"]};',
        "  outline: none;",
        "}",
        "",
        "/* na tle atramentowym marka 600 daje 2,71 : 1 — pierścień przechodzi na zieleń 400 */",
        ".na-ciemnym {",
        "  --ognisko-barwa: var(--marka-hover);",
        "  --ognisko-halo-barwa: var(--tlo-hero);",
        "}",
    ])

DOK = glowa("Ognisko klawiatury i obsługa bez myszy") + """
kbd{font-family:var(--mono);font-size:11.5px;background:var(--pow2);border:1px solid var(--linia2);
  border-bottom-width:2px;border-radius:5px;padding:3px 7px;white-space:nowrap;color:var(--atrament)}
td.szara{color:var(--tekst3);font-size:13px}

/* ── okazy pierścienia ────────────────────────────────────────── */
.okazy{display:grid;gap:0;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));
  margin-top:22px;border:1px solid var(--linia);border-radius:16px;overflow:hidden}
.ok{padding:34px 22px 20px;display:flex;flex-direction:column;align-items:center;gap:16px}
.ok-p{font-family:var(--ui);font-size:13.5px;font-weight:600;padding:11px 18px;border-radius:12px;
  border:1px solid;min-height:44px;cursor:default}
.ok-e{font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;
  text-align:center;line-height:1.7}
.ok-k{letter-spacing:.04em;text-transform:none;opacity:.8}

/* ── kolejność ────────────────────────────────────────────────── */
ol.kolej{list-style:none;padding:0;margin:22px 0 0;display:flex;flex-direction:column;gap:0}
ol.kolej li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:4px 14px;
  padding:14px 0;border-top:1px solid var(--linia)}
ol.kolej li:first-child{border-top:0}
.knr{grid-row:1/3;font-family:var(--mono);font-size:12px;color:var(--zlotoT);
  display:flex;align-items:flex-start;padding-top:2px}
ol.kolej b{font-size:14.5px}
ol.kolej span:last-child{font-size:13px;color:var(--tekst2)}

/* ── pułapka ──────────────────────────────────────────────────── */
.pulapka{background:var(--atrament);color:var(--krem);border-radius:16px;padding:26px 28px;
  margin-top:22px;display:grid;gap:0}
.pulapka .krok{display:grid;grid-template-columns:26px minmax(0,1fr);gap:14px;padding:12px 0;
  border-top:1px solid rgba(243,241,235,.14);font-size:14px;color:rgba(243,241,235,.86)}
.pulapka .krok:first-child{border-top:0}
.pulapka .nr{font-family:var(--mono);font-size:11px;color:var(--zlotoJ);padding-top:3px}
.pulapka .stopka{display:flex;gap:10px;align-items:center;margin-top:16px;padding-top:16px;
  border-top:1px solid rgba(243,241,235,.14);font-size:12.5px;color:rgba(243,241,235,.62)}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Tablica B · 08 — szkic roboczy</div>
<h1>Ognisko klawiatury i obsługa bez myszy</h1>
<p class="lead">Ta tablica zaczyna się od dobrych wiadomości, bo pomiar je przyniósł.
Serwis ma poprawną kolejność czytania, nie ma elementów udających przyciski, nie ma dodatnich
wartości tabindex — i ma dwuwarstwowy pierścień ogniska, który działa. Problem jest inny:
w skompilowanym arkuszu są <b>trzy różne rodziny</b> wskazania ogniska, a księga nie wskazuje
żadnej z nich.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Elementów ogniskowalnych</div><div class="liczba">96</div>
    <p>Na stronie cennika. Wszystkie osiągalne tabulatorem, w kolejności wynikającej z dokumentu.</p></div>
  <div class="karta"><div class="glowa">Dodatnich tabindex</div><div class="liczba">0</div>
    <p>Najczęstszy błąd kolejności czytania tu nie występuje.</p></div>
  <div class="karta"><div class="glowa">Rodzin pierścienia</div>
    <div class="liczba zla">{len(U["rodziny_pierscienia_w_arkuszu"]) - 1}</div>
    <p>Plus jedna reguła gasząca obwódkę. Wszystkie w jednym arkuszu, żadna nie jest opisana.</p></div>
  <div class="karta"><div class="glowa">Reguł ogniska</div>
    <div class="liczba">{U["regul_focus_visible"] + U["regul_focus"]}</div>
    <p>{U["regul_focus_visible"]} na <code>:focus-visible</code>, {U["regul_focus"]} na zwykłym
    <code>:focus</code> — z {U["regul_stylu_ogolem"]} reguł stylu.</p></div>
</div>

<section>
<div class="nad">Co już działa</div><h2>Osiem rzeczy, których nie trzeba naprawiać</h2>
<p class="lead">Wypisuję je, bo księga musi je utrwalić — inaczej pierwsza przebudowa widoku
zabierze je po cichu.</p>
<div class="przewin"><table>
<tr><th>Co sprawdzono</th><th>Wynik</th><th>Dlaczego to ważne</th></tr>
{zdrowe()}
</table></div>
</section>

<section>
<div class="nad">Pierścień</div><h2>Dwie warstwy, i obie są konieczne</h2>
<p class="lead">Warstwa wewnętrzna jest przerwą w barwie podłoża — oddziela pierścień od krawędzi
elementu. Warstwa zewnętrzna to samo wskazanie i to ona musi przejść próg 3 : 1 wobec tła.</p>
<div class="okazy">{okazy_pierscienia()}</div>
<p class="podpis" style="font-size:12.5px;color:var(--tekst3);margin-top:10px">
Ten sam zapis pierścienia na czterech podłożach. Rysunek powstaje z liczb ze wzorca:
halo {PI["halo"]} px, pierścień {PI["grubosc"]} px.</p>
<div class="przewin"><table>
<tr><th>Podłoże</th><th>Barwa</th><th>Pierścień wobec podłoża</th><th>Halo wobec podłoża</th><th>Ocena</th></tr>
{kontrasty()}
</table></div>
<div class="uwaga uwaga--blad">{e(U["pierscien"]["wniosek"])}</div>
<h3 style="margin-top:26px">Propozycja — barwa pierścienia idzie za podłożem</h3>
<div class="przewin"><table>
<tr><th>Podłoże</th><th>Barwa podłoża</th><th>Barwa pierścienia</th><th>Kontrast</th></tr>
{tabela_propozycji()}
</table></div>
<p class="podpis" style="font-size:12.5px;color:var(--tekst3);margin-top:10px">
Cztery podłoża, dwie barwy pierścienia, wszystkie powyżej progu — najniższa 5,62 : 1
przy wymaganych 3 : 1. Okazy powyżej narysowane są już według tej reguły.</p>
</section>

<section>
<div class="nad">Rozjazd</div><h2>Trzy rodziny wskazania w jednym arkuszu</h2>
<div class="przewin"><table>
<tr><th>Rodzina</th><th>Selektory</th><th>Co rysuje</th></tr>
{rodziny()}
</table></div>
<div class="uwaga uwaga--blad">{e(U["wniosek_o_rodzinach"])}</div>
</section>

<section>
<div class="nad">Usterki</div><h2>Cztery rzeczy do poprawienia</h2>
<div class="przewin"><table>
<tr><th>Co</th><th>Ile</th><th>Opis</th></tr>
{usterki()}
</table></div>
</section>

<section>
<div class="nad">Kolejność czytania</div><h2>Osiem przystanków tabulatora</h2>
<p class="lead">Kolejność wynika z dokumentu, nie z wartości tabindex. Wersja z pięcioma
pozycjami paska (tablica A · 08) skraca drogę do treści z czternastu przystanków do siedmiu.</p>
<ol class="kolej">{kolejnosc()}</ol>
</section>

<section>
<div class="nad">Warstwy nakładane</div><h2>Sześć kroków pułapki ogniska</h2>
<p class="lead">Każde okno modalne i każda szuflada przechodzi tę samą sekwencję. Bez niej
użytkownik klawiatury wychodzi tabulatorem poza panel i błądzi po wygaszonym tle.</p>
<div class="pulapka">
{"".join(f'<div class="krok"><span class="nr">{i + 1}</span><span>{e(p)}</span></div>' for i, p in enumerate(W["pulapka"]))}
<div class="stopka">{ZNAK_C}<span>Sekwencja obowiązuje warstwy 500–600 z drabiny w tablicy B · 06.</span></div>
</div>
</section>

<section>
<div class="nad">Klawisze</div><h2>Osiem skrótów, żadnego wymyślonego</h2>
<p class="lead">To są zachowania, których użytkownik klawiatury już się spodziewa. Produkt nie
wprowadza własnych skrótów — wprowadza kompletność tych, które są standardem.</p>
<div class="przewin"><table>
<tr><th>Klawisz</th><th>Co robi</th><th>Gdzie</th></tr>
{skroty()}
</table></div>
</section>

<section>
<div class="nad">Tokeny</div><h2>Wskazanie ogniska jako pięć wartości</h2>
<div class="blok-css"><pre>{e(css())}</pre>
<div class="stopka">{ZNAK_C}<span>Warstwa semantyczna — pod nią prymitywy barw z tablicy B · 02,
nad nią komponenty z B · 04.</span></div></div>
</section>

<section>
<div class="nad">Zasady</div><h2>Siedem reguł</h2>
<ol class="zasady">{"".join(f"<li>{e(z)}</li>" for z in W["zasady"])}</ol>
<div class="uwaga">Sześć z tych siedmiu reguł sprawdza skrypt: liczy dodatnie tabindex, elementy
bez nazwy dostępnej, punkty orientacyjne o powtórzonej nazwie, reguły gaszące obwódkę bez
zastępstwa i kontrast każdej pary podłoże–pierścień. Siódma — pułapka ogniska — wymaga
przejścia ręcznego i wchodzi na listę kontrolną przeglądu.</div>
</section>

{metryczka(U, "ognisko/ustalenia.json")}
</div></body></html>"""

(K / "ognisko.html").write_text(owin_tabele(DOK), encoding="utf-8")
(K / "ognisko.css").write_text(css() + "\n", encoding="utf-8")
print("zapisano ognisko.html", len(DOK), "znaków; ognisko.css")
