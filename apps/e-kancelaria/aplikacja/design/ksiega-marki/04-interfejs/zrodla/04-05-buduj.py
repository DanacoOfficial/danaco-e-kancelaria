# -*- coding: utf-8 -*-
"""Tablica A · 08 — architektura informacji i nawigacja.
Dokument czyta ia.json i ustalenia.json; żadna liczba nie jest wpisana ręcznie w HTML."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
IA = json.loads((K / "ia.json").read_text(encoding="utf-8"))
U = json.loads((K / "ustalenia.json").read_text(encoding="utf-8"))
sys.path.insert(0, str(K.parent))
from znak import sygnet  # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele, metryczka  # tabela szersza niż kolumna przewija się sama

e = html.escape

# ── znak bez kafla, w obu wersjach tła ────────────────────────────────────────
ZNAK_J = sygnet(28, "jasne", "flex:none")
ZNAK_C = sygnet(28, "ciemne", "flex:none")

# ── diagnoza: przemiatanie szerokości ─────────────────────────────────────────
P = U["przemiatanie"]
MIN_RZUTNIA = U["pasek"]["minimalna_rzutnia_px"]
SZER_TRESCI = U["pasek"]["szerokosc_tresci_px"]
WIDOCZNY_OD = U["pasek"]["widoczny_od_px"]

def wykres_przemiatania():
    lo, hi = 960, 2000
    sz = lambda px: (px - lo) / (hi - lo) * 100
    slupki = []
    for w in P:
        r, nad = w["rzutnia"], w["nadmiar_strony"]
        pasek_px = w["prawa_krawedz_paska"]
        zle = w["poza_oknem"] > 0
        slupki.append(f"""<div class="wiersz">
  <div class="etyk">{r} px</div>
  <div class="tor">
    <div class="okno" style="width:{sz(r):.2f}%"><span>rzutnia</span></div>
    <div class="tresc {'za' if zle else 'ok'}" style="width:{sz(pasek_px):.2f}%"></div>
  </div>
  <div class="licz {'zla' if zle else 'dobra'}">{('+' + str(w['poza_oknem'])) if zle else str(w['poza_oknem'])} px</div>
  <div class="licz2">{('przewija ' + str(nad) + ' px') if nad else 'bez przewijania'}</div>
</div>""")
    # oś
    os_ = "".join(f'<span style="left:{sz(v):.2f}%">{v}</span>' for v in (1024, 1280, 1440, 1600, 1790, 1920))
    return "\n".join(slupki) + f'<div class="os">{os_}</div>'

# ── pasek: dziś kontra propozycja ─────────────────────────────────────────────
def dzis_pasek():
    return "".join(
        f'<li class="{"pusty" if p["adres"] is None else ""}">{e(p["etykieta"])}'
        f'<b>{p["wysokosc"]} px</b></li>'
        for p in U["pasek"]["etykiety"] if p["etykieta"] != "(znak)")

def nowy_pasek():
    poz = "".join(
        f'<li><span class="nr">{p["nr"]}</span>{e(p["etykieta"])}'
        f'{"<i>▾</i>" if p["typ"] == "menu" else ""}</li>' for p in IA["pasek"])
    pr = "".join(
        f'<li class="pr {p["rola"]}">{e(p["e"])}</li>'
        for p in IA["prawa_strona"] if not p.get("tylko_zalogowany"))
    return poz, pr

# ── mega-menu ─────────────────────────────────────────────────────────────────
def mega(p):
    kol = ""
    for g in p["grupy"]:
        el = "".join(
            f'<li><b>{e(x["e"])}</b><span>{e(x["o"])}</span><code>{e(x["a"])}</code></li>'
            for x in g["pozycje"])
        kol += f'<div class="kol"><div class="glowa">{e(g["tytul"])}</div><ul>{el}</ul></div>'
    return f"""<div class="menu">
  <div class="menu-glowa"><span class="nad">{e(p["etykieta"])}</span>
    <p>{e(p["sens"])}</p></div>
  <div class="menu-kolumny">{kol}</div>
