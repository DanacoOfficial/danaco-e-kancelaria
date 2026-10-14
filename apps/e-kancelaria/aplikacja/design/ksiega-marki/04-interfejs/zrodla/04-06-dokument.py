# -*- coding: utf-8 -*-
"""Wzorzec widoku ladowania — dokument czyta ustalenia audytu maszynowego."""
import json, html, pathlib
import sys as _sys
_sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele, metryczka   # tabela przewija się sama; metryczka = skąd liczby
D = json.load(open("ustalenia.json", encoding="utf-8")); e = html.escape
P = D["pomiar"]

WAGI = {"systemowa": ("systemowa", "#8C6F2D"), "dostepnosc": ("dostępność", "#C4392A"),
        "potwierdzenie": ("potwierdzenie", "#2D6B48")}

def ustalenie(u, i):
    et, kol = WAGI[u["waga"]]
    return f'''<article class="ust" style="--kol:{kol}">
      <div class="ust-glowa"><span class="nrx">{i}</span>
        <div><span class="waga">{e(et)}</span><h3>{e(u["tytul"])}</h3></div></div>
      <p>{e(u["opis"])}</p>
      <p class="regula"><b>Reguła:</b> {e(u["regula"])}</p>
      <p class="rozstrzyg"><b>Rozstrzygnięcie:</b> {e(u["rozstrzygniecie"])}</p>
    </article>'''

ZNACZNIK_OPC = ' <span class="opcjonalny">opcjonalny</span>'

def wiersz_bloku(i, b):
    klasa = "" if b["obowiazkowy"] else "opc"
    znacznik = "" if b["obowiazkowy"] else ZNACZNIK_OPC
    dzialan = b["dzialan"] or "—"
    return (f'<tr class="{klasa}"><td class="nrb">{i}</td>'
            f'<td><b>{e(b["blok"])}</b>{znacznik}</td>'
            f'<td>{e(b["opis"])}</td><td class="liczba">{dzialan}</td></tr>')

bloki = "".join(wiersz_bloku(i, b) for i, b in enumerate(D["wzorzec"], 1))

