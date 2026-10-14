# -*- coding: utf-8 -*-
"""Tablica C · 01 — konstrukcja znaku, pole ochronne i wielkości minimalne.
Wszystkie liczby pochodzą z pomiaru ścieżek (getBBox), nie z rysunku na oko."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa   # noqa: E402
from znak import sygnet, RAMA, LITERA_E, LITERA_K, BARWY   # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

G = json.loads((K / "geometria.json").read_text(encoding="utf-8"))
W = json.loads((K / "wymiary.json").read_text(encoding="utf-8"))
e = html.escape
rama = next(x for x in G["elementy"] if x["co"] == "rama")
le = next(x for x in G["elementy"] if x["co"] == "litera-e")
lk = next(x for x in G["elementy"] if x["co"] == "litera-k")
OBR = rama["obrys"]
ZEW0 = rama["x"] - OBR / 2
ZEW1 = rama["x"] + rama["w"] + OBR / 2
MARG = W["margines_wewnetrzny"]["lewy"]
ZNAK_C = sygnet(26, "ciemne", "flex:none")

def rysunek_konstrukcji():
    """Siatka konstrukcyjna: oś, margines wewnętrzny, pola liter, przewyższenie."""
    b = BARWY["jasne"]
    lit_x1 = lk["x"] + lk["w"]
    lit_y0 = min(le["y"], lk["y"])
    lit_y1 = max(le["y"] + le["h"], lk["y"] + lk["h"])
    podstawa = lk["y"] + lk["h"]
    PRZEW = W["przewyzszenie_litery_e"]
    return f"""<svg viewBox="-6 -6 92 78" class="rys" role="img"
  aria-label="Siatka konstrukcyjna znaku z osiami, marginesem wewnętrznym i polami liter">
  <defs><pattern id="krata" width="4" height="4" patternUnits="userSpaceOnUse">
    <path d="M4 0H0V4" fill="none" stroke="#E8E5DD" stroke-width=".4"/></pattern></defs>
  <rect x="-6" y="-6" width="92" height="78" fill="url(#krata)"/>

  <!-- pole ochronne -->
  <rect x="{ZEW0 - MARG:.2f}" y="{ZEW0 - MARG:.2f}"
        width="{ZEW1 - ZEW0 + 2 * MARG:.2f}" height="{ZEW1 - ZEW0 + 2 * MARG:.2f}"
        fill="none" stroke="#C4392A" stroke-width=".5" stroke-dasharray="2 2"/>

  <!-- krawędź zewnętrzna obrysu -->
  <rect x="{ZEW0:.2f}" y="{ZEW0:.2f}" width="{ZEW1 - ZEW0:.2f}" height="{ZEW1 - ZEW0:.2f}"
        fill="none" stroke="#5F7168" stroke-width=".35" stroke-dasharray="1.5 1.5"/>

  <!-- osie -->
  <path d="M32 -6V70M-6 32H68" stroke="#AE8A38" stroke-width=".35" stroke-dasharray="3 2" opacity=".8"/>

  <!-- znak -->
  <path d="{RAMA}" fill="none" stroke="{b['akcent']}" stroke-width="{OBR}" stroke-linejoin="round"/>
  <path transform="translate(17.00,44.58)" d="{LITERA_E}" fill="{b['akcent']}"/>
  <path transform="translate(29.36,44.58)" d="{LITERA_K}" fill="{b['litera']}"/>

  <!-- pola liter -->
  <rect x="{le['x']}" y="{le['y']}" width="{le['w']}" height="{le['h']}"
        fill="none" stroke="#2D6B48" stroke-width=".3" opacity=".8"/>
  <rect x="{lk['x']}" y="{lk['y']}" width="{lk['w']}" height="{lk['h']}"
        fill="none" stroke="#2D6B48" stroke-width=".3" opacity=".8"/>

  <!-- linia podstawowa i przewyższenie -->
  <path d="M12 {podstawa}H{ZEW1 + 0.8:.2f}" stroke="#2D6B48" stroke-width=".25" opacity=".9"/>
  <path d="M12 {le['y'] + le['h']}H{ZEW1 + 0.8:.2f}" stroke="#C4392A" stroke-width=".25" opacity=".9"/>
  <path d="M{lk['x']} {lit_y0}H{ZEW1 + 0.8:.2f}" stroke="#2D6B48" stroke-width=".25" opacity=".6"/>

  <!-- wymiary marginesu wewnętrznego -->
  <path d="M{ZEW0:.2f} 62H{le['x']}" stroke="#C4392A" stroke-width=".4"/>
  <path d="M{ZEW0:.2f} 60.5V63.5M{le['x']} 60.5V63.5" stroke="#C4392A" stroke-width=".4"/>
  <path d="M{lit_x1} 62H{ZEW1:.2f}" stroke="#C4392A" stroke-width=".4"/>
  <path d="M{lit_x1} 60.5V63.5M{ZEW1:.2f} 60.5V63.5" stroke="#C4392A" stroke-width=".4"/>
  <text x="{(ZEW0 + le['x']) / 2:.2f}" y="60.6" text-anchor="middle" font-family="monospace"
        font-size="1.9" fill="#C4392A">{MARG:.2f}</text>
  <text x="{(lit_x1 + ZEW1) / 2:.2f}" y="60.6" text-anchor="middle" font-family="monospace"
        font-size="1.9" fill="#C4392A">{MARG:.2f}</text>
  <text x="{ZEW0 - MARG + 0.8:.2f}" y="{ZEW0 - MARG - 0.9:.2f}" font-family="monospace"
        font-size="1.9" fill="#C4392A">pole ochronne = margines wewnętrzny</text>
  <text x="{ZEW1 + 1.2:.2f}" y="{lit_y0 + 0.7:.2f}" font-family="monospace" font-size="1.7"
        fill="#2D6B48">wierzchołek k</text>
  <text x="{ZEW1 + 1.2:.2f}" y="{podstawa + 0.7:.2f}" font-family="monospace" font-size="1.7"
        fill="#2D6B48">linia podstawowa</text>
  <text x="{ZEW1 + 1.2:.2f}" y="{le['y'] + le['h'] + 2.4:.2f}" font-family="monospace"
        font-size="1.7" fill="#C4392A">przewyższenie e · {PRZEW}</text>
