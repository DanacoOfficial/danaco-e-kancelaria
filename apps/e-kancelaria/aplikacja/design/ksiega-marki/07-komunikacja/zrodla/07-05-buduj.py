# -*- coding: utf-8 -*-
"""Rozdział VII · 7.5 — materiały prasowe.
Rozdział nie opisuje press kitu — składa go i wypisuje, co w nim jest."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa   # noqa: E402
from znak import sygnet     # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

D = json.loads((K / "dane.json").read_text(encoding="utf-8"))
WYM = json.loads((K.parent / "konstrukcja" / "wymiary.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")
PLIKI = sorted((K / "pliki").glob("*")) if (K / "pliki").is_dir() else []
WAGA = {"krytyczna": "w-kryt", "poważna": "w-pow"}
POLE = WYM["pole_ochronne"]

def ustalenia():
    return "".join(f"""<div class="ust">
  <div class="ust-glowa"><span class="waga {WAGA[u["waga"]]}">{e(u["waga"])}</span>
    <b>{e(u["co"])}</b></div>
  <code class="ust-pomiar">{e(u["pomiar"])}</code>
  <p class="ust-opis">{e(u["opis"])}</p>
</div>""" for u in D["ustalenia"])

def fakty():
    return "".join(
        f'<tr><td>{e(f["pole"])}</td><td class="mono">{e(f["wartosc"])}</td></tr>'
        for f in D["fakty"])

def zawartosc():
    return "".join(
        f'<tr><td class="mono">{e(z["katalog"])}</td><td>{e(z["co"])}</td>'
        f'<td class="szara">{e(z["uwaga"])}</td></tr>' for z in D["zawartosc"])

def wykaz_plikow():
    if not PLIKI:
        return "<tr><td colspan=3>brak</td></tr>"
    out = ""
    for p in PLIKI:
        kb = round(p.stat().st_size / 1024, 1)
        out += (f'<tr><td class="mono">{e(p.name)}</td>'
                f'<td class="mono">{p.suffix.lstrip(".").upper()}</td>'
                f'<td class="mono">{kb} kB</td></tr>')
    return out

def lista(klucz, klasa):
    return "".join(f'<li class="{klasa}">{e(x)}</li>' for x in D[klucz])

# podpis bierze barwę z podłoża, nie z domyślnej szarości:
# tekst3 na złocie jasnym daje 3,63 : 1, czyli poniżej progu dla tekstu
BARWA_PODPISU = {
    "var(--biel)": "var(--tekst3)",
    "var(--krem)": "var(--tekst3)",
    "var(--atrament)": "rgba(243,241,235,.62)",
    "var(--zlotoJ)": "var(--atrament)",
}


def okazy():
    """Cztery warianty na podłożach, dla których są przeznaczone."""
    pary = [("jasne", "var(--biel)", "powierzchnia biała"),
            ("jasne", "var(--krem)", "tło strony"),
            ("ciemne", "var(--atrament)", "tło atramentowe"),
            ("mono-czarny", "var(--zlotoJ)", "jednobarwny na barwie")]
    return "".join(
        f'<div class="ok" style="background:{tlo}">{sygnet(72, w)}'
        f'<span class="ok-e" style="color:{BARWA_PODPISU[tlo]}">'
        f'{e(opis)}</span></div>' for w, tlo, opis in pary)

DOK = glowa("Materiały prasowe") + """
.usterki{display:grid;gap:14px;margin-top:22px}
.ust{background:var(--biel);border:1px solid var(--linia);border-left:3px solid var(--blad);
  border-radius:14px;padding:18px 20px;display:grid;gap:8px}
