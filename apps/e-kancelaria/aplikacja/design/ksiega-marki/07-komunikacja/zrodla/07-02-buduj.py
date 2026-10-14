# -*- coding: utf-8 -*-
"""Szablon strony kampanijnej i lokalnej. Jeden uklad, dwa zestawy danych:
   usluga (co) i miasto (gdzie). Ten sam plik obsluguje 7 stron kampanijnych i 105 lokalnych."""
import json, html, pathlib

D = json.load(open('dane-lokalne.json', encoding='utf-8'))
OUT = pathlib.Path('out'); OUT.mkdir(exist_ok=True)
TOK = pathlib.Path('../tokeny/tokeny.css').read_text(encoding='utf-8')

from znak import sygnet

STYL = """
*{box-sizing:border-box;margin:0}
body{background:var(--tlo-strony);color:var(--tekst-podstawowy);
  font-family:"Plus Jakarta Sans",system-ui,sans-serif;font-size:16px;line-height:1.55}
h1,h2,h3{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;letter-spacing:-.018em;text-wrap:balance}
a{color:var(--marka-mocna)}
:focus-visible{outline:none;box-shadow:0 0 0 2px var(--tlo-powierzchni),0 0 0 4px var(--marka)}
.srodek{max-width:1120px;margin:0 auto;padding-inline:clamp(20px,4vw,40px)}
.nad{font-family:"JetBrains Mono",monospace;font-size:11px;letter-spacing:.16em;
  text-transform:uppercase;color:var(--akcent-tekst-na-jasnym)}
/* pasek — bez nawigacji: strona kampanijna nie ma dokad odsylac */
.pasek{background:var(--tlo-hero);color:var(--tekst-na-ciemnym)}
.pasek .srodek{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:64px}
.znak{display:flex;align-items:center;gap:12px}
.znak b{font-family:"Cormorant Garamond",serif;font-size:19px;font-weight:600}
.znak b i{font-style:normal;color:var(--akcent-dzialanie)}
.pasek .tel{font-size:13.5px;color:rgba(243,241,235,.72)}
/* sekcja otwierajaca: wgranie dokumentu w pierwszym ekranie */
.hero{background:var(--tlo-hero);color:var(--tekst-na-ciemnym);padding-block:clamp(40px,6vw,72px) clamp(48px,7vw,84px)}
.hero .srodek{display:grid;gap:clamp(28px,4vw,56px);grid-template-columns:1fr}
@media(min-width:900px){.hero .srodek{grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);align-items:start}}
.hero h1{font-size:clamp(38px,5.6vw,62px);line-height:1.03;font-weight:300;margin-top:14px}
.hero h1 em{font-style:normal;color:var(--akcent-dzialanie)}
.hero .lead{margin-top:20px;max-width:52ch;color:rgba(243,241,235,.8);font-size:clamp(15px,1.6vw,17px)}
.fakty{margin-top:28px;display:flex;flex-wrap:wrap;gap:10px 26px;font-size:13.5px;color:rgba(243,241,235,.72)}
.fakty span{display:flex;align-items:center;gap:8px}
.fakty svg{width:16px;height:16px;fill:none;stroke:var(--akcent-dzialanie);stroke-width:2;
  stroke-linecap:round;stroke-linejoin:round;flex:none}
/* panel wgrania */
.panel{background:var(--tlo-powierzchni);color:var(--tekst-podstawowy);
  border-radius:var(--promien-3);padding:clamp(22px,3vw,30px);box-shadow:0 24px 48px -28px rgba(0,0,0,.6)}
.panel h2{font-size:22px}
.zrzut{margin-top:16px;border:2px dashed var(--obramowanie-pola);border-radius:var(--promien-2);
  padding:26px 20px;text-align:center;background:var(--tlo-powierzchni-2)}
.zrzut svg{width:30px;height:30px;fill:none;stroke:var(--marka);stroke-width:1.8;
  stroke-linecap:round;stroke-linejoin:round}
.zrzut p{font-size:14px;color:var(--tekst-uzupelniajacy);margin-top:10px}
.zrzut .typy{font-family:"JetBrains Mono",monospace;font-size:11px;color:var(--tekst-etykiety);margin-top:6px}
.przycisk{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;
  padding:13px 22px;border:1px solid transparent;border-radius:var(--promien-2);
  font-family:inherit;font-size:16px;font-weight:600;cursor:pointer;width:100%;
  background:var(--przycisk-glowny-tlo);color:var(--przycisk-glowny-etykieta);margin-top:18px;
  transition:background var(--czas-2) var(--krzywa)}
.przycisk:hover{background:var(--przycisk-glowny-tlo-hover)}
.panel .cena{margin-top:14px;font-size:13.5px;color:var(--tekst-uzupelniajacy);text-align:center}
.panel .cena b{color:var(--tekst-podstawowy)}
/* sekcje */
section{padding-block:clamp(44px,6vw,76px)}
section h2{font-size:clamp(26px,3.6vw,40px);margin-top:10px}
.wstep{margin-top:14px;max-width:60ch;color:var(--tekst-uzupelniajacy)}
.kroki{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));margin-top:32px}
.krok{background:var(--karta-tlo);border:1px solid var(--karta-obramowanie);
  border-radius:var(--promien-3);padding:24px}
.krok .nr{font-family:"Cormorant Garamond",serif;font-size:34px;font-weight:300;
  color:var(--akcent-tekst-na-jasnym);line-height:1}
.krok h3{font-size:19px;margin-top:10px}
.krok p{margin-top:6px;font-size:14px;color:var(--tekst-uzupelniajacy)}
/* termin */
.termin{background:var(--tlo-powierzchni);border:1px solid var(--stan-blad);
  border-radius:var(--promien-3);padding:clamp(22px,3vw,30px);display:flex;gap:24px;
  align-items:center;flex-wrap:wrap;margin-top:8px}
.termin .liczba{font-family:"Cormorant Garamond",serif;font-size:56px;font-weight:600;
  color:var(--stan-blad);line-height:1}
.termin p{max-width:56ch}
.termin .podstawa{font-family:"JetBrains Mono",monospace;font-size:12px;
  color:var(--tekst-etykiety);margin-top:8px}
/* sady */
.sady{display:grid;gap:14px;margin-top:26px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))}
.sad{background:var(--tlo-powierzchni);border:1px solid var(--karta-obramowanie);
  border-radius:var(--promien-2);padding:18px 20px;font-size:14.5px}
.sad .adres{font-family:"JetBrains Mono",monospace;font-size:11.5px;
  color:var(--tekst-etykiety);margin-top:8px}
/* pytania */
.pytania{margin-top:26px;border-top:1px solid var(--obramowanie-subtelne)}
details{border-bottom:1px solid var(--obramowanie-subtelne)}
summary{cursor:pointer;list-style:none;padding:18px 40px 18px 0;position:relative;
  font-family:"Cormorant Garamond",serif;font-size:20px;font-weight:600}
summary::-webkit-details-marker{display:none}
summary::after{content:"";position:absolute;right:8px;top:50%;width:10px;height:10px;
  border-right:2px solid var(--marka);border-bottom:2px solid var(--marka);
  transform:translateY(-70%) rotate(45deg);transition:transform var(--czas-2) var(--krzywa)}
details[open] summary::after{transform:translateY(-30%) rotate(225deg)}
details p{padding-bottom:20px;max-width:70ch;color:var(--tekst-uzupelniajacy);font-size:15px}
/* stopka */
footer{background:var(--tlo-hero);color:rgba(243,241,235,.66);padding-block:36px;font-size:13px}
footer .srodek{display:flex;flex-wrap:wrap;gap:20px;justify-content:space-between;align-items:center}
footer strong{color:var(--tekst-na-ciemnym);font-weight:600}
@media (prefers-reduced-motion: reduce){*{transition-duration:0ms!important}}
"""