</svg>"""

def skala_rzeczywista():
    """Znak w wielkościach ekranowych z tabeli — bez zmyśleń, prosto z liczb."""
    out = ""
    for m in W["minima"]:
        if m["jednostka"] != "px":
            continue
        px = int(round(m["wielkosc"]))
        out += f"""<div class="sk">
  <div class="sk-p">{sygnet(px, "jasne")}</div>
  <div class="sk-o"><b>{px} px</b><span>{e(m["zastosowanie"].split("—")[-1].strip())}</span>
    <code>obrys {m["obrys"]} px · e {m["litera_e"]} px</code></div>
</div>"""
    return out

def tabela_minimow():
    out = ""
    for m in W["minima"]:
        j = m["jednostka"]
        out += (f'<tr><td>{e(m["zastosowanie"])}</td>'
                f'<td class="mono">{m["wielkosc"]:g} {j}</td>'
                f'<td class="mono">{m["obrys"]:g} {j}</td>'
                f'<td class="mono">{m["litera_e"]:g} {j}</td>'
                f'<td>{e(m["uwaga"])}</td></tr>')
    return out

ZAKAZY = [
 ("kafel", "Kafel albo płytka pod sygnetem", "Decyzja właściciela marki z 3 września 2026: "
  "znak występuje bez kafla we wszystkich materiałach i w sieci."),
 ("podswietlenie", "Podświetlenie, poświata, apla pod znakiem", "To samo — apla wraca tylnymi "
  "drzwiami jako „delikatne tło pod logo”. Nie wraca."),
 ("cien", "Cień rzucany przez znak", "Znak jest rysunkiem, nie przedmiotem. Cień dokłada mu "
  "grubości, której nie ma."),
 ("obrot", "Obrót, pochylenie, odbicie", "Znak stoi prosto. Zawsze."),
 ("proporcje", "Zmiana proporcji", "Skalowanie wyłącznie równomierne. Rama jest kwadratem."),
 ("przerysowanie", "Zmiana grubości obrysu", "Obrys to 4,38 % szerokości znaku i nie jest "
  "wartością dowolną — przy innej grubości znak przestaje działać w małych wielkościach."),
]

def zakazy():
    return "".join(
        f'<div class="zak"><div class="zak-r zak-r--{k}">{sygnet(46, "jasne")}</div>'
        f'<b>{e(t)}</b><span>{e(o)}</span></div>' for k, t, o in ZAKAZY)

WY = W["wysrodkowanie"]

DOK = glowa("Konstrukcja znaku i wielkości minimalne") + """
.rys{width:100%;max-width:640px;height:auto;display:block;margin:0 auto}
.pojemnik{background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:26px 24px;margin-top:22px}
.legenda{display:flex;flex-wrap:wrap;gap:16px;margin-top:18px;font-size:12px;color:var(--tekst3);
  justify-content:center}
.legenda i{display:inline-block;width:20px;height:0;border-top-width:2px;border-top-style:dashed;
  margin-right:6px;vertical-align:middle}