.ust-glowa{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
.ust-glowa b{font-size:14.5px}
.waga{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;padding:3px 8px;border-radius:999px;
  white-space:nowrap}
.w-kryt{background:rgba(196,57,42,.12);color:#B33324}
.w-pow{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.ust-pomiar{font-size:11px;color:var(--zlotoT);background:var(--pow2);padding:5px 9px;
  border-radius:6px;justify-self:start;max-width:100%;overflow-wrap:anywhere}
.ust-opis{font-size:13.5px;color:var(--tekst2);line-height:1.55;max-width:74ch}

.okazy{display:grid;gap:0;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));
  margin-top:22px;border:1px solid var(--linia);border-radius:16px;overflow:hidden}
.ok{padding:30px 18px 18px;display:flex;flex-direction:column;align-items:center;gap:14px}
.ok-e{font-family:var(--mono);font-size:9.5px;letter-spacing:.11em;text-transform:uppercase;
  text-align:center}

ul.warunki{list-style:none;padding:0;margin:20px 0 0;display:grid;gap:10px}
ul.warunki li{display:grid;grid-template-columns:20px minmax(0,1fr);gap:12px;
  font-size:14px;color:var(--tekst2);line-height:1.5;align-items:start}
ul.warunki li::before{font-family:var(--mono);font-size:13px;line-height:1.4}
li.tak::before{content:"✓";color:var(--zielen600)}
li.nie::before{content:"×";color:var(--blad)}
td.szara{color:var(--tekst3);font-size:12.5px}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział VII · 7.5 — szkic roboczy</div>
<h1>Materiały prasowe</h1>
<p class="lead">Strefa dla mediów jest napisana dobrze: cztery rodzaje wsparcia, karta faktów,
propozycje tematów, deklarowany czas odpowiedzi. Ma jedną wadę — <b>press kit jest obiecany
i nie ma go do pobrania</b>. Dziennikarz pisze tekst w środę po południu, a nie następnego dnia,
kiedy przyjdzie odpowiedź z formularza.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Plików do pobrania</div><div class="liczba zla">0</div>
    <p>Na stronie zapowiadającej logo w SVG i PNG, zdjęcia zespołu, kartę faktów i zrzuty ekranu.</p></div>
  <div class="karta"><div class="glowa">Obrazów na stronie</div><div class="liczba zla">0</div>
    <p>Strona o materiałach wizualnych nie pokazuje żadnego.</p></div>
  <div class="karta"><div class="glowa">Plików w tym rozdziale</div>
    <div class="liczba">{len(PLIKI)}</div>
    <p>Wytworzonych ze źródła znaku jednym poleceniem. To jest press kit, nie jego opis.</p></div>
  <div class="karta"><div class="glowa">Pole ochronne w pliku</div>
    <div class="liczba">{POLE["udzial_szerokosci"]}%</div>
    <p>Margines wliczony w obraz — nie da się go zabrać, bo nie jest instrukcją, tylko pikselami.</p></div>
</div>

<section>
<div class="nad">Ustalenia</div><h2>Trzy rzeczy, których brakuje</h2>
<div class="usterki">{ustalenia()}</div>
<div class="uwaga">{e(D["zrodlo"])}</div>
</section>

<section>
<div class="nad">Znak dla redakcji</div><h2>Cztery warianty, każdy z polem ochronnym</h2>
<div class="okazy">{okazy()}</div>
<div class="uwaga"><b>Pole ochronne wchodzi do pliku, nie do instrukcji.</b>
Znak zajmuje {POLE["udzial_szerokosci"]} % szerokości obrazu, reszta to margines wliczony
w plik. Redakcja, która wklei taki plik obok nagłówka, dostanie właściwy odstęp bez czytania
czegokolwiek — a instrukcji dołączonej do archiwum nikt nie czyta.</div>
</section>

<section>
<div class="nad">Zawartość</div><h2>Sześć pozycji archiwum</h2>
<div class="przewin"><table>
<tr><th>Pozycja</th><th>Co zawiera</th><th>Uwaga</th></tr>
{zawartosc()}
</table></div>
</section>

<section>
<div class="nad">Wytworzone</div><h2>{len(PLIKI)} plików znaku</h2>
<p class="lead">Powstają z tego samego źródła co znak w produkcie — jednym poleceniem,
więc nie mogą się z nim rozjechać.</p>
<div class="przewin"><table>
<tr><th>Plik</th><th>Format</th><th>Wielkość</th></tr>
{wykaz_plikow()}
</table></div>
</section>

<section>
<div class="nad">Karta faktów</div><h2>Osiem wierszy, jedno źródło</h2>
<p class="lead">Te same dane, które stoją na stronie. W archiwum trafiają jako plik, żeby
dziennikarz nie przepisywał nazwy własnej ręcznie.</p>
<div class="przewin"><table>
<tr><th>Pole</th><th>Wartość</th></tr>
{fakty()}
</table></div>
</section>

<section>
<div class="nad">Warunki</div><h2>Co wolno, czego nie</h2>
<h3 style="margin-top:20px">Wolno</h3>
<ul class="warunki">{lista("wolno", "tak")}</ul>
<h3 style="margin-top:26px">Nie wolno</h3>
<ul class="warunki">{lista("nie_wolno", "nie")}</ul>
<div class="blok-css"><pre>Atrybucja obowiązkowa:

  {D["atrybucja"]["wzorzec"]}

Przy danych: {D["atrybucja"]["przy_danych"]}

# plik 00-warunki.txt leży pierwszy w archiwum alfabetycznie,
# żeby trafić na niego przed materiałami</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 7.5 — zakazy pokrywają się z katalogiem naruszeń
z tablicy C · 01, bo obowiązują tak samo wewnątrz, jak i na zewnątrz.</span></div></div>
</section>

</div></body></html>"""

(K / "materialy-prasowe.html").write_text(owin_tabele(DOK), encoding="utf-8")

# warunki jako plik do archiwum
warunki = ["WARUNKI UŻYCIA MATERIAŁÓW PRASOWYCH", "e-kancelaria.app", "", "ATRYBUCJA",
           "  " + D["atrybucja"]["wzorzec"], "  " + D["atrybucja"]["przy_danych"], "", "WOLNO"]
warunki += ["  · " + x for x in D["wolno"]]
warunki += ["", "NIE WOLNO"] + ["  · " + x for x in D["nie_wolno"]]
warunki += ["", "KONTAKT", "  " + next(f["wartosc"] for f in D["fakty"] if "Kontakt" in f["pole"])]
(K / "pliki" / "00-warunki.txt").write_text("\n".join(warunki) + "\n", encoding="utf-8")

fakty_txt = ["KARTA FAKTÓW — e-kancelaria.app", ""]
fakty_txt += [f'{f["pole"]}\t{f["wartosc"]}' for f in D["fakty"]]
(K / "pliki" / "03-karta-faktow.txt").write_text("\n".join(fakty_txt) + "\n", encoding="utf-8")

print("zapisano materialy-prasowe.html", len(DOK), "znaków; 00-warunki.txt; 03-karta-faktow.txt")
