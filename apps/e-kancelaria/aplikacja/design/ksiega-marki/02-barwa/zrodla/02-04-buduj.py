# -*- coding: utf-8 -*-
"""Rozdział II · 2.4 — barwa w druku. Tablica składana z druk.json."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
ROB = K.parent
sys.path.insert(0, str(ROB))
from wspolne import glowa, owin_tabele   # noqa: E402
from znak import sygnet                  # noqa: E402
from konstrukcja_dane import MINIMUM_OFFSET  # noqa: E402  (patrz niżej)

D = json.loads((K / "druk.json").read_text(encoding="utf-8"))
e = html.escape
B, PARY = D["barwy"], D["pary"]


def pl(x, miejsc=2):
    return f"{x:.{miejsc}f}".replace(".", ",")


def wiersze_barw():
    out = ""
    for nazwa, d in B.items():
        L, a, b = d["lab"]
        C = d["lch"][1]
        pw, npw = d["zasieg"]["powlekany"], d["zasieg"]["niepowlekany"]
        znacznik = ("w zasięgu obu" if pw["miesci_sie"] and npw["miesci_sie"]
                    else "poza zasięgiem niepowlekanego" if pw["miesci_sie"]
                    else "poza zasięgiem obu")
        klasa = "dobra-t" if pw["miesci_sie"] and npw["miesci_sie"] else "zle"
        out += (f'<tr><td><span class="plamka" style="background:{d["hex"]}"></span>{e(nazwa)}</td>'
                f'<td class="mono">{d["hex"]}</td>'
                f'<td class="mono">{pl(L)} / {pl(a)} / {pl(b)}</td>'
                f'<td class="mono">{pl(C, 1)}</td>'
                f'<td class="{klasa}">{znacznik}</td></tr>')
    return out


def wiersze_par(ile=6):
    out = ""
    for p in PARY[:ile]:
        out += (f'<tr><td>{e(p["a"])}</td><td>{e(p["b"])}</td>'
                f'<td class="mono {"dobra-t" if p["rozroznialne"] else "zle"}">{pl(p["delta_e00"])}</td>'
                f'<td class="szara">{"rozróżnialne" if p["rozroznialne"] else "zlewają się"}</td></tr>')
    return out


def wiersze_tolerancji():
    return "".join(
        f'<tr><td>{e(n)}</td><td class="mono">ΔE₀₀ ≤ {pl(v, 1)}</td>'
        f'<td class="szara">{e(op)}</td></tr>'
        for (n, v), op in zip(D["tolerancje"].items(), [
            "Znak rozpoznaje się z odległości — różnicy w tej klasie nie widać przy porównaniu bok w bok.",
            "Elementy oglądane z bliska, ale nie niosące rozpoznania marki.",
            "Zdjęcia i tła — tolerancja szersza, bo barwa nie jest tu nośnikiem znaczenia."]))


def podmiany():
    out = ""
    for n, d in D["podmiany"].items():
        out += f'''<div class="podm">
  <div class="podm-pas">
    <span class="podm-pole" style="background:{d["z"]}"></span>
    <span class="podm-strzalka mono">→</span>
    <span class="podm-pole" style="background:{d["na"]};outline:1px solid var(--linia2)"></span>
    <span class="podm-de mono">ΔE₀₀ {pl(d["delta_e00"])}</span>
  </div>
  <b>{e(n)}</b>
  <p>{e(d["uwaga"])}</p>
</div>'''
    return out


DOK = glowa("Barwa w druku — CMYK i Pantone") + """
.plamka{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:9px;
  vertical-align:-1px;outline:1px solid rgba(12,31,20,.14)}
.podmiany{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));
  margin-top:22px}
.podm{background:var(--biel);border:1px solid var(--linia);border-radius:14px;padding:20px;
  display:grid;gap:9px;align-content:start}
.podm-pas{display:flex;align-items:center;gap:11px}
.podm-pole{width:44px;height:30px;border-radius:6px;flex:none}
.podm-strzalka{color:var(--tekst3);font-size:15px}
.podm-de{margin-left:auto;font-size:12.5px;color:var(--blad);font-weight:600}
.podm p{font-size:13px;color:var(--tekst2);line-height:1.5}
.recepta{background:var(--biel);border-left:3px solid var(--zielen600);padding:22px 24px;
  margin-top:22px}
