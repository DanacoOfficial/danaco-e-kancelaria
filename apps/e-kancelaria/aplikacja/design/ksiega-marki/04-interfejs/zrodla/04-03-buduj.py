# -*- coding: utf-8 -*-
"""Tablica B · 06 — warstwy, kolejność nakładania i zachowanie okien modalnych."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa, metryczka  # noqa: E402
from znak import sygnet     # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

W = json.loads((K / "warstwy.json").read_text(encoding="utf-8"))
U = json.loads((K / "ustalenia.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")
A = U["animacja_wejscia"]

def drabina():
    n = len(W["drabina"])
    out = ""
    for i, w in enumerate(reversed(W["drabina"])):
        out += f"""<div class="pw" style="--i:{n - 1 - i}">
  <div class="pw-z">{w["z"]}</div>
  <div class="pw-plyta">
    <b>{e(w["nazwa"])}</b>
    <code>--warstwa-{e(w["klucz"])}</code>
    <span class="pw-co">{e(w["co"])}</span>
    <span class="pw-kiedy">{e(w["kiedy"])}</span>
  </div>
</div>"""
    return out

def dzis():
    out = ""
    for f in U["elementy_fixed"]:
        token = f["zapis"].startswith("token")
        out += (f'<tr><td>{e(f["nazwa"])}</td><td class="mono">{f["z"]}</td>'
                f'<td class="{"dobra-t" if token else "zle"}">{e(f["zapis"])}</td></tr>')
    return out

def kolizja20():
    return "".join(
        f'<tr><td class="mono">{e(w["element"])}</td><td class="mono">{e(w["pozycja"])}</td>'
        f'<td>{e(w["opis"])}</td></tr>' for w in U["warstwy_dzielace_wartosc_20"])

def zrodla():
    return "".join(f"<li>{e(z)}</li>" for z in U["zrodla_kontekstow"])

def zasady():
    return "".join(f"<li>{e(z)}</li>" for z in W["zasady"])

def css():
    L = [f'/* warstwy — skok {W["skok"]} */', ":root {"]
    for w in W["drabina"]:
        L.append(f'  --warstwa-{w["klucz"]}: {w["z"]};')
    L.append("}")
    L.append("")
    L.append("/* pomocnik schodzi pod przyciemnienie, gdy otwarte jest okno modalne */")
    L.append("[data-modal-otwarty] .pomocnik { z-index: calc(var(--warstwa-przyciemnienie) - 1); }")
    return "\n".join(L)

DOK = glowa("Warstwy i kolejność nakładania") + """
/* ── drabina warstw ───────────────────────────────────────────── */
.stos{position:relative;margin-top:26px;display:flex;flex-direction:column;gap:10px}
.pw{display:grid;grid-template-columns:60px minmax(0,1fr);gap:16px;align-items:stretch}
.pw-z{font-family:var(--mono);font-size:13px;font-variant-numeric:tabular-nums;color:var(--zlotoT);
  display:flex;align-items:center;justify-content:flex-end;padding-top:2px}
.pw-plyta{background:var(--biel);border:1px solid var(--linia);border-radius:12px;
  padding:14px 18px;display:grid;gap:4px;
  margin-left:calc(var(--i) * 14px);
  box-shadow:0 1px 2px rgba(12,31,20,.05), 0 calc(2px + var(--i) * 1px) calc(8px + var(--i) * 3px)
    calc(-4px - var(--i) * 1px) rgba(12,31,20,.16)}
.pw-plyta b{font-size:14.5px}
.pw-plyta code{font-size:10.5px;color:var(--zlotoT)}
.pw-co{font-size:13px;color:var(--tekst2)}
.pw-kiedy{font-size:12.5px;color:var(--tekst3);border-top:1px dashed var(--linia);
  padding-top:6px;margin-top:2px}

/* ── makieta kolizji ──────────────────────────────────────────── */
.scena{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));
  margin-top:22px}
.ekran{background:var(--pow2);border:1px solid var(--linia);border-radius:14px;overflow:hidden;
  position:relative;height:210px}
