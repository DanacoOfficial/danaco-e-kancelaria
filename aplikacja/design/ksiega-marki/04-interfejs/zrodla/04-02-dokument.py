# -*- coding: utf-8 -*-
"""Dokument stanow widoku — czyta katalog komunikatow, nie przepisuje go."""
import json, html, pathlib
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

D = json.load(open("komunikaty.json", encoding="utf-8"))
e = html.escape

def karta_pusty(s):
    d = f'<button class="pb pb-pri" type="button">{e(s["dzialanie"])}</button>' if s["dzialanie"] else ''
    return f'''<div class="stan">
      <div class="etyk">{e(s["widok"])}</div>
      <div class="pole pole--srodek">
        <div class="ikona"><svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h4"/></svg></div>
        <h4>{e(s["naglowek"])}</h4>
        <p>{e(s["tresc"])}</p>{d}
      </div></div>'''

def karta_blad(b):
    d = f'<button class="pb pb-pri" type="button">{e(b["dzialanie"])}</button>' if b["dzialanie"] else ''
    return f'''<div class="stan">
      <div class="etyk">{e(b["kod"])} · {"blokujący" if b["waga"]=="blokujaca" else "ostrzeżenie"}</div>
      <div class="pole komunikat komunikat--{"blad" if b["waga"]=="blokujaca" else "ostrzezenie"}">
        <h4>{e(b["naglowek"])}</h4><p>{e(b["tresc"])}</p>{d}
      </div></div>'''

etapy = "".join(
    f'<li class="{"zrobiony" if x["nr"] < 2 else ("biezacy" if x["nr"] == 2 else "")}">'
    f'<span class="nr">{x["nr"]}</span><div><b>{e(x["nazwa"])}</b><span>{e(x["opis"])}</span></div></li>'
    for x in D["oczekiwania"]["etapy"])

antywzorce = "".join(
    f'<tr><td class="zle">{e(z["zle"])}</td><td>{e(z["czemu"])}</td></tr>' for z in D["zakazane"])

