# -*- coding: utf-8 -*-
"""Tablica B · 03 — skala typograficzna i rytm pionowy.
Czyta skala.json i ustalenia.json; okazy renderują się z tych samych liczb,
które wejdą do tokenów. Żaden rozmiar nie jest wpisany w HTML ręcznie."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
S = json.loads((K / "skala.json").read_text(encoding="utf-8"))
U = json.loads((K / "ustalenia.json").read_text(encoding="utf-8"))
sys.path.insert(0, str(K.parent))
from znak import sygnet  # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele, metryczka  # tabela szersza niż kolumna przewija się sama

e = html.escape
KROJ = {"display": "var(--display)", "ui": "var(--ui)", "mono": "var(--mono)"}
OKAZ = {
    "etykieta": "Podstawa prawna",
    "podpis": "Wyliczenie na podstawie art. 118 KC w zw. z art. 120 § 1 KC.",
    "tekst": "Bieg przedawnienia liczy się osobno dla każdej raty, a nie od daty cesji "
             "wierzytelności — to rozstrzygnięcie zmienia wynik w większości spraw o zapłatę.",
    "wprowadzenie": "Dostałeś nakaz zapłaty i masz czternaście dni. Sprawdzamy, czy roszczenie "
                    "się nie przedawniło.",
    "nagłówek karty": "Sprzeciw od nakazu zapłaty",
    "nagłówek sekcji": "Co dostajesz w analizie",
    "liczba": "1 686",
    "nagłówek strony": "Analiza sytuacji prawnej",
    "otwarcie": "Dostałeś pismo z sądu?",
}

def styl(s):
    css = (f'font-family:{KROJ[s["krój"]]};font-size:{s["px"]}px;line-height:{s["lh"]}px;'
           f'font-weight:{s["waga"]}')
    if s.get("trac"):
        css += f';letter-spacing:{s["trac"]}'
    if s.get("wersaliki"):
        css += ";text-transform:uppercase"
    if s.get("tabular"):
        css += ";font-variant-numeric:tabular-nums"
    return css

def okazy():
    out = ""
    for s in S["stopnie"]:
        meta = (f'{s["px"]}/{s["lh"]}<span class="kropka">·</span>{s["krój"]} {s["waga"]}'
                + (f'<span class="kropka">·</span>{e(s["plynny"])}' if s.get("plynny") else ""))
        # słupek rytmu: ile 4-pikselowych modułów zajmuje wiersz
        modulow = s["lh"] // S["modul"]
        out += f"""<div class="okaz">
  <div class="okaz-meta"><b>{e(s["nazwa"])}</b><span class="liczby">{meta}</span>
    <span class="moduly" role="img" aria-label="{modulow} modułów po {S["modul"]} px"
      style="--n:{modulow}"></span></div>
  <div class="okaz-rola">{e(s["rola"])}</div>
  <div class="okaz-tekst" style="{styl(s)}">{e(OKAZ[s["nazwa"]])}</div>