.recepta ol{margin:12px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:9px;
  font-size:14px;color:var(--tekst2);max-width:74ch}
.recepta b{font-family:var(--display);font-size:19px;font-weight:600}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział II · 2.4 — szkic roboczy</div>
<h1>Barwa w druku</h1>
<p class="lead">Rozdział powstał bez decyzji właściciela marki i przyjmuję w nim jedno
założenie, które wypada powiedzieć wprost: <b>nie podaję rozkładów CMYK ani numerów
Pantone</b> — i uważam, że księga nie powinna ich podawać, dopóki nie ma odbitki próbnej.
Ta sama czwórka liczb CMYK daje inną barwę na papierze powlekanym i niepowlekanym,
przy innym rastrze i innym naświetlaniu. Księga, która podaje „zieleń: C80 M30 Y70 K60”
i nic poza tym, przerzuca na drukarnię decyzję, którą sama powinna podjąć.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Barw na papierze</div><div class="liczba">{len(B)}</div>
    <p>Reszta palety żyje wyłącznie na ekranie i nie ma wzorca drukarskiego.</p></div>
  <div class="karta"><div class="glowa">Najbliższa para</div>
    <div class="liczba">{pl(D["najblizsza_para"]["delta_e00"], 1)}</div>
    <p>ΔE₀₀ między dwiema najbliższymi barwami marki. Próg rozróżnialności
    to {pl(D["prog_rozroznialnosci"], 0)}.</p></div>
  <div class="karta"><div class="glowa">Poza zasięgiem</div>
    <div class="liczba zla">{len(D["poza_zasiegiem"]["niepowlekany"])}</div>
    <p>Barwa nie wychodzi z farb procesowych na papierze niepowlekanym.</p></div>
  <div class="karta"><div class="glowa">Koszt skrótu</div>
    <div class="liczba zla">{pl(D["podmiany"]["atrament zastąpiony czernią K100"]["delta_e00"], 1)}</div>
    <p>ΔE₀₀ przy zastąpieniu atramentu marki czystą czernią. To już inna barwa.</p></div>
</div>

<section>
<div class="nad">Wzorzec</div><h2>Lab zamiast CMYK</h2>
<p class="lead">Lab opisuje barwę, a nie sposób jej wydrukowania — i dlatego nadaje się
na wzorzec. Drukarnia dobiera farby i profil pod swoją maszynę i swój papier, a odbiera
się gotowe, mierząc odbitkę spektrofotometrem względem tych liczb.
Przeliczenie: <span class="mono">{e(D["metoda"])}</span>.</p>
<div class="przewin"><table>
<tr><th>Barwa</th><th>sRGB</th><th>L* / a* / b*</th><th>Chroma C*</th><th>Zasięg farb procesowych</th></tr>
{wiersze_barw()}
</table></div>
<div class="uwaga uwaga--blad">Czerwień sygnału ma chromę {pl(B["czerwień sygnału"]["lch"][1], 1)}
przy granicy {pl(D["granica_chromy"]["niepowlekany"], 0)} dla papieru niepowlekanego. Na takim
papierze wyjdzie przygaszona i przestanie być sygnałem. Trzy wyjścia, do wyboru właściciela:
farba dodatkowa, zmiana papieru albo świadoma zgoda na to, że w drukach na papierze
niepowlekanym rolę sygnału przejmuje forma — ramka i etykieta — a nie barwa.
Trzecie wyjście jest zgodne z zasadą z rozdziału 2.3 i nic nie kosztuje.</div>
</section>

<section>
<div class="nad">Odbiór</div><h2>Tolerancja, bez której wzorzec jest życzeniem</h2>
<p class="lead">Wzorzec bez tolerancji nie daje się wyegzekwować: każda odbitka różni się
od wzorca, pytanie tylko o ile. Trzy klasy, zależnie od tego, co barwa niesie.</p>
<table>
<tr><th>Klasa</th><th>Tolerancja</th><th>Dlaczego tyle</th></tr>
{wiersze_tolerancji()}
</table>
</section>