DOK = f'''<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Stany widoku i brzmienie komunikatów</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Plus+Jakarta+Sans:wght@400;600;700&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
:root{{--krem:#F3F1EB;--biel:#fff;--pow2:#F8F7F3;--atrament:#0C1F14;--zielen700:#1A4D2E;--zielen600:#2D6B48;
--zielen400:#4FA87D;--zloto:#AE8A38;--zlotoC:#8C6F2D;--zlotoT:#6E5724;--linia:#E8E5DD;--linia2:#D9D6CC;
--tekst2:#4A5C52;--tekst3:#5F7168;--blad:#C4392A;
--ui:"Plus Jakarta Sans",system-ui,sans-serif;--display:"Cormorant Garamond",Georgia,serif;--mono:"JetBrains Mono",monospace}}
*{{box-sizing:border-box;margin:0}}
body{{background:var(--krem);color:var(--atrament);font-family:var(--ui);font-size:16px;line-height:24px}}
.owij{{max-width:1080px;margin:0 auto;padding:48px 28px 96px}}
h1{{font-family:var(--display);font-size:48px;line-height:56px;font-weight:600;letter-spacing:-.02em}}
h2{{font-family:var(--display);font-size:32px;line-height:40px;font-weight:600}}
h4{{font-family:var(--display);font-size:19px;font-weight:600}}
.nad{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.16em;text-transform:uppercase;color:var(--zlotoT)}}
.lead{{max-width:68ch;color:var(--tekst2);margin-top:12px}}
section{{margin-top:46px;border-top:1px solid var(--linia);padding-top:26px}}
.siatka{{display:grid;gap:18px;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));margin-top:22px}}
.stan .etyk{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--tekst3);margin-bottom:7px}}
.pole{{background:var(--biel);border:1px solid var(--linia);border-radius:16px;padding:24px;height:100%}}
.pole--srodek{{text-align:center}}
.pole--srodek p{{margin-top:6px;font-size:16px;line-height:24px;color:var(--tekst2)}}
.ikona svg{{width:34px;height:34px;fill:none;stroke:var(--tekst3);stroke-width:1.6;
  stroke-linecap:round;stroke-linejoin:round;opacity:.55;margin-bottom:10px}}
.komunikat{{border-left:3px solid var(--blad);background:rgba(196,57,42,.05)}}
.komunikat--ostrzezenie{{border-left-color:var(--zloto);background:rgba(174,138,56,.07)}}
.komunikat p{{margin-top:6px;font-size:16px;line-height:24px;color:var(--tekst2)}}
.pb{{margin-top:16px;font-family:var(--ui);font-size:16px;line-height:24px;font-weight:600;padding:12px 18px;
  border:0;border-radius:12px;background:var(--zlotoC);color:#fff;cursor:pointer;min-height:44px}}
.czekanie{{background:var(--atrament);color:var(--krem);border-radius:16px;padding:32px;margin-top:22px;
  display:grid;gap:28px;grid-template-columns:1fr}}
@media(min-width:760px){{.czekanie{{grid-template-columns:220px 1fr}}}}
.tarcza{{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}}
.tarcza .czas{{font-family:var(--display);font-size:40px;font-weight:600}}
.tarcza .z{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.14em;color:rgba(243,241,235,.5)}}
.etapy{{list-style:none;padding:0;display:flex;flex-direction:column;gap:2px}}
.etapy li{{display:flex;gap:14px;padding:12px 0;border-top:1px solid rgba(243,241,235,.12);align-items:flex-start}}
.etapy li:first-child{{border-top:0}}
.etapy .nr{{font-family:var(--mono);font-size:11px;width:22px;flex:none;padding-top:3px;color:rgba(243,241,235,.4)}}
.etapy b{{display:block;font-size:16px;line-height:24px}}
.etapy span:last-child{{font-size:13px;line-height:20px;color:rgba(243,241,235,.6)}}
.etapy .zrobiony b{{color:var(--zielen400)}}
.etapy .zrobiony .nr{{color:var(--zielen400)}}
.etapy .biezacy b{{color:var(--zloto)}}
.etapy .biezacy .nr{{color:var(--zloto)}}
.zapewnienie{{grid-column:1/-1;border-top:1px solid rgba(243,241,235,.14);padding-top:16px;
  font-size:16px;line-height:24px;color:rgba(243,241,235,.75)}}
table{{border-collapse:collapse;width:100%;margin-top:20px;font-size:16px;line-height:24px;background:var(--biel)}}
th,td{{text-align:left;padding:11px;border-bottom:1px solid var(--linia);vertical-align:top}}
th{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.1em;text-transform:uppercase;color:var(--tekst3)}}
td.zle{{color:var(--blad);width:42%}}
.szkielet{{background:var(--linia);border-radius:5px;height:13px;margin-bottom:9px}}
</style></head><body><div class="owij">
<div class="nad">Tablica A · 06 — szkic roboczy</div>
<h1>Stany widoku</h1>
<p class="lead">{e(D["metryka"]["zasada"])} Katalog jest plikiem danych — dokument go czyta,
a komponenty pobierają z niego brzmienie, więc tekst w interfejsie i tekst w dokumentacji
nie mogą się rozejść.</p>

<section>
<div class="nad">Stan pusty</div><h2>Nazywa brak, nie usprawiedliwia go</h2>
<p class="lead">Ikona albo sygnet w skali szarości, nagłówek nazywający brak, jedno zdanie wyjaśnienia,
jedno działanie. Bez ilustracji żartobliwych.</p>
<div class="siatka">{"".join(karta_pusty(s) for s in D["pusty"])}</div>
</section>

<section>
<div class="nad">Stan ładowania</div><h2>Kształt treści, nie wskaźnik obrotowy</h2>
<p class="lead">Szkielet ma wymiary i liczbę elementów treści docelowej. Wskaźnik obrotowy tylko tam,
gdzie kształt wyniku nie jest znany z góry — i wtedy z opisem etapu.</p>
<div class="siatka">
  <div class="stan"><div class="etyk">Karta sprawy — szkielet</div><div class="pole">
    <div class="szkielet" style="width:38%;height:10px"></div>
    <div class="szkielet" style="width:78%;height:20px;margin-top:14px"></div>
    <div class="szkielet" style="width:60%"></div>
    <div class="szkielet" style="width:44%;height:30px;margin-top:20px"></div></div></div>
  <div class="stan"><div class="etyk">Lista spraw — szkielet</div><div class="pole">
    <div class="szkielet" style="width:100%;height:16px"></div><div class="szkielet" style="width:92%;height:16px"></div>
    <div class="szkielet" style="width:96%;height:16px"></div><div class="szkielet" style="width:70%;height:16px"></div></div></div>
</div>
</section>

<section>
<div class="nad">Stan oczekiwania</div><h2>Najkosztowniejszy moment produktu</h2>
<p class="lead">Piętnaście minut ciszy po zapłacie to jedyny odcinek, w którym użytkownik już zapłacił,
a jeszcze nic nie dostał. Ekran nazywa etap, pokazuje czas i zdejmuje przymus czekania przy stronie.</p>
<div class="czekanie">
  <div class="tarcza">
    <div class="czas">7:14</div>
    <div class="z">CZAS OD ZAPŁATY</div>
  </div>
  <div>
    <h4 style="color:var(--krem)">{e(D["oczekiwania"]["naglowek"])}</h4>
    <ul class="etapy">{etapy}</ul>
  </div>
  <p class="zapewnienie">{e(D["oczekiwania"]["zapewnienie"])} Po przekroczeniu progu:
  „{e(D["oczekiwania"]["po_przekroczeniu"].replace("{minuty}", "18"))}”</p>
</div>
</section>

<section>
<div class="nad">Stan błędu</div><h2>Przyczyna i naprawa w jednym zdaniu</h2>
<p class="lead">Sześć komunikatów obsługuje wszystkie ścieżki wyjątkowe ścieżki płatnej.
Przy sprawach płatnych komunikat zawiera adres kontaktu.</p>
<div class="siatka">{"".join(karta_blad(b) for b in D["bledu"])}</div>
</section>

<section>
<div class="nad">Antywzorce</div><h2>Czego w tym produkcie nie piszemy</h2>
<table><thead><tr><th>Komunikat</th><th>Dlaczego wypada</th></tr></thead><tbody>{antywzorce}</tbody></table>
</section>
</div></body></html>'''

pathlib.Path("stany-widoku.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("stany-widoku.html gotowa ·", len(DOK) // 1024, "KB")