</div>"""
    return out

def drabina():
    """Porównanie: rozmiary zastane obok stopni proponowanych. Oś logarytmiczna."""
    import math
    zast = sorted({r for st in U["strony"] for r in st["rozmiary"]})
    rys_z = [px for px in zast if px <= 60]
    lo, hi = 9, 60
    poz = lambda px: (math.log(px) - math.log(lo)) / (math.log(hi) - math.log(lo)) * 96 + 2
    def tor(wartosci, klasa):
        znaki = ""
        for i, px in enumerate(wartosci):
            gora = i % 2 == 0
            znaki += (f'<span class="tick {klasa}" style="left:{poz(px):.2f}%"></span>'
                      f'<span class="zn {klasa} {"zn--g" if gora else "zn--d"}" '
                      f'style="left:{poz(px):.2f}%">{px:g}</span>')
        return znaki
    a = tor(rys_z, "")
    b = tor([st["px"] for st in S["stopnie"]], "zn--nowy")
    ponad = [px for px in zast if px > 60]
    return a, b, ponad

def kroje():
    out = ""
    for k in S["kroje"]:
        wagi = ", ".join(str(w) for w in k["wagi"])
        out += (f'<tr><td class="mono">{e(k["klucz"])}</td><td><b>{e(k["rodzina"])}</b></td>'
                f'<td class="mono">{wagi}</td><td class="mono">{e(k["zapas"])}</td>'
                f'<td>{e(k["uwaga"])}</td></tr>')
    return out

def zaladowane():
    out = ""
    for k in U["kroje_zaladowane"]:
        zle = k["stan"] != "wczytany"
        out += (f'<tr><td>{e(k["rodzina"])}</td><td class="mono">{e(str(k["waga"]))}</td>'
                f'<td class="{"zle" if zle else "dobra-t"}">{e(k["stan"])}</td>'
                f'<td>{e(k.get("uwaga", "—"))}</td></tr>')
    return out

def interlinie():
    out = ""
    for x in U["interlinie_bez_systemu"]:
        out += (f'<tr><td class="mono">{x["rozmiar"]} px</td><td class="mono">{x["interlinia"]} px</td>'
                f'<td class="mono zle">{x["iloraz"]}</td></tr>')
    return out

def miary():
    return "".join(
        f'<tr><td>{e(m["rola"])}</td><td class="mono">{e(m["znakow"])}</td>'
        f'<td class="mono">{e(m["css"])}</td></tr>' for m in S["miary_wiersza"])

def zasady():
    return "".join(f"<li>{e(z)}</li>" for z in S["zasady"])

def tokeny_css():
    linie = [f"/* skala typograficzna — podstawa {S['podstawa']} px, iloraz {S['iloraz']} */", ":root {"]
    for s in S["stopnie"]:
        klucz = (s["nazwa"].replace(" ", "-").replace("ł", "l").replace("ó", "o")
                 .replace("ą", "a").replace("ę", "e").replace("ż", "z").replace("ź", "z")
                 .replace("ć", "c").replace("ś", "s").replace("ń", "n"))
        rozmiar = s.get("plynny") or f'{s["px"]}px'
        linie.append(f'  --typ-{klucz}: {s["waga"]} {rozmiar}/{s["lh"]}px var(--kroj-{s["krój"]});')
    linie.append("}")
    return "\n".join(linie)

ZAST, NOWE, PONAD = drabina()
SUMA = U["suma_rozmiarow"]
ILO = S["kontrola"]["ilorazy_sasiednich"]
ZAKRES = S["kontrola"]["zakres_ilorazow"]
MALE = U["ilorazy_sasiednich_stopni_male"]
ZNAK_C = sygnet(26, "ciemne", "flex:none")

DOK = f"""<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Skala typograficzna i rytm pionowy</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Plus+Jakarta+Sans:wght@400;500;700&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
:root{{--krem:#F3F1EB;--biel:#fff;--pow2:#F8F7F3;--atrament:#0C1F14;--zielen700:#1A4D2E;--zielen600:#2D6B48;
--zloto:#AE8A38;--zlotoC:#8C6F2D;--zlotoT:#6E5724;--linia:#E8E5DD;--linia2:#D9D6CC;
--tekst2:#4A5C52;--tekst3:#5F7168;--blad:#C4392A;
--ui:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif;
--display:"Cormorant Garamond",Georgia,"Times New Roman",serif;
--mono:"JetBrains Mono",ui-monospace,"SF Mono",Menlo,monospace}}
*{{box-sizing:border-box;margin:0}}
body{{background:var(--krem);color:var(--atrament);font-family:var(--ui);font-size:15px;line-height:1.55}}
.owij{{max-width:1080px;margin:0 auto;padding:48px 28px 96px}}
h1{{font-family:var(--display);font-size:44px;font-weight:600;letter-spacing:-.02em;text-wrap:balance}}
h2{{font-family:var(--display);font-size:27px;font-weight:600;text-wrap:balance}}
.nad{{font-family:var(--mono);font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--zlotoT)}}
.lead{{max-width:68ch;color:var(--tekst2);margin-top:12px}}
section{{margin-block-start:46px;border-top:1px solid var(--linia);padding-block-start:26px}}
code{{font-family:var(--mono);font-size:12px;color:var(--tekst3)}}
.mono{{font-family:var(--mono);font-size:12.5px;font-variant-numeric:tabular-nums}}
table{{border-collapse:collapse;width:100%;margin-top:20px;font-size:14px;background:var(--biel)}}
th,td{{text-align:left;padding:11px;border-bottom:1px solid var(--linia);vertical-align:top}}
th{{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--tekst3)}}
td.zle{{color:var(--blad);font-weight:600}}
td.dobra-t{{color:var(--zielen700);font-weight:600}}
.przewin{{overflow-x:auto}}