DOK = f'''<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wzorzec widoku lądowania — audyt i reguła</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Plus+Jakarta+Sans:wght@400;600;700&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
:root{{--krem:#F3F1EB;--biel:#fff;--atrament:#0C1F14;--zielen700:#1A4D2E;--zloto:#AE8A38;--zlotoT:#6E5724;
--linia:#E8E5DD;--tekst2:#4A5C52;--tekst3:#5F7168;--blad:#C4392A;
--ui:"Plus Jakarta Sans",system-ui,sans-serif;--display:"Cormorant Garamond",Georgia,serif;--mono:"JetBrains Mono",monospace}}
*{{box-sizing:border-box;margin:0}}
body{{background:var(--krem);color:var(--atrament);font-family:var(--ui);font-size:16px;line-height:24px}}
.owij{{max-width:1060px;margin:0 auto;padding:48px 28px 96px}}
h1{{font-family:var(--display);font-size:48px;line-height:56px;font-weight:600;letter-spacing:-.02em}}
h2{{font-family:var(--display);font-size:32px;line-height:40px;font-weight:600}}
h3{{font-family:var(--display);font-size:21px;font-weight:600}}
.nad{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.16em;text-transform:uppercase;color:var(--zlotoT)}}
.lead{{max-width:70ch;color:var(--tekst2);margin-top:12px}}
section{{margin-top:46px;border-top:1px solid var(--linia);padding-top:26px}}
.liczby{{display:grid;gap:2px;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));margin-top:24px}}
.liczby div{{background:var(--biel);padding:18px}}
.liczby b{{font-family:var(--display);font-size:32px;font-weight:600;display:block;line-height:1}}
.liczby span{{display:block;margin-top:6px;font-size:13px;line-height:20px;color:var(--tekst2)}}
.liczby .zle b{{color:var(--blad)}}
.ust{{background:var(--biel);border-left:3px solid var(--kol);padding:22px 24px;margin-top:16px}}
.ust-glowa{{display:flex;gap:14px;align-items:flex-start}}
.nrx{{font-family:var(--display);font-size:30px;font-weight:600;color:var(--kol);line-height:.9}}
.waga{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.12em;text-transform:uppercase;color:var(--kol)}}
.ust p{{margin-top:10px;max-width:76ch;color:var(--tekst2);font-size:16px;line-height:24px}}
.regula,.rozstrzyg{{font-size:13px;line-height:20px}}
.regula b,.rozstrzyg b{{color:var(--atrament)}}
.rozstrzyg{{border-top:1px dashed var(--linia);padding-top:10px}}
table{{border-collapse:collapse;width:100%;margin-top:20px;font-size:16px;line-height:24px;background:var(--biel)}}
th,td{{text-align:left;padding:10px 12px;border-bottom:1px solid var(--linia);vertical-align:top}}
th{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.1em;text-transform:uppercase;color:var(--tekst3)}}
td.nrb{{font-family:var(--mono);color:var(--tekst3);width:5%}}
td.liczba{{font-family:var(--mono);text-align:center;width:12%}}
tr.opc{{color:var(--tekst3)}}
.opcjonalny{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.1em;text-transform:uppercase;color:var(--zlotoT)}}
.kod{{background:var(--atrament);color:#7CC29A;font-family:var(--mono);font-size:13px;line-height:20px;
  padding:18px 20px;margin-top:18px;overflow-x:auto;white-space:pre}}
.uwaga{{background:var(--biel);border-left:3px solid var(--zloto);padding:20px 22px;margin-top:20px;
  max-width:80ch;color:var(--tekst2);font-size:16px;line-height:24px}}
</style></head><body><div class="owij">
<div class="nad">Tablica A · 03 — szkic roboczy</div>
<h1>Wzorzec widoku lądowania</h1>
<p class="lead">Wzorzec nie powstał z gustu. Uruchomiłem audyt maszynowy na stronie głównej i zbudowałem
układ tak, żeby usuwał to, co audyt znalazł. {e(D["zrodlo"].split(", ")[1])}.</p>

<div class="liczby">
  <div><b>{P["dzialan_wypelnionych"]}</b><span>działań wypełnionych na stronie</span></div>
  <div class="zle"><b>{P["etykiet_tego_samego_dzialania"]}</b><span>brzmień tego samego działania</span></div>
  <div class="zle"><b>{P["tekstow_ponizej_progu"]}</b><span>tekstów poniżej progu kontrastu</span></div>
  <div class="zle"><b>{P["pol_ponizej_44"]}</b><span>pól dotykowych poniżej 44 px</span></div>
  <div><b>{P["h1"]}</b><span>nagłówek h1, zero przeskoków</span></div>
</div>

<section>
<div class="nad">Ustalenia audytu</div>
<h2>Co znalazł pomiar</h2>
{"".join(ustalenie(u, i) for i, u in enumerate(D["ustalenia"], 1))}
</section>

<section>
<div class="nad">Reguła</div>
<h2>Jedno działanie nadrzędne — doprecyzowanie</h2>
<div class="uwaga">{e(D["regula_dzialania"])}</div>
<p class="lead" style="margin-top:14px">Pomiar na stronie głównej: najwięcej
<b>{P["najwiecej_w_jednym_oknie"]}</b> działania wypełnione naraz w oknie 900 px. Reguła w tej postaci
jest sprawdzalna, a nie uznaniowa.</p>
</section>

<section>
<div class="nad">Wzorzec</div>
<h2>Dziewięć bloków, jedno brzmienie działania</h2>
<table>
<thead><tr><th>#</th><th>Blok</th><th>Zawartość</th><th>Działań</th></tr></thead>
<tbody>{bloki}</tbody>
</table>
</section>

<section>
<div class="nad">Narzędzie</div>
<h2>Audyt jako skrypt, nie jako opinia</h2>
<p class="lead">Plik <span class="mono">audyt-wzorca.js</span> wkleja się do konsoli przeglądarki
na dowolnej stronie serwisu i zwraca komplet pomiarów. Ten sam skrypt wchodzi do przeglądu wizualnego
przed wdrożeniem szablonu strony lokalnej — tego, który obsługuje 120 stron.</p>
<div class="kod">barw_dzialania: 2          → powinno być 1
etykiety_w_wielu_barwach:  „Rozpocznij analizę”
tekstow_ponizej_progu: 69  → powinno być 0
pol_ponizej_44: 21         → powinno być 0
h1: 1 · przeskoki_poziomow: 0  → bez zastrzeżeń</div>
</section>
{metryczka(D, "wzorzec/ustalenia.json")}
</div></body></html>'''
pathlib.Path("wzorzec-ladowania.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("wzorzec-ladowania.html gotowa")