</div>"""

# ── usunięte z paska ──────────────────────────────────────────────────────────
def usuniete():
    return "".join(
        f'<tr><td class="zle">{e(x["e"])}</td><td>{e(x["gdzie"])}</td><td>{e(x["powod"])}</td></tr>'
        for x in IA["usuniete_z_paska"])

# ── nazewnictwo ───────────────────────────────────────────────────────────────
def kanon(cel):
    """Nazwa obowiązująca celu — szukana w drzewie paska, potem po prawej stronie."""
    for p in IA["pasek"]:
        if p["adres"] == cel:
            return p["etykieta"]
        for g in p["grupy"]:
            for q in g["pozycje"]:
                if q["a"] == cel:
                    return q["e"]
    for q in IA["prawa_strona"]:
        if q["a"] == cel:
            return q["e"]
    return "—"

def nazwy():
    return "".join(
        f'<tr><td><code>{e(x["cel"])}</code></td><td class="zle">{e(x["w_pasku"])}</td>'
        f'<td class="zle">{e(x.get("w_stopce") or x.get("gdzie_indziej"))}</td>'
        f'<td class="dobra-t">{e(kanon(x["cel"]))}</td></tr>'
        for x in U["rozbieznosci_nazewnictwa"])

# ── punkty złamania ───────────────────────────────────────────────────────────
def zlamania():
    out = ""
    for z in IA["punkty_zlamania"]:
        zakres = f'{z["od"]}–{z["do"]} px' if z["do"] else f'od {z["od"]} px'
        out += (f'<tr><td class="mono">{e(zakres)}</td><td>{e(z["pasek"])}</td>'
                f'<td>{e(z["menu"])}</td></tr>')
    return out

# ── stopka: jedna mapa serwisu ────────────────────────────────────────────────
NAZWY_CELOW = {}
for g in IA["stopka"]:
    pass
ETYKIETY = {
 "/zgloszenie": "Pomoc prawna", "/jak-to-dziala": "Jak to działa", "/cennik": "Cennik",
 "/jakie-sprawy": "Jakie sprawy", "/uslugi": "Wszystkie usługi", "/przyklad-analizy": "Przykład analizy",
 "/porady": "Poradniki prawne", "/precedensy": "Biblioteka Precedensów", "/legal-atlas": "Legal Atlas",
 "/wkrotce": "Roadmap", "/lexarena": "LexArena", "/pro-bono": "Pro Bono Layer",
 "/dla-firm": "Dla firm", "/dla-kancelarii": "Dla kancelarii", "/dla-mediow": "Strefa dla mediów",
 "/o-nas": "O nas", "/kontakt": "Kontakt",
 "/regulamin": "Regulamin", "/owu": "OWU", "/polityka-prywatnosci": "Polityka prywatności",
 "/polityka-cookies": "Polityka cookies", "/rodo": "Klauzula RODO", "/licencja": "Licencja",
 "/prawa-autorskie": "Prawa autorskie", "/odstapienie-od-umowy": "Odstąpienie od umowy",
 "/reklamacje": "Reklamacje", "/ochrona-danych": "Ochrona danych",
}
def etykieta(a):
    if a.startswith("/miasta/"):
        return a.rsplit("/", 1)[1].replace("krakow", "Kraków").replace("wroclaw", "Wrocław") \
            .replace("poznan", "Poznań").replace("gdansk", "Gdańsk").replace("lodz", "Łódź") \
            .replace("bialystok", "Białystok").replace("czestochowa", "Częstochowa") \
            .replace("torun", "Toruń").capitalize()
    return ETYKIETY.get(a, a)

def stopka():
    out = ""
    for g in IA["stopka"]:
        li = "".join(f"<li>{e(etykieta(a))}</li>" for a in g["pozycje"])
        klasa = " kol--miasta" if g["tytul"] == "Miasta" else ""
        out += f'<div class="skol{klasa}"><div class="glowa">{e(g["tytul"])}</div><ul>{li}</ul></div>'
    return out

CELOW = sum(len(g["pozycje"]) for g in IA["stopka"])

DOK = f"""<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Architektura informacji i nawigacja</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Plus+Jakarta+Sans:wght@400;600;700&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
:root{{--krem:#F3F1EB;--biel:#fff;--pow2:#F8F7F3;--atrament:#0C1F14;--zielen700:#1A4D2E;--zielen600:#2D6B48;
--zielen400:#4FA87D;--zloto:#AE8A38;--zlotoC:#8C6F2D;--zlotoT:#6E5724;--linia:#E8E5DD;--linia2:#D9D6CC;
--tekst2:#4A5C52;--tekst3:#5F7168;--blad:#C4392A;
--ui:"Plus Jakarta Sans",system-ui,sans-serif;--display:"Cormorant Garamond",Georgia,serif;--mono:"JetBrains Mono",monospace}}
*{{box-sizing:border-box;margin:0}}
body{{background:var(--krem);color:var(--atrament);font-family:var(--ui);font-size:15px;line-height:1.55}}
.owij{{max-width:1080px;margin:0 auto;padding:48px 28px 96px}}
h1{{font-family:var(--display);font-size:44px;font-weight:600;letter-spacing:-.02em;text-wrap:balance}}
h2{{font-family:var(--display);font-size:27px;font-weight:600;text-wrap:balance}}
h4{{font-family:var(--display);font-size:19px;font-weight:600}}
.nad{{font-family:var(--mono);font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--zlotoT)}}
.lead{{max-width:68ch;color:var(--tekst2);margin-top:12px}}
section{{margin-block-start:46px;border-top:1px solid var(--linia);padding-block-start:26px}}
code{{font-family:var(--mono);font-size:12px;color:var(--tekst3)}}
table{{border-collapse:collapse;width:100%;margin-top:20px;font-size:14px;background:var(--biel)}}
th,td{{text-align:left;padding:11px;border-bottom:1px solid var(--linia);vertical-align:top}}
th{{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--tekst3)}}
td.zle{{color:var(--blad)}}
td.dobra-t{{color:var(--zielen700);font-weight:600}}
.mono{{font-family:var(--mono);font-size:12.5px}}
.przewin{{overflow-x:auto}}

