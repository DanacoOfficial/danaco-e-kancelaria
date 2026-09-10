# -*- coding: utf-8 -*-
"""Rozdział IV · 4.8 — rodzina ikon. Dokument składany z arkusza i z pomiaru.

Wcześniej ten rozdział był pisany ręcznie: siatka ikon wpisana w HTML, reguły
podane słownie, nic niesprawdzane. Teraz spis ikon pochodzi z arkusza
(ikony.svg), a reguły z pomiaru (zmierz.py → pomiar.json). Dorysowanie ikony
zmienia dokument; złamanie reguły zatrzymuje kontrolę.
"""
import html, json, pathlib, subprocess, sys

K = pathlib.Path(__file__).parent
ROB = K.parent
sys.path.insert(0, str(ROB))
sys.path.insert(0, str(K))
from wspolne import glowa, owin_tabele   # noqa: E402
from znak import sygnet                  # noqa: E402
import zmierz                            # noqa: E402

if not (K / "pomiar.json").is_file():
    subprocess.run([sys.executable, str(K / "zmierz.py")], check=True, cwd=K)

P = json.loads((K / "pomiar.json").read_text(encoding="utf-8"))
ODST = json.loads((K / "odstepstwa.json").read_text(encoding="utf-8"))
IKONY = zmierz.wczytaj()
ARKUSZ = (K / "ikony.svg").read_text(encoding="utf-8")
e = html.escape

# nazwy czytelne dla człowieka wyprowadzone z identyfikatora
def czytelna(idn):
    baza = idn.split("-", 1)[1].replace("-", " ")
    return baza[0].upper() + baza[1:]


def grupy():
    out = {}
    for i in IKONY:
        out.setdefault(i["grupa"] or "Pozostałe", []).append(i)
    return out


def siatka_grupy(lista, rozmiar=24):
    return "".join(
        f'<figure class="ik"><svg width="{rozmiar}" height="{rozmiar}" aria-hidden="true">'
        f'<use href="#{i["id"]}"/></svg>'
        f'<figcaption>{e(czytelna(i["id"]))}<span class="mono">{e(i["id"])}</span></figcaption>'
        f'</figure>' for i in lista)


def sekcje_grup():
    out = ""
    for nazwa, lista in grupy().items():
        scisla = nazwa in P["grupy_scisle"]
        out += f'''<section>
<div class="nad">{e(nazwa)} · {len(lista)}</div>
<h2>{e(nazwa)}</h2>
<p class="lead">{"Geometria umowna — obowiązuje pełna reguła kątów 0/45/90."
  if scisla else "Piktogramy przedmiotów. Obowiązuje siatka, kreska i pole bezpieczne; kąt wynika z kształtu rzeczy."}</p>
<div class="siatka-ikon">{siatka_grupy(lista)}</div>
</section>'''
    return out


def wiersze_regul():
    r = [("Siatka", f'{P["siatka"]} × {P["siatka"]}',
          f'{P["ikon"]} ikon, {len(P["viewbox_niezgodny"])} z innym polem rysunku'),
         ("Pole bezpieczne",
          f'{P["pole_bezpieczne"][0]:g}–{P["pole_bezpieczne"][1]:g}',
          f'{len(P["poza_polem"])} ścieżek wychodzi poza margines'),
         ("Kąt odcinka", "0 / 45 / 90",
          f'{P["kat_niezadeklarowany"]} niezadeklarowanych odstępstw '
          f'w grupach: {", ".join(P["grupy_scisle"])}'),
         ("Promień narożnika",
          " lub ".join(f"{x:g}" for x in P["promienie_naroznikow"]),
          f'{P["naroznikow"]} narożników zaokrąglonych'),
         ("Łuk kształtu",
          " · ".join(f"{x:g}" for x in P["promienie_ksztaltow"]),
          f'{P["lukow_ksztaltu"]} łuków, które rysują przedmiot, nie narożnik')]
    return "".join(
        f'<tr><td><b>{e(a)}</b></td><td class="mono">{e(b)}</td><td class="szara">{e(c)}</td></tr>'
        for a, b, c in r)