/* ── skala rzeczywista ────────────────────────────────────────── */
.skale{display:flex;flex-wrap:wrap;gap:28px;align-items:flex-end;margin-top:22px;
  background:var(--biel);border:1px solid var(--linia);border-radius:16px;padding:28px 26px}
.sk{display:flex;flex-direction:column;gap:12px;align-items:center}
.sk-p{display:flex;align-items:flex-end;min-height:52px}
.sk-o{text-align:center;display:grid;gap:2px}
.sk-o b{font-family:var(--mono);font-size:13px;color:var(--atrament)}
.sk-o span{font-size:12px;color:var(--tekst2)}
.sk-o code{font-size:10px;color:var(--tekst3)}

/* ── zakazy ───────────────────────────────────────────────────── */
.zakazy{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));
  margin-top:22px}
.zak{background:var(--biel);border:1px solid var(--linia);border-radius:14px;padding:18px;
  display:grid;gap:8px;justify-items:center;text-align:center}
.zak b{font-size:13.5px}
.zak span{font-size:12.5px;color:var(--tekst2);line-height:1.5}
.zak-r{position:relative;width:76px;height:62px;display:flex;align-items:center;justify-content:center;
  border-radius:10px}
.zak-r::after{content:"";position:absolute;inset:0;border-radius:10px;
  background:linear-gradient(to bottom right,transparent calc(50% - 1px),
    var(--blad) calc(50% - 1px) calc(50% + 1px),transparent calc(50% + 1px))}
.zak-r--kafel{background:var(--zlotoJ)}
.zak-r--podswietlenie{background:radial-gradient(circle,rgba(174,138,56,.45),transparent 70%)}
.zak-r--cien svg{filter:drop-shadow(0 4px 6px rgba(12,31,20,.5))}
.zak-r--obrot svg{transform:rotate(-14deg)}
.zak-r--proporcje svg{transform:scaleX(1.4)}
.zak-r--przerysowanie svg path[stroke]{stroke-width:5}

.blok-css .stopka code{color:var(--zlotoJ)}
.para{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));
  margin-top:22px}
.pole{border-radius:16px;padding:30px;display:flex;align-items:center;justify-content:center;
  min-height:130px}
.pole--jasne{background:var(--biel);border:1px solid var(--linia)}
.pole--krem{background:var(--krem);border:1px solid var(--linia)}
.pole--ciemne{background:var(--atrament)}
.pole--zloto{background:var(--zlotoJ)}
.pod{font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--tekst3);margin-top:8px;text-align:center}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Tablica C · 01 — szkic roboczy</div>
<h1>Konstrukcja znaku</h1>
<p class="lead">Znak jest narysowany dobrze i pomiar to potwierdza: litery są wyśrodkowane
w ramie z odchyłką {WY["odchylka_x"]} jednostki w poziomie i {WY["odchylka_y"]:g} w pionie,
a margines wewnętrzny wynosi {W["margines_wewnetrzny"]["lewy"]} po lewej i
{W["margines_wewnetrzny"]["prawy"]} po prawej. Ta tablica nie poprawia rysunku — wyprowadza
z niego regułę pola ochronnego i wielkości minimalnych, żeby nikt nie musiał ich zgadywać.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Odchyłka wyśrodkowania</div>
    <div class="liczba">{WY["odchylka_x"]}</div>
    <p>Jednostki w poziomie, {WY["odchylka_y"]:g} w pionie. Przy szerokości znaku
    {W["szerokosc_znaku_w_jednostkach"]} jednostek to jedna dziesięciotysięczna.</p></div>
  <div class="karta"><div class="glowa">Margines wewnętrzny</div>
    <div class="liczba">{W["margines_wewnetrzny"]["udzial"]}%</div>
    <p>Szerokości znaku, po obu stronach identycznie. To z tej liczby bierze się pole ochronne.</p></div>
  <div class="karta"><div class="glowa">Udział obrysu</div>
    <div class="liczba">{W["udzial_obrysu"]}%</div>
    <p>Szerokości znaku. Ta jedna liczba wyznacza wszystkie wielkości minimalne.</p></div>
  <div class="karta"><div class="glowa">Przewyższenie litery e</div>
    <div class="liczba">{W["przewyzszenie_litery_e"]}</div>
    <p>Jednostki poniżej linii podstawowej litery k. Poprawka optyczna dla kształtu okrągłego —
    zamierzona, nie do wyrównania.</p></div>
</div>

<section>
<div class="nad">Siatka</div><h2>Co wynika z rysunku</h2>
<div class="pojemnik">{rysunek_konstrukcji()}
<div class="legenda">
  <span><i style="border-color:#C4392A"></i>pole ochronne i margines wewnętrzny</span>
  <span><i style="border-color:#5F7168"></i>krawędź zewnętrzna obrysu</span>
  <span><i style="border-color:#AE8A38"></i>osie</span>
  <span><i style="border-color:#2D6B48;border-top-style:solid"></i>pola liter i linia podstawowa</span>
