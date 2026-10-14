# -*- coding: utf-8 -*-
"""Koncept kampanii — mapa terminow i warianty naglowka.
   Kazdy wpis wymaga potwierdzenia przez prawnika klienta przed publikacja."""
import json, html, pathlib
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

# (dziedzina, czynnosc, termin, od czego biegnie, podstawa, pewnosc)
# pewnosc: "ustalony" — termin kodeksowy o jednym brzmieniu;
#          "zalezny" — zalezy od trybu lub zdarzenia, w kreacji wymaga zawezenia
TERMINY = [
 ("Cywilne","Sprzeciw od nakazu zapłaty (postępowanie upominawcze)","2 tygodnie","doręczenia nakazu","art. 503 § 1 KPC","ustalony"),
 ("Cywilne","Sprzeciw od nakazu z e-sądu (EPU)","2 tygodnie","doręczenia nakazu","art. 503 § 1 w zw. z art. 505<sup>37</sup> § 1 KPC","ustalony"),
 ("Cywilne","Zarzuty od nakazu w postępowaniu nakazowym","2 tygodnie","doręczenia nakazu","art. 491 § 1 KPC","ustalony"),
 ("Cywilne","Sprzeciw od wyroku zaocznego","2 tygodnie","doręczenia wyroku","art. 344 § 1 KPC","ustalony"),
 ("Cywilne","Wniosek o uzasadnienie wyroku","tydzień","ogłoszenia wyroku","art. 328 § 1 KPC","ustalony"),
 ("Cywilne","Apelacja","2 tygodnie","doręczenia wyroku z uzasadnieniem","art. 369 § 1 KPC","ustalony"),
 ("Cywilne","Zażalenie","tydzień","doręczenia postanowienia","art. 394 § 2 KPC","ustalony"),
 ("Egzekucja","Skarga na czynności komornika","tydzień","dokonania czynności","art. 767 § 4 KPC","ustalony"),
 ("Praca","Odwołanie od wypowiedzenia umowy o pracę","21 dni","doręczenia wypowiedzenia","art. 264 § 1 KP","ustalony"),
 ("Praca","Odwołanie od rozwiązania bez wypowiedzenia","21 dni","doręczenia oświadczenia","art. 264 § 2 KP","ustalony"),
 ("Socjalne","Odwołanie od decyzji ZUS","miesiąc","doręczenia decyzji","art. 477<sup>9</sup> § 1 KPC","ustalony"),
 ("Administracja","Odwołanie od decyzji administracyjnej","14 dni","doręczenia decyzji","art. 129 § 2 KPA","ustalony"),
 ("Budowlane","Odwołanie od decyzji o pozwoleniu na budowę","14 dni","doręczenia decyzji","art. 129 § 2 KPA","ustalony"),
 ("Skarbowe","Odwołanie od decyzji organu podatkowego","14 dni","doręczenia decyzji","art. 223 § 2 Ordynacji podatkowej","ustalony"),
 ("Spadki","Odrzucenie spadku","6 miesięcy","dnia dowiedzenia się o tytule powołania","art. 1015 § 1 KC","zalezny"),
 ("Konsumenckie","Odstąpienie od umowy zawartej na odległość","14 dni","otrzymania rzeczy","art. 27 ustawy o prawach konsumenta","ustalony"),
 ("Konsumenckie","Rękojmia — odpowiedzialność sprzedawcy","2 lata","wydania rzeczy","art. 568 § 1 KC","zalezny"),
 ("Windykacja","Przedawnienie roszczenia z działalności gospodarczej","3 lata","dnia wymagalności","art. 118 KC","zalezny"),
 ("Windykacja","Przedawnienie roszczenia majątkowego — zasada","6 lat","dnia wymagalności","art. 118 KC","zalezny"),
 ("Spółki","Powództwo o uchylenie uchwały wspólników","miesiąc","powzięcia wiadomości o uchwale","art. 251 KSH","zalezny"),
 ("Karne","Wniosek o uzasadnienie wyroku","tydzień","ogłoszenia wyroku","art. 422 § 1 KPK","ustalony"),
 ("Karne","Apelacja","14 dni","doręczenia wyroku z uzasadnieniem","art. 445 § 1 KPK","ustalony"),
]