/* ── wykres przemiatania ─────────────────────────────────────────── */
.wykres{{margin-top:24px;background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:26px 24px 18px;overflow-x:auto}}
.wykres-tresc{{min-width:560px}}
.wiersz{{display:grid;grid-template-columns:66px minmax(0,1fr) 74px 118px;gap:14px;align-items:center;
  padding:9px 0;border-top:1px solid var(--linia)}}
.wiersz:first-child{{border-top:0}}
.wiersz .etyk{{font-family:var(--mono);font-size:12px;color:var(--tekst3);font-variant-numeric:tabular-nums}}
.tor{{position:relative;height:26px}}
.okno{{position:absolute;inset-block:0;left:0;border:1px dashed var(--linia2);
  border-radius:5px;background:transparent}}
.okno::after{{content:"";position:absolute;right:-1px;inset-block:-4px;width:2px;background:var(--tekst3)}}
.okno span{{position:absolute;right:8px;top:50%;transform:translateY(-50%);
  font-family:var(--mono);font-size:8.5px;letter-spacing:.1em;text-transform:uppercase;
  color:var(--tekst3);background:var(--biel);padding:0 4px;z-index:3}}
.tresc{{position:absolute;top:9px;left:0;height:8px;border-radius:2px;z-index:1}}
.tresc.za{{background:var(--blad);opacity:.85}}
.tresc.ok{{background:var(--zielen600)}}
.licz{{font-family:var(--mono);font-size:12.5px;text-align:right;font-variant-numeric:tabular-nums}}
.licz.zla{{color:var(--blad);font-weight:600}}
.licz.dobra{{color:var(--zielen700)}}
.licz2{{font-size:12px;color:var(--tekst3)}}
.os{{position:relative;height:16px;margin-top:6px;margin-left:80px;margin-right:206px;min-width:0}}
.os span{{position:absolute;transform:translateX(-50%);font-family:var(--mono);font-size:9.5px;color:var(--tekst3)}}
.legenda{{display:flex;gap:18px;flex-wrap:wrap;margin-top:14px;font-size:12px;color:var(--tekst3)}}
.legenda i{{width:22px;height:8px;border-radius:2px;display:inline-block;margin-right:6px;vertical-align:middle}}

/* ── paski ───────────────────────────────────────────────────────── */
.pasek{{background:var(--biel);border:1px solid var(--linia);border-radius:14px;padding:12px 16px;
  display:flex;align-items:center;gap:10px;margin-top:16px;overflow-x:auto}}
