# -*- coding: utf-8 -*-
"""Rozdział VIII · 8.5 — rejestr rozbieżności i decyzji."""
import json, html, pathlib, sys
from collections import Counter

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa   # noqa: E402
from znak import sygnet     # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

R = json.loads((K / "wpisy.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")
W = R["wpisy"]
LICZ_RODZ = Counter(w["rodzaj"] for w in W)
LICZ_STAN = Counter(w["stan"] for w in W)
NAZWA_RODZ = {r["klucz"]: r["nazwa"] for r in R["rodzaje"]}
STAN_KL = {"obowiązuje": "s-obow", "naprawione": "s-napr",
           "do naprawy w produkcie": "s-doprod", "czeka na decyzję": "s-czeka"}

def rodzaje():
    return "".join(
        f'<tr><td><span class="rodz r-{r["klucz"]}">{e(r["nazwa"])}</span></td>'
        f'<td>{e(r["opis"])}</td><td class="mono">{LICZ_RODZ[r["klucz"]]}</td></tr>'
        for r in R["rodzaje"])

def wpisy():
    out = ""
    for w in W:
        out += f"""<article class="wp">
  <div class="wp-lewa">
    <span class="wp-nr">{w["nr"]:02d}</span>
    <span class="wp-data">{e(w["data"])}</span>
  </div>
  <div class="wp-tresc">
    <div class="wp-glowa">
      <span class="rodz r-{w["rodzaj"]}">{e(NAZWA_RODZ[w["rodzaj"]])}</span>
      <span class="stan {STAN_KL[w["stan"]]}">{e(w["stan"])}</span>
      <span class="gdzie">{e(w["gdzie"])}</span>
    </div>
    <h3>{e(w["tytul"])}</h3>
    <p class="wp-p"><i>powód</i>{e(w["powod"])}</p>
    <p class="wp-p wp-p--skutek"><i>skutek</i>{e(w["skutek"])}</p>
  </div>
</article>"""
    return out

DOK = glowa("Rejestr rozbieżności i decyzji", wycofane=("4,19 mm", "4.19 mm")) + """
.rodz{font-family:var(--mono);font-size:9.5px;letter-spacing:.06em;padding:3px 9px;
  border-radius:999px;white-space:nowrap}
.r-wlasciciel{background:rgba(45,107,72,.14);color:var(--zielen700)}
.r-pomiar{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.r-blad{background:rgba(196,57,42,.12);color:#B33324}
.r-otwarte{background:var(--pow2);color:var(--tekst2);border:1px solid var(--linia2)}
.stan{font-family:var(--mono);font-size:9.5px;letter-spacing:.05em;color:var(--tekst3)}
.s-obow{color:var(--zielen700)}
.s-napr{color:var(--tekst3)}
.s-doprod{color:#B33324}
.s-czeka{color:var(--zlotoT)}
.gdzie{font-family:var(--mono);font-size:9.5px;color:var(--tekst3);margin-left:auto}

.rejestr{display:flex;flex-direction:column;gap:0;margin-top:24px}
.wp{display:grid;grid-template-columns:76px minmax(0,1fr);gap:18px;padding:22px 0;
  border-top:1px solid var(--linia)}
.wp:first-child{border-top:0}
.wp-lewa{display:grid;gap:3px;align-content:start}
.wp-nr{font-family:var(--display);font-size:26px;font-weight:600;line-height:1;
  color:var(--zlotoT);font-variant-numeric:tabular-nums}
.wp-data{font-family:var(--mono);font-size:10px;color:var(--tekst3)}
.wp-tresc{display:grid;gap:8px;min-width:0}
.wp-glowa{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.wp-tresc h3{font-size:17px;line-height:1.35;margin:0}
.wp-p{font-size:13.5px;color:var(--tekst2);line-height:1.55;max-width:76ch;
  border-left:2px solid var(--linia2);padding-left:12px}
.wp-p i{display:block;font-style:normal;font-family:var(--mono);font-size:9px;
  letter-spacing:.13em;text-transform:uppercase;color:var(--tekst3);margin-bottom:3px}
.wp-p--skutek{border-left-color:var(--zielen600)}
@media (max-width:600px){
  .wp{grid-template-columns:minmax(0,1fr)}
  .wp-lewa{display:flex;gap:10px;align-items:baseline}
  .wp-nr{font-size:20px}
}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział VIII · 8.5 — szkic roboczy</div>
<h1>Rejestr rozbieżności i decyzji</h1>
<p class="lead">{e(R["zasada"])}</p>

<div class="karty">
  <div class="karta"><div class="glowa">Wpisów</div><div class="liczba">{len(W)}</div>
    <p>Wszystkie z jednego dnia pracy nad tym pakietem. Rejestr rośnie razem z produktem.</p></div>
  <div class="karta"><div class="glowa">Z pomiaru</div>
    <div class="liczba">{LICZ_RODZ["pomiar"]}</div>
    <p>Ustaleń wyprowadzonych z liczby. Zmienią się, gdy zmieni się liczba.</p></div>
  <div class="karta"><div class="glowa">Błędów wykonawcy</div>
    <div class="liczba zla">{LICZ_RODZ["blad"]}</div>
    <p>Moje pomyłki, znalezione i naprawione. Zostają w rejestrze, żeby nie wróciły.</p></div>
  <div class="karta"><div class="glowa">Czeka na decyzję</div>
    <div class="liczba">{LICZ_STAN["czeka na decyzję"]}</div>
    <p>Plus {LICZ_STAN["do naprawy w produkcie"]} pozycje do naprawy po stronie produktu.</p></div>
</div>

<section>
<div class="nad">Rodzaje</div><h2>Cztery rodzaje wpisu</h2>
<div class="przewin"><table>
<tr><th>Rodzaj</th><th>Co to znaczy</th><th>Wpisów</th></tr>
{rodzaje()}
</table></div>
<div class="uwaga">Rozróżnienie ma skutek praktyczny. Decyzja właściciela wiąże księgę i nie
podlega dyskusji przy przeglądzie. Ustalenie z pomiaru wolno podważyć — nowym pomiarem.
Błąd wykonawcy zostaje w rejestrze nawet po naprawie, bo rejestr jest też listą pułapek.</div>
</section>

<section>
<div class="nad">Wpisy</div><h2>Szesnaście pozycji</h2>
<div class="rejestr">{wpisy()}</div>
</section>

<section>
<div class="nad">Zasada</div><h2>Odstępstwo bez wpisu jest błędem</h2>
<div class="blok-css"><pre>Każdy wpis ma cztery pola i żadnego więcej:

  data     kiedy zapadło
  rodzaj   decyzja właściciela · ustalenie z pomiaru · błąd wykonawcy · do rozstrzygnięcia
  powód    dlaczego — z liczbą, jeśli liczba istnieje
  skutek   co się zmienia w księdze i w produkcie

Wpis bez powodu jest nieważny.
Odstępstwo bez wpisu jest błędem, nie odstępstwem.</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 8.5 domyka tom o utrzymaniu: 8.1 tokeny,
8.2 kontrole, 8.3 lista kontrolna, 8.4 plan migracji, 8.5 rejestr.</span></div></div>
</section>

</div></body></html>"""

(K / "rejestr.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano rejestr.html", len(DOK), "znaków")