.ekran .pasekg{position:absolute;inset-inline:0;top:0;height:36px;background:var(--atrament);
  color:rgba(243,241,235,.9);font-size:11px;display:flex;align-items:center;padding-inline:14px;
  font-family:var(--mono);letter-spacing:.06em;z-index:3}
.ekran .thead{position:absolute;inset-inline:0;height:30px;background:var(--zlotoJ);
  color:var(--atrament);font-size:11px;display:flex;align-items:center;padding-inline:14px;
  font-family:var(--mono);z-index:4}
.ekran--zle .thead{top:8px;right:34%;box-shadow:0 2px 10px -4px rgba(12,31,20,.5)}
.ekran--dobrze .thead{top:44px;z-index:2}
.ekran .tresc{position:absolute;inset-inline:0;top:82px;bottom:0;padding:14px;
  font-size:12px;color:var(--tekst3);line-height:1.5}
.ekran-opis{font-size:12.5px;color:var(--tekst2);margin-top:8px}
.ekran-etyk{font-family:var(--mono);font-size:9.5px;letter-spacing:.13em;text-transform:uppercase;
  margin-bottom:8px}
.ekran-etyk.zla{color:var(--blad)}
.ekran-etyk.dobra{color:var(--zielen700)}

/* ── dymek nad przyciemnieniem ────────────────────────────────── */
.ekran .cien{position:absolute;inset:0;background:rgba(12,31,20,.55);z-index:5}
.ekran .panel{position:absolute;top:0;bottom:0;right:0;width:56%;background:var(--biel);
  z-index:6;padding:14px;font-size:11.5px;color:var(--tekst2);border-left:1px solid var(--linia)}
.ekran .dymek{position:absolute;left:12px;bottom:12px;background:var(--zlotoC);color:#fff;
  font-size:11px;padding:8px 12px;border-radius:999px;font-weight:600}
.ekran--zle2 .dymek{z-index:7}
.ekran--dobrze2 .dymek{z-index:4;opacity:.45}

.podpis{font-size:12.5px;color:var(--tekst3);margin-top:10px}
@media (max-width:640px){ .pw-plyta{margin-left:calc(var(--i) * 7px)} }
""" + f"""</style></head><body><div class="owij">

<div class="nad">Tablica B · 06 — szkic roboczy</div>
<h1>Warstwy i kolejność nakładania</h1>
<p class="lead">Księga projektowa nie ma rozdziału o warstwach. W kodzie jest ich
{len(U["wartosci_z_index"])} wartości: {", ".join(str(v) for v in U["wartosci_z_index"])} — jedna
z tokenu, pięć wpisanych wprost w moduły, jedna na dziewięćset dziewięćdziesiąt dziewięć.
Trzy różne rodzaje warstwy dzielą tę samą wartość 20.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Wartości dziś</div>
    <div class="liczba zla">{len(U["wartosci_z_index"])}</div>
    <p>Jedna z tokenu, pięć wpisanych wprost w moduły CSS. Połowa systemu i połowa liczby z ręki.</p></div>
  <div class="karta"><div class="glowa">Warstw na wartości 20</div>
    <div class="liczba zla">3</div>
    <p>Pasek górny, pasek sekcji i nagłówki tabeli. O wierzchu decyduje kolejność w drzewie
    dokumentu.</p></div>
  <div class="karta"><div class="glowa">Kontekstów bez z-index</div>
    <div class="liczba zla">{U["kontekstow_nakladania_bez_z_index"]}</div>
    <p>Rozmycia i animacje wejścia tworzą własne konteksty nakładania. To najczęstsza przyczyna
    „podniosłem z-index i nic się nie stało”.</p></div>
  <div class="karta"><div class="glowa">Poziomów w propozycji</div>
    <div class="liczba">{len(W["drabina"])}</div>
    <p>Skok {W["skok"]}, więc nową warstwę da się wstawić bez przenumerowania reszty.</p></div>
</div>