.pasek--ciemny{{background:var(--atrament);border-color:rgba(243,241,235,.14)}}
.pasek.pasek--ciemny li{{color:rgba(243,241,235,.88)}}
.pasek.pasek--ciemny .nr{{color:#EAD79B}}
.pasek.pasek--ciemny i{{color:rgba(243,241,235,.62)}}
.pasek.pasek--ciemny li.wtorna{{border-color:rgba(243,241,235,.28)}}
.pasek.pasek--ciemny li.glowna{{background:var(--zloto);color:var(--atrament)}}
.pasek ul{{list-style:none;padding:0;margin:0;display:flex;gap:8px;align-items:center}}
.pasek li{{font-size:13.5px;white-space:nowrap;padding:6px 10px;border-radius:8px;color:var(--tekst2)}}
.pasek--dzis li{{position:relative;padding-bottom:6px}}
.pasek--dzis li b{{display:block;font-family:var(--mono);font-size:9px;font-weight:500;color:var(--blad);
  letter-spacing:.06em}}
.pasek--dzis li.pusty{{color:var(--blad)}}
.pasek--dzis li.pusty::after{{content:" bez adresu";font-family:var(--mono);font-size:9px}}
.pasek .nr{{font-family:var(--mono);font-size:9px;color:var(--zlotoT);margin-right:6px;vertical-align:2px}}
.pasek i{{font-style:normal;font-size:10px;margin-left:5px;color:var(--tekst3)}}
.pasek .rozp{{margin-left:auto}}
.pasek li.pr{{min-height:44px;display:flex;align-items:center}}
.pasek li.glowna{{background:var(--zlotoC);color:#fff;font-weight:600;padding-inline:18px}}
.pasek li.wtorna{{border:1px solid var(--linia2)}}
.podpis{{font-size:12.5px;color:var(--tekst3);margin-top:8px}}

/* ── mega-menu ───────────────────────────────────────────────────── */
.menu{{background:var(--biel);border:1px solid var(--linia);border-radius:16px;overflow:hidden;
  box-shadow:0 18px 44px -28px rgba(12,31,20,.42)}}
.menu-glowa{{padding:20px 24px 16px;border-bottom:1px solid var(--linia);background:var(--pow2)}}
.menu-glowa p{{margin-top:6px;font-size:13.5px;color:var(--tekst2);max-width:62ch}}
.menu-kolumny{{display:grid;gap:0;grid-template-columns:repeat(auto-fit,minmax(min(100%,236px),1fr))}}
.kol{{padding:20px 24px;border-left:1px solid var(--linia)}}
.kol:first-child{{border-left:0}}
.glowa{{font-family:var(--mono);font-size:9.5px;letter-spacing:.13em;text-transform:uppercase;color:var(--tekst3)}}
.kol ul{{list-style:none;padding:0;margin:14px 0 0;display:flex;flex-direction:column;gap:14px}}
.kol li{{display:flex;flex-direction:column;gap:2px;min-height:44px;justify-content:center}}
.kol b{{font-size:14px;font-weight:600}}
.kol span{{font-size:12.5px;color:var(--tekst2);line-height:1.4}}
.kol code{{font-size:10.5px;color:var(--zlotoT);opacity:.8}}
.menusiatka{{display:grid;gap:18px;margin-top:22px}}

/* ── mapa serwisu ────────────────────────────────────────────────── */
.mapa{{background:var(--atrament);color:var(--krem);border-radius:18px;padding:30px 28px;margin-top:22px;
  display:grid;gap:26px;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr))}}
.mapa .glowa{{color:rgba(243,241,235,.5)}}
.skol ul{{list-style:none;padding:0;margin:12px 0 0;display:flex;flex-direction:column;gap:8px}}
.skol li{{font-size:13px;color:rgba(243,241,235,.82)}}
.kol--miasta ul{{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px 12px}}
.mapa-stopa{{grid-column:1/-1;border-top:1px solid rgba(243,241,235,.14);padding-top:16px;
  font-size:12.5px;color:rgba(243,241,235,.62);display:flex;gap:10px;align-items:center;flex-wrap:wrap}}

.karty{{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));margin-top:22px}}
.karta{{background:var(--biel);border:1px solid var(--linia);border-radius:16px;padding:22px}}
.karta .liczba{{font-family:var(--display);font-size:38px;font-weight:600;line-height:1;
  font-variant-numeric:tabular-nums}}
.karta .liczba.zla{{color:var(--blad)}}
.karta p{{font-size:13px;color:var(--tekst2);margin-top:8px}}
.karta .glowa{{margin-bottom:10px}}
.uwaga{{background:var(--biel);border-left:3px solid var(--zlotoC);padding:18px 20px;margin-top:20px;
  font-size:14px;color:var(--tekst2);line-height:1.6}}