</div></div>
<div class="uwaga"><b>Reguła pola ochronnego.</b> {e(W["pole_ochronne"]["regula"])}
Wynosi ono {W["pole_ochronne"]["jednostek"]} jednostki, czyli
{W["pole_ochronne"]["udzial_szerokosci"]} % szerokości znaku — dokładnie tyle, ile znak zostawia
w środku między obrysem a literą. Regułę da się zastosować bez linijki: <b>odstęp na zewnątrz
równa się odstępowi w środku</b>. W polu ochronnym nie stoi nic — ani tekst, ani krawędź strony,
ani inny znak.</div>
</section>

<section>
<div class="nad">Skala</div><h2>Znak w wielkościach ekranowych, w skali 1 : 1</h2>
<p class="lead">Poniżej znak narysowany dokładnie w wielkościach z tabeli. Jeśli patrzysz na to
na ekranie, patrzysz na rzeczywistą wielkość minimalną.</p>
<div class="skale">{skala_rzeczywista()}</div>
<div class="przewin"><table>
<tr><th>Zastosowanie</th><th>Wielkość</th><th>Obrys</th><th>Litera „e”</th><th>Skąd ta liczba</th></tr>
{tabela_minimow()}
</table></div>
<div class="uwaga">Minimum ekranowe wypada z pomiaru na {W["minima"][0]["wielkosc"]} px.
Księga znaku podaje w tabeli 7.1 wartość 24 px — pomiar ją potwierdza i pokazuje, że jest
lekko zapasowa, czyli dobrana rozsądnie. Zostaje bez zmian.</div>
</section>

<section>
<div class="nad">Podłoża</div><h2>Cztery tła, dwa warianty barwne</h2>
<p class="lead">Znak bez kafla na każdym z dopuszczonych podłoży. Na jasnych — złoto 700
i zieleń 700; na atramencie — złoto 500 i krem.</p>
<div class="para">
  <div><div class="pole pole--jasne">{sygnet(64, "jasne")}</div>
    <div class="pod">powierzchnia biała</div></div>
  <div><div class="pole pole--krem">{sygnet(64, "jasne")}</div>
    <div class="pod">tło strony</div></div>
  <div><div class="pole pole--ciemne">{sygnet(64, "ciemne")}</div>
    <div class="pod">tło atramentowe</div></div>
  <div><div class="pole pole--zloto">{sygnet(64, "mono-czarny")}</div>
    <div class="pod">złoto jasne — wariant jednobarwny</div></div>
</div>
</section>

<section>
<div class="nad">Zakazy</div><h2>Sześć rzeczy, których się nie robi</h2>
<div class="zakazy">{zakazy()}</div>
<div class="uwaga uwaga--blad">Pierwsze dwa zakazy są nowe i zastępują rozdział 8.3 księgi znaku.
Kafel i podświetlenie znikają nie dlatego, że są brzydkie, tylko dlatego, że są obejściem:
pojawiały się tam, gdzie znak nie miał kontrastu. Kontrast rozwiązuje dobór barwy wariantu,
a nie płytka pod spodem.</div>
</section>

<section>
<div class="nad">Wytwarzanie</div><h2>Znak powstaje ze skryptu, nie z pliku</h2>
<p class="lead">Wszystkie warianty w tej tablicy wyszły z jednej funkcji, która przyjmuje
wielkość i nazwę podłoża. Nie ma czterech plików, które mogą się rozjechać — jest jedno źródło
i cztery wywołania.</p>
<div class="blok-css"><pre>sygnet(rozmiar=32, tlo="jasne")     # pasek nawigacji
sygnet(rozmiar=48, tlo="ciemne")    # stopka i materiały na atramencie
sygnet(rozmiar=64, tlo="mono-czarny")   # druk jednobarwny, faks, pieczęć
sygnet(rozmiar=64, tlo="mono-bialy")    # nadruk na ciemnym materiale

# geometria mierzona, nie przyjęta:
# szerokość znaku po obrysie   {W["szerokosc_znaku_w_jednostkach"]} jednostki
# udział obrysu                {W["udzial_obrysu"]} %
# margines wewnętrzny          {W["margines_wewnetrzny"]["lewy"]} = pole ochronne</pre>
<div class="stopka">{ZNAK_C}<span>Skrypt <code>znak.py</code> i pomiar <code>zmierz.cjs</code>
wchodzą do pakietu razem z tą tablicą.</span></div></div>
</section>

</div></body></html>"""

(K / "konstrukcja-znaku.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano konstrukcja-znaku.html", len(DOK), "znaków")