IKONA = {
 "zegar": '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 3"/></svg>',
 "tarcza": '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
 "przepis": '<svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h4"/></svg>',
 "wgraj": '<svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>',
}

def strona(klucz_u, klucz_m=None):
    u = D["uslugi"][klucz_u]
    m = D["miasta"][klucz_m] if klucz_m else None
    gdzie = f' — {m["nazwa"]}' if m else ""
    tytul = f'{u["nazwa"]}{gdzie}'
    e = html.escape
    kroki = "".join(
        f'<article class="krok"><div class="nr">{i:02d}</div><h3>{e(t)}</h3><p>{e(o)}</p></article>'
        for i, (t, o) in enumerate(u["kroki"], 1))
    pytania = "".join(
        f'<details{" open" if i == 0 else ""}><summary>{e(p)}</summary><p>{e(a)}</p></details>'
        for i, (p, a) in enumerate(u["pytania"]))
    sady = "".join(
        f'<div class="sad">{e(s)}<div class="adres">{e(m["adres"])}</div></div>' for s in m["sady"]) if m else ""
    sekcja_sady = (f'''<section style="background:var(--tlo-powierzchni-2)"><div class="srodek">
      <div class="nad">Właściwość miejscowa</div>
      <h2>Gdzie składa się sprzeciw w {e(m["miejscownik"])}</h2>
      <p class="wstep">Sprzeciw wnosi się do sądu, który wydał nakaz — jego oznaczenie jest w prawym górnym rogu pisma.
      Poniżej sądy właściwe dla mieszkańców {e(m["miejscownik"])}.</p>
      <div class="sady">{sady}</div></div></section>''') if m else ""
    opis = (f'{u["nazwa"]} w {m["miejscownik"]} — analiza od {u["cena"]}, gotowe pismo w 15 minut. '
            f'Termin {u["termin_dni"]} dni od {u["termin_od"]}.') if m else \
           f'{u["nazwa"]} — analiza od {u["cena"]}, gotowe pismo w 15 minut.'
    return f"""<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(tytul)} — e-kancelaria.app</title>
<meta name="description" content="{e(opis)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap">
<style>{TOK}{STYL}</style></head><body>
<header class="pasek"><div class="srodek">
  <div class="znak">{sygnet(34, "ciemne")}<b>e-kancelaria<i>.app</i></b></div>
  <div class="tel">Pomoc: support@e-kancelaria.app</div>
</div></header>

<div class="hero"><div class="srodek">
  <div>
    <div class="nad" style="color:var(--akcent-dzialanie)">{e(u["nazwa"])}{e(gdzie)}</div>
    <h1>{e(u["naglowek"][0])}<br><em>{e(u["naglowek"][1])}</em></h1>
    <p class="lead">{e(u["lead"])}</p>
    <div class="fakty">
      <span>{IKONA["zegar"]}Wynik do 15 minut po zapłacie</span>
      <span>{IKONA["przepis"]}Przepis i sygnatura przy każdym twierdzeniu</span>
      <span>{IKONA["tarcza"]}Dane szyfrowane, serwery w Unii Europejskiej</span>
    </div>
  </div>
  <form class="panel" onsubmit="return false">
    <h2>{e(u["wgraj_etykieta"])}</h2>
    <div class="zrzut">
      {IKONA["wgraj"]}
      <p>Przeciągnij plik albo wybierz z dysku</p>
      <div class="typy">PDF · JPG · PNG · do 10 plików</div>
    </div>
    <button class="przycisk" type="submit">Rozpocznij analizę — {e(u["cena"])}</button>
    <p class="cena">Analiza <b>{e(u["cena"])}</b> · z gotowym pismem <b>{e(u["cena_pismo"])}</b> · bez rejestracji</p>
  </form>
</div></div>

<section><div class="srodek">
  <div class="nad">Termin</div>
  <h2 style="margin-bottom:24px">Ile masz czasu</h2>
  <div class="termin">
    <div class="liczba">{u["termin_dni"]} dni</div>
    <div>
      <p><strong>Termin biegnie od {e(u["termin_od"])}</strong>, nie od daty wydania pisma.
      Wniesienie sprzeciwu w terminie powoduje utratę mocy nakazu w całości i przeniesienie sprawy
      do postępowania zwykłego, w którym ciężar dowodu spoczywa na powodzie.</p>
      <div class="podstawa">{e(u["podstawa"])}</div>
    </div>
  </div>
</div></section>

<section style="background:var(--tlo-powierzchni-2)"><div class="srodek">
  <div class="nad">Jak to działa</div>
  <h2>Trzy kroki</h2>
  <div class="kroki">{kroki}</div>
</div></section>

{sekcja_sady}

<section><div class="srodek">
  <div class="nad">Częste pytania</div>
  <h2>{e(u["nazwa"])} — co warto wiedzieć</h2>
  <div class="pytania">{pytania}</div>
</div></section>

<footer><div class="srodek">
  <div><strong>e-kancelaria.app</strong> · Kancelaria pomocy prawnej online</div>
  <div style="max-width:62ch">Serwis nie jest kancelarią adwokacką ani radcowską. Analiza ma charakter
  informacyjny i pomocniczy; nie stanowi porady prawnej.</div>
</div></footer>
</body></html>"""

n = 0
for ku in D["uslugi"]:
    (OUT / f"{ku}.html").write_text(strona(ku), encoding="utf-8"); n += 1
    for km in D["miasta"]:
        (OUT / f"{ku}-{km}.html").write_text(strona(ku, km), encoding="utf-8"); n += 1
print(f"stron wygenerowanych: {n} (1 kampanijna + {len(D['miasta'])} lokalne z jednego szablonu)")
print("docelowo: 7 uslug x (1 + 15 miast) = 112 stron z tego samego pliku")