# Warianty naglowka: liczba jest obrazem, czasownik nazywa skutek
NAGLOWKI = [
 ("nadrzedny","Termin biegnie. Ty jeszcze nie.","koncept kampanii — wszystkie kanały"),
 ("nakaz","Masz 14 dni. Zdążymy.","sprzeciw od nakazu zapłaty"),
 ("nakaz","Nakaz z sądu to nie wyrok.","zdjęcie lęku przed pismem"),
 ("windykacja","Trzy lata to nie zawsze trzy lata.","przedawnienie — wariant informacyjny"),
 ("windykacja","Zanim zapłacisz — sprawdź, czy musisz.","przedawnienie — wariant decyzyjny"),
 ("praca","21 dni. Tyle trwa Twoje prawo do odwołania.","wypowiedzenie umowy o pracę"),
 ("spadek","Sześć miesięcy na decyzję, której nie da się cofnąć.","odrzucenie spadku"),
 ("zus","Miesiąc na odwołanie. Decyzja to nie ostatnie słowo.","decyzja ZUS"),
 ("umowa","Przeczytaj, zanim podpiszesz. Potem to już negocjacje.","analiza umowy"),
 ("konsument","14 dni na zwrot. Bez podawania powodu.","odstąpienie od umowy"),
 ("cena","500 zł za pół godziny rozmowy. Albo 99 zł za odpowiedź.","wariant cenowy — kanały wynikowe"),
 ("dostepnosc","Sądy pracują od ósmej. My całą dobę.","wariant dostępności"),
]

ZAKAZY = [
 'Nie obiecuje wygranej, umorzenia długu ani „skasowania” zobowiązania.',
 "Nie straszy komornikiem, licytacją mieszkania ani odpowiedzialnością karną.",
 "Nie podszywa się pod pismo sądowe, urząd ani firmę windykacyjną — także formą graficzną.",
 "Nie podaje terminu bez wskazania, od czego biegnie; sam termin bez zdarzenia wprowadza w błąd.",
 "Nie nazywa serwisu kancelarią; w każdej kreacji z ceną pojawia się charakter usługi.",
 "Nie używa liczb, których nie da się poprzeć — statystyka bez źródła wypada z kreacji.",
]

def dok():
    e = html.escape
    wiersze = "".join(
      f'<tr class="{"zal" if p=="zalezny" else ""}">'
      f'<td>{e(dz)}</td><td>{e(cz)}</td><td class="termin">{e(t)}</td>'
      f'<td>od {e(od)}</td><td class="mono">{e(pod)}</td>'
      f'<td>{"zależny" if p=="zalezny" else "ustalony"}</td></tr>'
      for dz, cz, t, od, pod, p in TERMINY)
    nagl = "".join(
      f'<tr><td class="mono">{e(k)}</td><td class="nag">{e(n)}</td><td>{e(u)}</td></tr>'
      for k, n, u in NAGLOWKI)
    zak = "".join(f'<li>{e(z)}</li>' for z in ZAKAZY)
    ustalone = sum(1 for *_, p in TERMINY if p == "ustalony")
    return ustalone, wiersze, nagl, zak

if __name__ == "__main__":
    u, *_ = dok()
    print(f"terminow w mapie: {len(TERMINY)} · ustalonych: {u} · zaleznych: {len(TERMINY)-u}")
    print(f"wariantow naglowka: {len(NAGLOWKI)} · regul zakazujacych: {len(ZAKAZY)}")