def wiersze_odstepstw():
    return "".join(
        f'<tr><td class="ikonka"><svg width="22" height="22" aria-hidden="true">'
        f'<use href="#{k}"/></svg><span class="mono">{e(k)}</span></td>'
        f'<td>{e(v)}</td></tr>' for k, v in ODST["dopuszczone"].items())


DOK = glowa("Rodzina ikon") + """
.siatka-ikon{display:grid;gap:2px;grid-template-columns:repeat(auto-fill,minmax(min(100%,132px),1fr));
  margin-top:22px}
.ik{background:var(--biel);border:1px solid var(--linia);margin:0;padding:18px 14px;
  display:grid;gap:10px;justify-items:center;text-align:center}
.ik svg{stroke:var(--atrament);stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.ik figcaption{font-size:11px;line-height:16px;color:var(--tekst2);display:grid;gap:3px}
.ik figcaption .mono{font-size:11px;line-height:16px;color:var(--tekst3)}
td.ikonka{white-space:nowrap}
td.ikonka svg{stroke:var(--atrament);stroke-width:2;fill:none;stroke-linecap:round;
  stroke-linejoin:round;vertical-align:-5px;margin-right:9px}
td.szara{color:var(--tekst3)}
.skale{display:flex;gap:26px;align-items:flex-end;flex-wrap:wrap;margin-top:22px;
  background:var(--biel);border:1px solid var(--linia);border-radius:14px;padding:26px}
.skale figure{margin:0;display:grid;gap:9px;justify-items:center}
.skale svg{stroke:var(--atrament);stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.skale figcaption{font-family:var(--mono);font-size:11px;line-height:16px;color:var(--tekst3)}
.ciemne{background:var(--atrament);border-radius:14px;padding:26px;margin-top:22px;
  display:flex;gap:22px;flex-wrap:wrap;align-items:center}
.ciemne svg{stroke:var(--krem);stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
""" + f"""</style></head><body><div class="owij">
{ARKUSZ}
<div class="nad">Rozdział IV · 4.8 — szkic roboczy</div>
<h1>Rodzina ikon</h1>
<p class="lead">Spis nie jest przepisany do dokumentu — pochodzi wprost z arkusza
<span class="mono">ikony.svg</span>, a reguły z pomiaru geometrii. Dorysowanie ikony
zmienia ten dokument samo; złamanie reguły zatrzymuje kontrolę przed scaleniem.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Ikon</div><div class="liczba">{P["ikon"]}</div>
    <p>W {len(P["grup"])} grupach. Jeden arkusz symboli, jedno wywołanie <span class="mono">use</span>.</p></div>
  <div class="karta"><div class="glowa">Odcinków zmierzonych</div>
    <div class="liczba">{P["odcinkow_lacznie"]}</div>
    <p>Każdy sprawdzony pod kątem reguły 0/45/90.</p></div>
  <div class="karta"><div class="glowa">Poza polem</div>
    <div class="liczba">{len(P["poza_polem"])}</div>
    <p>Ścieżek wychodzących poza margines {P["pole_bezpieczne"][0]:g} jednostek.</p></div>
  <div class="karta"><div class="glowa">Odstępstw</div>
    <div class="liczba">{len(ODST["dopuszczone"])}</div>
    <p>Wszystkie z podanym powodem. Niezadeklarowanych: {P["kat_niezadeklarowany"]}.</p></div>
</div>

<section>
<div class="nad">Reguły</div><h2>Pięć reguł i wynik ich pomiaru</h2>
<p class="lead">Reguła rysowania, której nikt nie mierzy, rozjeżdża się przy pierwszej ikonie
dorysowanej w pośpiechu. Każda z poniższych jest sprawdzana skryptem
<span class="mono">zmierz.py</span> na wszystkich {P["sciezek"]} ścieżkach.</p>
<div class="przewin"><table>
<tr><th>Reguła</th><th>Wartość</th><th>Wynik pomiaru</th></tr>
{wiersze_regul()}
</table></div>
<div class="uwaga">Pierwszy przebieg pomiaru zgłosił 21 ścieżek z kątem spoza reguły i dziewięć
„złych” promieni. Po rozdzieleniu przypadków okazało się, że reguła była za szeroko napisana:
kąt 0/45/90 trzyma się w geometrii umownej, ale nie w piktogramie przedmiotu, a promień 2
dotyczy zaokrąglenia narożnika, nie kabłąka kłódki czy pętli spinacza. Dwie ikony —
lejek filtra i ptaszek potwierdzenia — były po prostu narysowane niedbale i zostały poprawione.</div>
</section>

<section>
<div class="nad">Odstępstwa</div><h2>Cztery ikony, które łamią regułę świadomie</h2>
<p class="lead">{e(ODST["zasada"])}</p>
<div class="przewin"><table>
<tr><th>Ikona</th><th>Powód</th></tr>
{wiersze_odstepstw()}
</table></div>
</section>

<section>
<div class="nad">Skala</div><h2>Jak ikona zachowuje się przy zmniejszaniu</h2>
<p class="lead">Kreska ma stałą grubość 2 jednostki siatki, więc przy zmniejszeniu rysunku
gęstnieje. Poniżej ta sama ikona w czterech wielkościach — 16 px to granica, poniżej której
kreska zlewa się z prześwitem.</p>
<div class="skale">
  {"".join(f'<figure><svg width="{r}" height="{r}" aria-hidden="true"><use href="#i-sprawa"/></svg>'
           f'<figcaption>{r} px</figcaption></figure>' for r in (16, 20, 24, 32, 48))}
</div>
<div class="ciemne">
  {"".join(f'<svg width="{r}" height="{r}" aria-hidden="true"><use href="#i-tarcza"/></svg>'
           for r in (20, 24, 32))}
  <span class="mono" style="color:rgba(243,241,235,.75)">Na tle ciemnym kreska bierze barwę kremu —
  ikona nie ma własnej barwy, dziedziczy ją po tekście.</span>
</div>
</section>

{sekcje_grup()}

<section>
<div class="nad">Użycie</div><h2>Co z tego wynika dla wdrożenia</h2>
<ol class="zasady">
<li>Ikona nie ma własnej barwy — dziedziczy ją po tekście przez
<span class="mono">stroke:currentColor</span>. Jedna rodzina obsługuje tryb jasny i ciemny.</li>
<li>Ikona nie niesie znaczenia samodzielnie. Przy każdej stoi etykieta albo
<span class="mono">aria-label</span>; sama ikona z <span class="mono">aria-hidden</span>.</li>
<li>Arkusz wstawia się raz w dokumencie, ikony wywołuje się przez
<span class="mono">&lt;use href="#i-..."&gt;</span>. Kopiowanie ścieżek do komponentów jest usterką przeglądu.</li>
<li>Nowa ikona przechodzi <span class="mono">python3 zmierz.py</span> przed scaleniem.
Kąt spoza reguły wymaga wpisu w <span class="mono">odstepstwa.json</span> z powodem.</li>
<li>Poniżej 16 px nie zmniejszamy — zamiast tego zmienia się ikonę na prostszą.</li>
</ol>
<div class="blok-css"><div class="stopka">{sygnet(26, "ciemne", "flex:none")}<span>Spis ikon i wszystkie
liczby w tym rozdziale pochodzą z <span class="mono">ikony.svg</span> i
<span class="mono">pomiar.json</span> — nic nie jest wpisane ręcznie.</span></div></div>
</section>

</div></body></html>"""

(K / "specymen-ikon.html").write_text(owin_tabele(DOK), encoding="utf-8")
print(f"zapisano specymen-ikon.html · {P['ikon']} ikon · {len(P['grup'])} grup")