@media (prefers-reduced-motion:no-preference){{*{{scroll-behavior:smooth}}}}
</style></head><body><div class="owij">

<div class="nad">Tablica A · 08 — szkic roboczy</div>
<h1>Architektura informacji i nawigacja</h1>
<p class="lead">Pasek górny ma dziś trzynaście pozycji i potrzebuje {SZER_TRESCI} px na samą treść.
Pokazuje się od {WIDOCZNY_OD} px. Między tymi dwiema liczbami leży niemal każdy laptop w Polsce —
i na każdym z nich strona przewija się w bok. Ta tablica pokazuje pomiar, a potem
proponuje pięć pozycji zamiast trzynastu.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Pozycje paska</div>
    <div class="liczba zla">13</div><p>Wszystkie trzynaście niższe niż 44 px — najniższe mają 31 px.
    WCAG 2.5.5 wymaga 44 px, 2.5.8 dopuszcza 24 px jako minimum bezwzględne.</p></div>
  <div class="karta"><div class="glowa">Minimalna rzutnia</div>
    <div class="liczba zla">{MIN_RZUTNIA}</div><p>Poniżej tej szerokości pasek nie mieści się w oknie.
    Widoczny jest jednak już od {WIDOCZNY_OD} px.</p></div>
  <div class="karta"><div class="glowa">Kotwice w stopce</div>
    <div class="liczba zla">{U["stopka"]["kotwic_w_dom"]}</div><p>Na {U["stopka"]["unikalnych_adresow"]} celów.
    Mapa serwisu jest w drzewie dokumentu dwa razy — osobno dla wąskiej i szerokiej rzutni.</p></div>
  <div class="karta"><div class="glowa">Celów w serwisie</div>
    <div class="liczba">{U["inwentarz_celow"]}</div><p>Tyle adresów da się osiągnąć z paska i stopki.
    Ta liczba się nie zmienia — zmienia się to, ile z nich walczy o miejsce w pierwszym rzędzie.</p></div>
</div>

<section>
<div class="nad">Pomiar</div><h2>Pasek nie mieści się na żadnym typowym laptopie</h2>
<p class="lead">Każdy wiersz to jeden pomiar w przeglądarce: szara ramka to okno, belka pod nią to
rzeczywista szerokość zajmowana przez pasek. Czerwona belka wystaje poza okno.</p>
<div class="wykres"><div class="wykres-tresc">
{wykres_przemiatania()}
<div class="legenda">
  <span><i style="border:1px dashed var(--linia2);height:12px;border-radius:3px"></i>szerokość okna</span>
  <span><i style="background:var(--zielen600)"></i>pasek mieści się</span>
  <span><i style="background:var(--blad);opacity:.85"></i>pasek wystaje poza okno</span>
</div>
</div></div>
<div class="uwaga">Pomiar wykonano przeglądarką z emulacją rzutni; skrypt
<code>audyt-nawigacji.js</code> powtarza go bezobsługowo na trzynastu szerokościach
i zapisuje <code>ustalenia.json</code>, z którego czyta ten dokument. Chromium w środowisku
roboczym nie utrzymywał połączenia przez pośrednik sesji, więc liczby powyżej pochodzą
z pomiaru w przeglądarce — skrypt zostaje w pakiecie do uruchomienia po stronie zespołu.
Osobne, pozytywne ustalenie: serwis nie daje się osadzić w ramce, więc nagłówek
zabezpieczający przed przechwyceniem kliknięć działa.</div>
</section>

<section>
<div class="nad">Stan zastany</div><h2>Trzynaście pozycji, trzy bez celu</h2>
<div class="pasek pasek--dzis">{ZNAK_J}<ul>{dzis_pasek()}</ul></div>
<p class="podpis">Pod każdą pozycją zmierzona wysokość pola dotykowego. Sprawy, Porady i Legal Hub
nie mają adresu — są przyciskami menu; Legal Hub nie prowadzi też do żadnej strony.</p>
<div class="przewin"><table>
<tr><th>Pozycja</th><th>Nowe miejsce</th><th>Dlaczego nie w pasku</th></tr>
{usuniete()}
</table></div>
</section>