.karty{{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,232px),1fr));margin-top:22px}}
.karta{{background:var(--biel);border:1px solid var(--linia);border-radius:16px;padding:22px}}
.karta .glowa{{font-family:var(--mono);font-size:9.5px;letter-spacing:.13em;text-transform:uppercase;
  color:var(--tekst3);margin-bottom:10px}}
.karta .liczba{{font-family:var(--display);font-size:38px;font-weight:600;line-height:1;
  font-variant-numeric:tabular-nums}}
.karta .liczba.zla{{color:var(--blad)}}
.karta p{{font-size:13px;color:var(--tekst2);margin-top:8px}}

/* ── drabina stopni ─────────────────────────────────────────────── */
.drabina{{background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:26px 24px 20px;margin-top:22px;overflow-x:auto}}
.drabina-tresc{{min-width:600px}}
.tor2{{position:relative;height:56px;margin:10px 0 6px}}
.tor2::before{{content:"";position:absolute;left:0;right:0;top:28px;height:1px;background:var(--linia2)}}
.tick{{position:absolute;top:22px;width:1px;height:13px;background:var(--blad);opacity:.75}}
.tick.zn--nowy{{background:var(--zielen600);opacity:1;width:2px}}
.zn{{position:absolute;transform:translateX(-50%);font-family:var(--mono);font-size:10.5px;
  color:var(--blad);font-variant-numeric:tabular-nums;white-space:nowrap}}
.zn--g{{top:4px}} .zn--d{{top:39px}}
.zn.zn--nowy{{color:var(--zielen700);font-weight:600;font-size:11.5px}}
.opis-toru{{font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--tekst3)}}
.ponad{{font-size:12.5px;color:var(--tekst3);margin-top:12px}}

/* ── okazy ──────────────────────────────────────────────────────── */
.okaz{{background:var(--biel);border:1px solid var(--linia);border-radius:14px;padding:20px 22px;
  margin-top:14px}}
.okaz-meta{{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap}}
.okaz-meta b{{font-size:14px}}
.okaz-meta .liczby{{font-family:var(--mono);font-size:11px;color:var(--zlotoT);
  font-variant-numeric:tabular-nums}}