def zapisz_html():
    ustalone, wiersze, nagl, zak = dok()
    doc = f'''<!doctype html><html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Koncept kampanii — mapa terminów</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&family=Plus+Jakarta+Sans:wght@400;600&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
:root{{--krem:#F3F1EB;--biel:#fff;--atrament:#0C1F14;--zielen:#1A4D2E;--zloto:#AE8A38;--zlotoT:#6E5724;
--linia:#E8E5DD;--tekst2:#4A5C52;--tekst3:#5F7168;--blad:#C4392A;
--ui:"Plus Jakarta Sans",system-ui,sans-serif;--display:"Cormorant Garamond",Georgia,serif;--mono:"JetBrains Mono",monospace}}
*{{box-sizing:border-box;margin:0}}
body{{background:var(--krem);color:var(--atrament);font-family:var(--ui);font-size:16px;line-height:24px}}
.owij{{max-width:1080px;margin:0 auto;padding:0 0 96px}}
.glowa{{background:var(--atrament);color:var(--krem);padding:56px 32px 48px}}
.glowa .w{{max-width:1016px;margin:0 auto}}
h1{{font-family:var(--display);font-size:clamp(38px,6vw,68px);font-weight:300;line-height:1.02;letter-spacing:-.025em}}
h1 em{{font-style:normal;color:var(--zloto)}}
h2{{font-family:var(--display);font-size:28px;font-weight:600}}
.nad{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.16em;text-transform:uppercase;color:var(--zloto)}}
.lead{{max-width:66ch;margin-top:20px;color:rgba(243,241,235,.8)}}
section{{padding:0 32px;margin-top:48px}}
section .w{{max-width:1016px;margin:0 auto;border-top:1px solid var(--linia);padding-top:26px}}
section .nad{{color:var(--zlotoT)}}
p.op{{max-width:68ch;color:var(--tekst2);margin-top:12px}}
table{{border-collapse:collapse;width:100%;margin-top:20px;font-size:13px;line-height:20px;background:var(--biel)}}
th,td{{text-align:left;padding:9px 11px;border-bottom:1px solid var(--linia);vertical-align:top}}
th{{font-family:var(--mono);font-size:11px;line-height:16px;letter-spacing:.1em;text-transform:uppercase;color:var(--tekst3)}}
td.termin{{font-family:var(--display);font-size:17px;font-weight:600;color:var(--zielen);white-space:nowrap}}
td.mono,.mono{{font-family:var(--mono);font-size:13px;line-height:20px}}
tr.zal td.termin{{color:var(--zlotoT)}}
tr.zal td:last-child{{color:var(--zlotoT)}}
td.nag{{font-family:var(--display);font-size:25px;line-height:32px;font-weight:600;max-width:34ch}}
.uwaga{{background:var(--biel);border-left:3px solid var(--blad);padding:20px 22px;margin-top:20px}}
.uwaga p{{max-width:74ch;color:var(--tekst2);margin-top:8px}}
ul.zakazy{{margin-top:14px;padding-left:20px}}
ul.zakazy li{{margin-top:9px;max-width:74ch;color:var(--tekst2)}}
.mech{{display:grid;gap:16px;grid-template-columns:1fr;margin-top:22px}}
@media(min-width:820px){{.mech{{grid-template-columns:repeat(3,1fr)}}}}
.mech div{{background:var(--biel);border:1px solid var(--linia);padding:20px}}
.mech b{{font-family:var(--display);font-size:25px;line-height:32px;font-weight:600;display:block}}
.mech p{{margin-top:8px;font-size:13px;line-height:20px;color:var(--tekst2)}}
</style></head><body><div class="owij">
<header class="glowa"><div class="w">
<div class="nad">Tablica F · 01 — szkic roboczy</div>
<h1>Termin biegnie.<br><em>Ty jeszcze nie.</em></h1>
<p class="lead">Prawdziwym przeciwnikiem klienta nie jest wierzyciel ani pracodawca, tylko zegar.
Każda sprawa, którą serwis obsługuje, ma termin — i to termin, nie cena, jest jedynym argumentem,
którego konkurencja nie skopiuje obniżką. Kampania sprzedaje odzyskany czas na decyzję.</p>
</div></header>

<section><div class="w">
<div class="nad">Mechanizm</div>
<h2>Dlaczego liczba wystarcza za obraz</h2>
<div class="mech">
<div><b>Liczba jest obrazem</b><p>Format 300 × 250 nie pomieści fotografii i nagłówka naraz.
Liczba dni złożona krojem dziełowym działa jako obraz i jako treść jednocześnie — kampania nie zależy
od zdjęcia, którego jeszcze nie ma.</p></div>
<div><b>Termin różnicuje sprawy</b><p>Jeden koncept obsługuje dwanaście dziedzin, bo w każdej liczba
jest inna. To ta sama kreacja, nie ta sama treść — a wyszukiwarka widzi dwanaście różnych stron.</p></div>
<div><b>Termin nie jest obietnicą</b><p>Kampania oparta na skuteczności obiecuje wynik, którego serwis
nie kontroluje. Termin jest faktem z kodeksu — można go podać bez ryzyka i bez straszenia.</p></div>
</div>
</div></section>

<section><div class="w">
<div class="nad">Treść kampanii</div>
<h2>Mapa terminów — {len(TERMINY)} pozycji</h2>
<p class="op">Ta tabela jest zarazem treścią kampanii i warstwą danych generatora kreacji:
zasila nagłówki, strony lokalne i okładki udostępniania. Wiersze oznaczone jako
<span style="color:var(--zlotoT)">zależne</span> nie nadają się do kreacji z samą liczbą — wymagają
zawężenia, bo termin zależy od trybu albo od zdarzenia.</p>
<table>
<thead><tr><th>Dziedzina</th><th>Czynność</th><th>Termin</th><th>Biegnie</th><th>Podstawa — do potwierdzenia</th><th>Charakter</th></tr></thead>
<tbody>{wiersze}</tbody>
</table>
<div class="uwaga">
<b style="font-family:var(--display);font-size:25px;line-height:32px">Warunek publikacji</b>
<p>Długości terminów zestawiono na podstawie przepisów w brzmieniu ogólnym. <b>Numery artykułów
podano orientacyjnie i wymagają sprawdzenia w aktualnym tekście ustawy</b> — część przepisów była
w ostatnich latach przenumerowana, a niektóre terminy mają odrębną podstawę dla samego terminu
i dla skutku jego wniesienia.</p>
<p>Dwie pozycje zostały już skorygowane po zestawieniu z materiałem klienta: podstawą wniesienia
sprzeciwu jest art. 503 § 1 KPC, a nie art. 505 § 1 KPC, a braki formalne po przekazaniu z EPU
reguluje art. 505<sup>37</sup> § 1 KPC. Źródłem korekty jest strona <span class="mono">/przyklad-analizy</span>
serwisu — czyli treść, którą klient sam publikuje.</p>
<p>Przed publikacją każdą pozycję potwierdza prawnik po stronie klienta: długość terminu, zdarzenie
początkowe, sposób liczenia i podstawę prawną. Kreacja podająca błędny termin jest w tej kategorii
szkodą, nie usterką.</p>
<p>Wykonawca nie jest kancelarią i nie świadczy pomocy prawnej; mapa jest materiałem roboczym
do weryfikacji, nie opinią.</p>
</div>
</div></section>

<section><div class="w">
<div class="nad">Kreacja</div>
<h2>Dwanaście wariantów nagłówka</h2>
<p class="op">Każdy zbudowany tak samo: fakt, potem czasownik skutku. Bez wykrzykników, bez pytań
retorycznych, bez drugiej osoby liczby mnogiej.</p>
<table>
<thead><tr><th>Klucz</th><th>Nagłówek</th><th>Zastosowanie</th></tr></thead>
<tbody>{nagl}</tbody>
</table>
</div></section>

<section><div class="w">
<div class="nad">Granice</div>
<h2>Czego kampania nie robi</h2>
<p class="op">W tej kategorii łatwo sprzedać strachem i trudno się z tego wycofać. Sześć reguł
obowiązuje każdą kreację, w każdym kanale.</p>
<ul class="zakazy">{zak}</ul>
</div></section>
</div></body></html>'''
    pathlib.Path("koncept-kampanii.html").write_text(owin_tabele(doc), encoding="utf-8")
    return len(doc)

if __name__ == "__main__":
    print("dokument:", zapisz_html() // 1024, "KB")