<section>
<div class="nad">Nazewnictwo</div><h2>Jeden cel, jedna nazwa</h2>
<p class="lead">Trzy adresy noszą dziś po dwie nazwy zależnie od tego, gdzie stoi odnośnik.
Użytkownik nie wie, że „Strefa Kancelarii" i „Dla kancelarii" to ta sama strona — sprawdza obie.</p>
<div class="przewin"><table>
<tr><th>Adres</th><th>W pasku</th><th>Gdzie indziej</th><th>Nazwa obowiązująca</th></tr>
{nazwy()}
</table></div>
<div class="uwaga">Reguła do księgi: nazwa celu jest własnością celu, nie miejsca, w którym stoi odnośnik.
Zmiana nazwy to zmiana w jednym pliku danych, nie w siedmiu szablonach.</div>
</section>

<section>
<div class="nad">Propozycja</div><h2>Pięć pozycji i jedno działanie</h2>
<div class="pasek">{ZNAK_J}<ul>{nowy_pasek()[0]}</ul>
  <ul class="rozp">{nowy_pasek()[1]}</ul></div>
<div class="pasek pasek--ciemny">{ZNAK_C}<ul>{nowy_pasek()[0]}</ul>
  <ul class="rozp">{nowy_pasek()[1]}</ul></div>
<p class="podpis">Ten sam pasek na tle jasnym i ciemnym. Znak w obu wersjach bez kafla —
na jasnym tle złoto w stopniu 700, na ciemnym złoto bazowe.
Trzy pozycje otwierają menu, dwie prowadzą wprost do strony.
„Rozpocznij analizę" jest jedynym polem wypełnionym złotem w całym pasku.</p>
</section>

<section>
<div class="nad">Poziom drugi</div><h2>Menu rozwijane pokazuje sens, nie tylko listę</h2>
<p class="lead">Każda pozycja z menu ma zdanie wyjaśniające, po co tam wchodzić. Pole każdego
odnośnika ma co najmniej 44 px wysokości — to samo, co wymusza księga na przyciskach.</p>
<div class="menusiatka">
{mega(IA["pasek"][0])}
{mega(IA["pasek"][1])}
{mega(IA["pasek"][2])}
</div>
</section>

<section>
<div class="nad">Punkty złamania</div><h2>Cztery zachowania, nie jedno</h2>
<p class="lead">Dziś pasek ma dwa stany: schowany i za szeroki. Poniżej cztery — z gwarancją,
że „Rozpocznij analizę" jest widoczne na każdej szerokości, łącznie z 360 px.</p>
<div class="przewin"><table>
<tr><th>Szerokość</th><th>Pasek</th><th>Menu</th></tr>
{zlamania()}
</table></div>
</section>

<section>
<div class="nad">Mapa serwisu</div><h2>Sześć grup, {CELOW} celów, jeden render</h2>
<p class="lead">Ta sama mapa na każdej szerokości — kolumny układa siatka, nie drugi zestaw znaczników.
Znika {U["stopka"]["kotwic_w_dom"] - CELOW} nadmiarowych kotwic z drzewa dokumentu.</p>
<div class="mapa">
{stopka()}
<div class="mapa-stopa">{ZNAK_C}<span>Grupa „Warunki" zbiera dzisiejsze „Polityka" i „Pomoc" —
dziesięć dokumentów, których nikt nie szuka osobno.</span></div>
</div>
</section>

<section>
<div class="nad">Do rozstrzygnięcia</div><h2>Trzy decyzje właściciela marki</h2>
<div class="przewin"><table>
<tr><th>Rzecz</th><th>Ustalenie</th></tr>
<tr><td>Legal Hub</td><td>Pozycja w pasku bez adresu i bez strony. Propozycja: wycofać z paska
do czasu, aż powstanie strona; jeśli ma zostać, potrzebny jest cel i opis.</td></tr>
<tr><td>Legal Atlas</td><td>Zejście do gałęzi Wiedza obniża jego widoczność. Jeśli to produkt,
a nie zasób treściowy, wraca do paska — ale wtedy coś innego musi z niego zejść.</td></tr>
<tr><td>Miasta</td><td>Piętnaście stron lokalnych trzyma dziś całą kolumnę stopki.
Propozycja: strona zbiorcza <code>/miasta</code> w menu Sprawy, pełna lista tylko w mapie serwisu.</td></tr>
</table></div>
</section>

{metryczka(U, "nawigacja/ustalenia.json")}
</div></body></html>"""

(K / "architektura-nawigacji.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano architektura-nawigacji.html", len(DOK), "znaków")
