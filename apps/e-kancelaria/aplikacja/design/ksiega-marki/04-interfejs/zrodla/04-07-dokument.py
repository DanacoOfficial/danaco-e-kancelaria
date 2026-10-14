# -*- coding: utf-8 -*-
"""Sciezka zgloszenia — diagram i macierz stanow z pliku danych."""
import json, html, pathlib
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama
D = json.load(open("sciezka.json", encoding="utf-8"))
e = html.escape

def kolumna(k):
    stany = "".join(
        f'<li><b>{e(s["stan"])}</b><span>{e(s["opis"])}</span></li>' for s in k["stany"])
    znacznik = ('<span class="zn zn-ok">potwierdzony</span>' if k["potwierdzony"]
                else '<span class="zn zn-do">do potwierdzenia</span>')
    return f'''<div class="krok">
      <div class="krok-glowa"><span class="nr">{k["nr"]}</span>
        <div><h3>{e(k["nazwa"])}</h3>{znacznik}</div></div>
      <p class="krok-op">{e(k["tresc"])}</p>
      <ul class="stany">{stany}</ul>
    </div>'''

wyjatkowe = "".join(
    f'<tr><td><b>{e(w["nazwa"])}</b><span class="gdzie">{e(w["gdzie"])}</span></td>'
    f'<td class="koszt">{e(w["koszt"])}</td><td>{e(w["rozwiazanie"])}</td></tr>'
    for w in D["wyjatkowe"])

po = "".join(
    f'<div class="po"><h4>{e(p["nazwa"])}</h4><p>{e(p["opis"])}</p></div>' for p in D["po_platnosci"])

DOK = f'''<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ścieżka zgłoszenia — przepływ i stany</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Plus+Jakarta+Sans:wght@400;600;700&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
:root{{--krem:#F3F1EB;--biel:#fff;--pow2:#F8F7F3;--atrament:#0C1F14;--zielen700:#1A4D2E;--zielen600:#2D6B48;
--zloto:#AE8A38;--zlotoC:#8C6F2D;--zlotoT:#6E5724;--linia:#E8E5DD;--linia2:#D9D6CC;
--tekst2:#4A5C52;--tekst3:#5F7168;--blad:#C4392A;
--ui:"Plus Jakarta Sans",system-ui,sans-serif;--display:"Cormorant Garamond",Georgia,serif;--mono:"JetBrains Mono",monospace}}
*{{box-sizing:border-box;margin:0}}
body{{background:var(--krem);color:var(--atrament);font-family:var(--ui);font-size:16px;line-height:24px}}
.owij{{max-width:1120px;margin:0 auto;padding:48px 28px 96px}}
h1{{font-family:var(--display);font-size:48px;line-height:56px;font-weight:600;letter-spacing:-.02em}}
h2{{font-family:var(--display);font-size:32px;line-height:40px;font-weight:600}}
h3{{font-family:var(--display);font-size:21px;font-weight:600}}
h4{{font-family:var(--display);font-size:25px;line-height:32px;font-weight:600}}
.nad{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.16em;text-transform:uppercase;color:var(--zlotoT)}}
.lead{{max-width:70ch;color:var(--tekst2);margin-top:12px}}
section{{margin-top:46px;border-top:1px solid var(--linia);padding-top:26px}}
.kroki{{display:grid;gap:16px;grid-template-columns:1fr;margin-top:24px}}
@media(min-width:900px){{.kroki{{grid-template-columns:repeat(3,1fr)}}}}
.krok{{background:var(--biel);border:1px solid var(--linia);border-radius:16px;padding:22px}}
.krok-glowa{{display:flex;gap:14px;align-items:flex-start}}
.krok-glowa .nr{{font-family:var(--display);font-size:34px;font-weight:600;color:var(--zlotoT);line-height:.9}}
.zn{{display:inline-block;margin-top:6px;font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.1em;
  text-transform:uppercase;padding:3px 8px;border-radius:999px}}
.zn-ok{{background:rgba(45,107,72,.12);color:var(--zielen700)}}
.zn-do{{background:rgba(174,138,56,.16);color:var(--zlotoT)}}
.krok-op{{margin-top:12px;font-size:16px;line-height:24px;color:var(--tekst2)}}
.stany{{list-style:none;padding:0;margin-top:16px;border-top:1px solid var(--linia)}}
.stany li{{padding:10px 0;border-bottom:1px solid var(--linia)}}
.stany b{{display:block;font-size:13px;line-height:20px;font-family:var(--mono);letter-spacing:.06em;
  text-transform:uppercase;color:var(--zielen700)}}
.stany span{{display:block;margin-top:4px;font-size:13px;line-height:20px;color:var(--tekst2)}}
.po-siatka{{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));margin-top:20px}}
.po{{background:var(--atrament);color:var(--krem);border-radius:16px;padding:22px}}
.po h4{{color:var(--krem)}}
.po p{{margin-top:8px;font-size:16px;line-height:24px;color:rgba(243,241,235,.75)}}
table{{border-collapse:collapse;width:100%;margin-top:20px;font-size:16px;line-height:24px;background:var(--biel)}}
th,td{{text-align:left;padding:12px;border-bottom:1px solid var(--linia);vertical-align:top}}
th{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.1em;text-transform:uppercase;color:var(--tekst3)}}
td .gdzie{{display:block;font-family:var(--mono);font-size:11px;line-height:16px;color:var(--tekst3);margin-top:4px}}
td.koszt{{color:var(--blad);width:28%}}
.uwaga{{background:var(--biel);border-left:3px solid var(--zloto);padding:20px 22px;margin-top:22px;
  color:var(--tekst2);font-size:16px;line-height:24px;max-width:80ch}}
</style></head><body><div class="owij">
<div class="nad">Tablica A · 04 — szkic roboczy</div>
<h1>Ścieżka zgłoszenia</h1>
<p class="lead">Ścieżka ma trzy kroki, nie pięć — pierwotne założenie z etapu I było błędne.
Krok pierwszy odczytałem z witryny produkcyjnej: dwanaście kart nazywa <b>sytuacje życiowe</b>,
nie dziedziny prawa. To dobra decyzja produktowa i utrwalam ją jako regułę, zamiast proponować zmianę.</p>

<section>
<div class="nad">Przepływ</div>
<h2>Trzy kroki, piętnaście stanów</h2>
<div class="kroki">{"".join(kolumna(k) for k in D["kroki"])}</div>
<div class="po-siatka">{po}</div>
</section>

<section>
<div class="nad">Ścieżki wyjątkowe</div>
<h2>Gdzie produkt traci pieniądze najciszej</h2>
<p class="lead">Cztery zdarzenia, po których użytkownik odchodzi bez śladu w statystykach —
bo formalnie nic się nie zepsuło.</p>
<table>
<thead><tr><th>Zdarzenie</th><th>Koszt</th><th>Rozwiązanie w układzie</th></tr></thead>
<tbody>{wyjatkowe}</tbody>
</table>
</section>

<section>
<div class="nad">Zastrzeżenie</div>
<h2>Co jest potwierdzone, a co nie</h2>
<div class="uwaga">{e(D["zrodlo"])}</div>
<p class="lead" style="margin-top:16px">Kroki 2 i 3 opisałem na podstawie treści serwisu — cennika,
zakresu pakietów i deklaracji „bez rejestracji” — oraz komponentu wgrywania plików. Ich stany wymagają
zestawienia z rzeczywistym formularzem, zanim wejdą do dokumentu kanonicznego.</p>
</section>
</div></body></html>'''
pathlib.Path("sciezka-zgloszenia.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("sciezka-zgloszenia.html gotowa")