<section>
<div class="nad">Rozróżnialność</div><h2>Które pary barw przetrwają druk</h2>
<p class="lead">Dwie barwy marki, które na ekranie są osobne, w druku mogą się zlać.
Liczymy to ΔE₀₀ i sprawdzamy przy każdej parze — sześć par najbliższych sobie.</p>
<div class="przewin"><table>
<tr><th>Barwa</th><th>Barwa</th><th>ΔE₀₀</th><th>Wynik</th></tr>
{wiersze_par()}
</table></div>
<p class="lead">Wszystkie pary przechodzą próg {pl(D["prog_rozroznialnosci"], 0)} — najbliższa
z zapasem prawie dwukrotnym. To wynik pomiaru, nie założenie: para zieleni 700 i 600 była
jedyną, co do której miałem wątpliwość.</p>
</section>

<section>
<div class="nad">Skróty</div><h2>Dwie propozycje, które padną w drukarni</h2>
<p class="lead">Obie są rozsądne z jej strony — mniej farby, mniej pracy — i obie zmieniają
barwę marki. Zamiast zakazywać ich w ciemno, podajemy cenę.</p>
<div class="podmiany">{podmiany()}</div>
</section>

<section>
<div class="nad">Procedura</div><h2>Jak dobrać farbę dodatkową, skoro nie podajemy numeru</h2>
<div class="recepta">
<b>Numer farby wybiera się przy wachlarzu, nie przy monitorze</b>
<ol>
<li>Drukarnia dostaje wartości Lab z tabeli wyżej i klasę tolerancji dla danego elementu.</li>
<li>Dobiera kandydatów z własnego wachlarza — pod papier, na którym ma drukować,
w oświetleniu D50 i przy obserwatorze 2°, bo przy innym świetle wybór wyjdzie inny.</li>
<li>Mierzy kandydatów spektrofotometrem i zwraca zmierzone Lab oraz ΔE₀₀ względem wzorca.</li>
<li>Przyjmujemy kandydata, którego ΔE₀₀ mieści się w tolerancji klasy. Numer farby
wpisujemy do księgi <b>po</b> tym pomiarze — razem z nazwą papieru, przy którym został dobrany.</li>
<li>Ten sam numer na innym papierze wymaga powtórzenia kroku 3. Farba jest ta sama,
podłoże inne, wynik inny.</li>
</ol>
</div>
<div class="uwaga">Ta procedura ma jeszcze jedną zaletę: numer w księdze przestaje być
liczbą przepisaną z cudzej tabeli, a staje się wynikiem pomiaru, który da się powtórzyć
i sprawdzić. Jeśli po roku odbitka wygląda inaczej, wiadomo, co porównać.</div>
</section>

<section>
<div class="nad">Powiązania</div><h2>Co jeszcze wchodzi w druk znaku</h2>
<ol class="zasady">
<li>Minimum offsetowe znaku to <b>{MINIMUM_OFFSET}</b> — granicę wyznacza najwęższy prześwit
w znaku, nie wysokość litery (rozdz. 1.6).</li>
<li>Znak na aplach barwnych idzie w kontrze (wybranie), nie w nadruku — nadruk na apli
zmienia barwę litery o wartość zależną od apli, a więc nieprzewidywalną z księgi.</li>
<li>Wersja jednobarwna nie jest wariantem awaryjnym, tylko osobnym opracowaniem
z własnymi prześwitami (rozdz. 1.6).</li>
<li>Krem jest wyborem papieru, nie zadrukiem. Zalewanie arkusza farbą kremową kosztuje farbę
i daje inną barwę niż papier o tej samej wartości.</li>
</ol>
<div class="blok-css"><div class="stopka">{sygnet(26, "ciemne", "flex:none")}<span>Wartości Lab
i ΔE₀₀ policzone przez <span class="mono">wylicz.py</span> z tokeny.json — bez biblioteki
zewnętrznej, każdy krok przeliczenia w kodzie.</span></div></div>
</section>

</div></body></html>"""

DOK = owin_tabele(DOK)
(K / "barwa-w-druku.html").write_text(DOK, encoding="utf-8")
print(f"zapisano barwa-w-druku.html {len(DOK)} znaków")