<section>
<div class="nad">Kolizja</div><h2>Trzy warstwy na jednej wartości</h2>
<div class="przewin"><table>
<tr><th>Element</th><th>Pozycja</th><th>Co to jest</th></tr>
{kolizja20()}
</table></div>
<p class="podpis">{e(U["wniosek_o_20"])}</p>
<div class="scena">
  <div><div class="ekran-etyk zla">Zakotwiczenie na zerze</div>
    <div class="ekran ekran--zle">
      <div class="thead">nagłówek tabeli · top: 0</div>
      <div class="pasekg">pasek górny · 56 px</div>
      <div class="tresc">Nagłówek tabeli kotwiczy się na zerze, czyli w pasie zajętym przez pasek
      górny. Obie warstwy mają z-index 20.</div>
    </div>
    <p class="ekran-opis">Wynik zależy od kolejności w drzewie dokumentu — a ta zmienia się
    przy każdej przebudowie widoku.</p></div>
  <div><div class="ekran-etyk dobra">Zakotwiczenie pod paskiem</div>
    <div class="ekran ekran--dobrze">
      <div class="pasekg">pasek górny · warstwa 300</div>
      <div class="thead">nagłówek tabeli · warstwa 200, top: 56 px</div>
      <div class="tresc">Nagłówek tabeli kotwiczy się od dolnej krawędzi paska i stoi
      o jeden poziom niżej.</div>
    </div>
    <p class="ekran-opis">Kolejność wynika z drabiny, nie z przypadku.</p></div>
</div>
</section>

<section>
<div class="nad">Kolizja</div><h2>Dymek pomocnika ponad przyciemnieniem</h2>
<p class="lead">{e(U["kolizja_dymka"])}</p>
<div class="scena">
  <div><div class="ekran-etyk zla">Dziś</div>
    <div class="ekran ekran--zle2">
      <div class="tresc">treść strony</div>
      <div class="cien"></div>
      <div class="panel">Szuflada sprawy<br><br>warstwa 61</div>
      <div class="dymek">💬 Zapytaj asystenta</div>
    </div>
    <p class="ekran-opis">Dymek (64) stoi ponad przyciemnieniem (60). Tło jest wygaszone,
    ale jeden element pozostaje aktywny.</p></div>
  <div><div class="ekran-etyk dobra">Propozycja</div>
    <div class="ekran ekran--dobrze2">
      <div class="tresc">treść strony</div>
      <div class="cien"></div>
      <div class="panel">Szuflada sprawy<br><br>warstwa 600</div>
      <div class="dymek">💬 Zapytaj asystenta</div>
    </div>
    <p class="ekran-opis">Pomocnik schodzi pod przyciemnienie na czas otwartego panelu.
    Jedyny wyjątek warunkowy w drabinie — i dlatego opisany.</p></div>
</div>
</section>

<section>
<div class="nad">Konteksty nakładania</div><h2>{U["kontekstow_nakladania_bez_z_index"]} kontekstów bez ani jednego z-index</h2>
<p class="lead">Nowy kontekst nakładania powstaje bez pytania o zdanie, gdy element dostaje
którąś z tych własności:</p>
<ol class="zasady">{zrodla()}</ol>
<div class="uwaga">Wewnątrz takiego kontekstu żadna wartość z-index nie wyniesie elementu ponad
rodzeństwo kontekstu — nawet 999. Dlatego warstwy z drabiny mieszkają w korzeniu dokumentu,
a nie w środku sekcji, i dlatego rozdział o warstwach musi opisywać także to, czego się
nie widzi w stylach.</div>
</section>