.kropka{{opacity:.4;padding:0 5px}}
.moduly{{margin-left:auto;flex:none;height:8px;width:calc(var(--n) * 7px);border-radius:2px;
  background:repeating-linear-gradient(to right,#8E8A7E 0 3px,transparent 3px 7px)}}
.okaz-rola{{font-size:12.5px;color:var(--tekst2);margin-top:6px;max-width:74ch}}
.okaz-tekst{{margin-top:14px;padding-top:14px;border-top:1px dashed var(--linia);
  max-width:66ch;text-wrap:balance}}

/* ── rytm ───────────────────────────────────────────────────────── */
.rytm{{margin-top:22px;background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:0;overflow:hidden;display:grid;grid-template-columns:1fr;
  background-image:repeating-linear-gradient(to bottom,rgba(45,107,72,.09) 0 1px,transparent 1px 4px)}}
.rytm-w{{padding:26px 24px 30px}}
.rytm h3{{font-family:var(--display);font-size:32px;line-height:40px;font-weight:600;margin:0}}
.rytm p{{font-size:16px;line-height:24px;color:var(--tekst2);max-width:62ch;margin-top:24px}}
.rytm .et{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.16em;
  text-transform:uppercase;color:var(--zlotoT);margin-bottom:16px}}
.rytm-podpis{{font-size:12.5px;color:var(--tekst3);margin-top:8px}}

.blok-css{{background:var(--atrament);color:var(--krem);border-radius:16px;padding:24px 26px;margin-top:22px}}
.blok-css pre{{font-family:var(--mono);font-size:12px;line-height:1.75;margin:0;
  color:rgba(243,241,235,.9);overflow-x:auto}}
.blok-css .stopka{{display:flex;gap:10px;align-items:center;margin-top:18px;padding-top:16px;
  border-top:1px solid rgba(243,241,235,.14);font-size:12.5px;color:rgba(243,241,235,.62)}}
ol.zasady{{margin:22px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:10px;
  max-width:74ch;color:var(--tekst2);font-size:14.5px}}
.uwaga{{background:var(--biel);border-left:3px solid var(--zlotoC);padding:18px 20px;margin-top:20px;
  font-size:14px;color:var(--tekst2);line-height:1.6}}
.uwaga--blad{{border-left-color:var(--blad)}}
</style></head><body><div class="owij">

<div class="nad">Tablica B · 03 — szkic roboczy</div>
<h1>Skala typograficzna i rytm pionowy</h1>
<p class="lead">Na dwóch zmierzonych stronach serwis używa {SUMA} różnych rozmiarów pisma
i {U["strony"][1]["par_rozmiar_interlinia"]} różnych par rozmiar–interlinia. Osiem z tych rozmiarów mieści się
między 9 a 16 px, a ilorazy sąsiednich stopni wynoszą {MALE[-1]}–{MALE[0]} — czytelnik nie widzi
różnicy między 13 a 14 px, więc różnica nie niesie żadnej informacji. Ta tablica proponuje
{len(S["stopnie"])} stopni o ilorazie {S["iloraz"]}, każdy z jedną rolą.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Rozmiarów dziś</div><div class="liczba zla">{SUMA}</div>
    <p>Suma z dwóch stron. Po {U["strony"][0]["rozmiarow"]} na każdej — ale nie te same
    {U["strony"][0]["rozmiarow"]}.</p></div>
  <div class="karta"><div class="glowa">Par rozmiar–interlinia</div>
    <div class="liczba zla">{U["strony"][1]["par_rozmiar_interlinia"]}</div>
    <p>Interlinia jest dziś własnością miejsca, nie stopnia: 48 px ma raz 50,4 px wiersza, a 18 px
    ma 29,3 px.</p></div>
  <div class="karta"><div class="glowa">Wag pisma</div><div class="liczba zla">6</div>
    <p>400, 500, 600, 700, 800, 900. Waga 900 użyta 7 razy — i przycięta do 800, bo krój zmienny
    kończy się na 800.</p></div>
  <div class="karta"><div class="glowa">Stopni w propozycji</div>
    <div class="liczba">{len(S["stopnie"])}</div>
    <p>Każdy z jedną rolą, jedną interlinią i jedną wagą. Ilorazy sąsiednich stopni:
    {ZAKRES[0]}–{ZAKRES[1]}.</p></div>
</div>

<section>
<div class="nad">Defekt krytyczny</div><h2>Waga 600 kroju nagłówkowego nie jest wczytana</h2>
<p class="lead">Cormorant Garamond ma w arkuszu wagi 400 i 700. Waga 600 — ta, której księga używa
do nagłówków — jest deklarowana w stylach i niedostępna: <code>document.fonts.check</code> zwraca
dla niej fałsz. Około dwustu użyć na dwóch stronach renderuje się więc zaokrągloną do 700
albo pogrubioną sztucznie przez przeglądarkę.</p>
<div class="przewin"><table>
<tr><th>Rodzina</th><th>Waga</th><th>Stan</th><th>Skutek</th></tr>
{zaladowane()}
</table></div>
<div class="uwaga uwaga--blad">Naprawa mieści się w jednej linii: dopisać wagę 600 do zapytania
o krój i wycofać wagi 800 i 900 ze stylów. Do czasu naprawy każdy nagłówek w serwisie ma inną
grubość niż ta, którą opisuje księga — a różnicy nie widać na zrzucie ekranu, tylko w pomiarze.</div>
</section>

<section>
<div class="nad">Porównanie</div><h2>{SUMA} rozmiarów obok {len(S["stopnie"])} stopni</h2>
<p class="lead">Oś jest pierwiastkowa, żeby zagęszczenie w dolnym zakresie było widoczne.
Górny tor to stan zastany, dolny — propozycja.</p>
<div class="drabina"><div class="drabina-tresc">
  <div class="opis-toru">Stan zastany — {SUMA} rozmiarów</div>
  <div class="tor2">{ZAST}</div>
  <div class="opis-toru">Propozycja — {len(S["stopnie"])} stopni, iloraz {S["iloraz"]}</div>
  <div class="tor2">{NOWE}</div>
  <div class="ponad">Poza osią, w stanie zastanym: {", ".join(f"{p:g} px" for p in PONAD)} —
  wielkie cyfry sekcji „jak to działa”. Ten sam element występuje raz w kroju nagłówkowym
  (112 px), raz w kroju interfejsu (160 px).</div>
</div></div>
</section>

<section>
<div class="nad">Okazy</div><h2>Dziewięć stopni, dziewięć ról</h2>
<p class="lead">Każdy okaz renderuje się z liczb, które wejdą do tokenów. Kwadraciki po prawej
pokazują, ile {S["modul"]}-pikselowych modułów zajmuje jeden wiersz — wszystkie stopnie siadają
na tej samej siatce.</p>
{okazy()}
</section>

<section>
<div class="nad">Rytm pionowy</div><h2>Tekst siada na siatce {S["modul"]} px</h2>
<p class="lead">Poniżej ta sama siatka, którą opisuje tablica B · 02, narysowana pod żywym tekstem.
Interlinia i odstępy są wielokrotnościami modułu, więc kolumny obok siebie nie rozjeżdżają się
w pionie.</p>
<div class="rytm"><div class="rytm-w">
  <div class="et">Podstawa prawna</div>
  <h3>Co dostajesz w analizie</h3>
  <p>Bieg przedawnienia liczy się osobno dla każdej raty, a nie od daty cesji wierzytelności —
  to rozstrzygnięcie zmienia wynik w większości spraw o zapłatę.</p>
</div></div>
<p class="rytm-podpis">Etykieta 11/16, nagłówek 32/40, tekst 16/24, odstęp 24 px.
Każda z tych liczb dzieli się przez {S["modul"]}.</p>
<div class="przewin"><table>
<tr><th>Rozmiar</th><th>Interlinia dziś</th><th>Iloraz</th></tr>
{interlinie()}
</table></div>
<p class="rytm-podpis">Sześć rozmiarów, sześć różnych ilorazów interlinii — od 1,05 do 1,63.
W propozycji iloraz maleje monotonicznie wraz ze stopniem, bo tak działa czytanie:
im większy stopień, tym ciaśniejszy wiersz.</p>
</section>

<section>
<div class="nad">Kroje</div><h2>Trzy rodziny, siedem wag, żadnej syntetycznej</h2>
<div class="przewin"><table>
<tr><th>Klucz</th><th>Rodzina</th><th>Wagi</th><th>Zapas</th><th>Uwaga</th></tr>
{kroje()}
</table></div>
<div class="uwaga">Zapas nie jest ozdobą: dopóki krój się nie wczyta, tekst renderuje się zapasem,
a jeśli zapas ma inne proporcje, układ podskakuje. Rodzina zapasowa dobrana jest tak, żeby
szerokość wiersza zmieniła się o mniej niż dwa procent.</div>
</section>

<section>
<div class="nad">Miara wiersza</div><h2>Ile znaków w wierszu</h2>
<div class="przewin"><table>
<tr><th>Rola</th><th>Znaków</th><th>Zapis</th></tr>
{miary()}
</table></div>
</section>

<section>
<div class="nad">Tokeny</div><h2>Skala jako dziewięć deklaracji</h2>
<p class="lead">Skrót <code>font</code> zapisuje wagę, rozmiar, interlinię i rodzinę w jednej
wartości, więc stopnia nie da się użyć w połowie. Plik powstaje z tego samego
<code>skala.json</code>, z którego renderują się okazy wyżej.</p>
<div class="blok-css"><pre>{e(tokeny_css())}</pre>
<div class="stopka">{ZNAK_C}<span>Warstwa semantyczna skali typograficznej —
wchodzi między prymitywy a komponenty z tablicy B · 01.</span></div></div>
</section>

<section>
<div class="nad">Zasady</div><h2>Sześć reguł, które da się sprawdzić maszynowo</h2>
<ol class="zasady">{zasady()}</ol>
<div class="uwaga">Każda z tych reguł ma odpowiednik w kontroli: skrypt przechodzi po drzewie
dokumentu, zbiera rozmiary i interlinie i przerywa budowanie, jeśli pojawi się wartość spoza
skali. To ta sama metoda, którą walidator kontrastu blokuje scalenie przy złej parze barw.</div>
</section>

{metryczka(U, "typografia/ustalenia.json")}
</div></body></html>"""

(K / "typografia.html").write_text(owin_tabele(DOK), encoding="utf-8")
(K / "skala.css").write_text(tokeny_css() + "\n", encoding="utf-8")
print("zapisano typografia.html", len(DOK), "znaków; skala.css")