<section>
<div class="nad">Stan spoczynku</div><h2>Nagłówek strony maluje się jako przezroczysty</h2>
<p class="lead">{e(A["element"])} startuje ze stanu <code>{e(A["stan_poczatkowy"])}</code>.
Ruch jest sterowany skryptem, nie stylem: <code>animation: none</code>,
<code>transition-duration: 0s</code>.</p>
<div class="przewin"><table>
<tr><th>Co zmierzono</th><th>Wynik</th></tr>
<tr><td>Stan początkowy</td><td class="mono zle">{e(A["stan_poczatkowy"])}</td></tr>
<tr><td>Rodzaj ruchu</td><td>{e(A["typ"])}</td></tr>
<tr><td>Obserwacja</td><td>{e(A["obserwacja"])}</td></tr>
<tr><td>Skutek</td><td>{e(A["skutek"])}</td></tr>
</table></div>
<div class="uwaga uwaga--blad">Reguła do księgi: animacja wejścia startuje ze stanu widocznego
i tylko go modyfikuje. Element, który bez działającego skryptu nie istnieje na ekranie, nie jest
animowany — jest ukryty. Dotyczy to zwłaszcza największego elementu strony, po którym mierzy się
czas do wyświetlenia treści.</div>
</section>

<section>
<div class="nad">Drabina</div><h2>Dziesięć poziomów, skok {W["skok"]}</h2>
<p class="lead">{e(W["uzasadnienie"])}</p>
<div class="stos">{drabina()}</div>
</section>

<section>
<div class="nad">Stan zastany</div><h2>Skąd biorą się dzisiejsze wartości</h2>
<div class="przewin"><table>
<tr><th>Warstwa</th><th>z-index</th><th>Skąd wartość</th></tr>
{dzis()}
<tr><td>{e(U["pominiecie_nawigacji"]["uwaga"].split("stoi")[0].strip())}</td>
    <td class="mono">{U["pominiecie_nawigacji"]["z"]}</td>
    <td class="zle">liczba wpisana wprost</td></tr>
</table></div>
</section>

<section>
<div class="nad">Ustalenie</div><h2>Drabina tokenów już istnieje — i jest omijana</h2>
<p class="lead">W korzeniu dokumentu stoją cztery tokeny warstw. Żaden z modułów, które faktycznie
budują okna nakładane, ich nie używa.</p>
<div class="przewin"><table>
<tr><th>Token</th><th>Wartość</th><th>Kto go używa</th></tr>
<tr><td class="mono">--z-dropdown</td><td class="mono">10</td><td>nikt spośród zmierzonych elementów</td></tr>
<tr><td class="mono">--z-sticky</td><td class="mono">20</td><td class="dobra-t">pasek górny i pasek sekcji</td></tr>
<tr><td class="mono">--z-modal</td><td class="mono">40</td><td class="zle">nikt — szuflada sprawy używa 60 i 61</td></tr>
<tr><td class="mono">--z-toast</td><td class="mono">60</td><td class="zle">wartość zajęta przez przyciemnienie szuflady</td></tr>
</table></div>
<div class="uwaga uwaga--blad">Skutek wprost z liczb: powiadomienie ustawione na
<code>--z-toast</code> (60) pojawi się <b>pod</b> panelem czatu (63) i pod dymkiem (64).
Komunikat o wygaśnięciu sesji albo o nieudanym zapisie zniknie za oknem pomocnika.
Propozycja poniżej nie dokłada nowego pomysłu — porządkuje ten, który już jest, i domyka go
tak, żeby moduły nie miały powodu go omijać.</div>
</section>

<section>
<div class="nad">Tokeny</div><h2>Drabina jako dziesięć wartości</h2>
<div class="blok-css"><pre>{e(css())}</pre>
<div class="stopka">{ZNAK_C}<span>Warstwa prymitywów — obok skali odstępów z tablicy B · 05
i skali typograficznej z B · 03.</span></div></div>
</section>

<section>
<div class="nad">Zasady</div><h2>Siedem reguł</h2>
<ol class="zasady">{zasady()}</ol>
</section>

{metryczka(U, "warstwy/ustalenia.json")}
</div></body></html>"""

(K / "warstwy.html").write_text(owin_tabele(DOK), encoding="utf-8")
(K / "warstwy.css").write_text(css() + "\n", encoding="utf-8")
print("zapisano warstwy.html", len(DOK), "znaków; warstwy.css")
