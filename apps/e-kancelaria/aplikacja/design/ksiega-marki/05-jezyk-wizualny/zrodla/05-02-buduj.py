# -*- coding: utf-8 -*-
"""Rozdział V · 5.2 — grafika informacyjna: jak rysować dane prawne."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
sys.path.insert(0, str(K))
from wspolne import glowa   # noqa: E402
from znak import sygnet     # noqa: E402
import wykresy              # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

D = json.loads((K / "dane.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")

ZASADY = [
 ("Rysunek powstaje z danych", "Każdy rysunek w tym rozdziale renderuje się z pliku "
  "<code>dane.json</code>. Zmiana liczby zmienia rysunek — nie trzeba go przerysowywać, "
  "więc nie da się go zapomnieć."),
 ("Barwa nie niesie znaczenia sama", "Waga argumentu ma barwę, liczbę wypełnionych pól "
  "i podpis słowem. Wystarczy jedno z trzech, żeby zrozumieć rysunek."),
 ("Termin ma zawsze datę", "Sam licznik „pozostały 2 dni” nie mówi, do kiedy. Data i licznik "
  "stoją razem, bo użytkownik czyta pismo w środę, a działa w piątek."),
 ("Jedna skala na rysunek", "Bez dwóch osi, bez podwójnych jednostek, bez skali przerywanej. "
  "Rysunek, który wymaga wyjaśnienia skali, jest źle narysowany."),
 ("Każdy rysunek ma tekst zastępczy", "Nie „wykres”, tylko zdanie z liczbami: „14 dni od "
  "doręczenia 12.04.2026 do upływu 26.04.2026, pozostały 2 dni”."),
 ("Liczba na rysunku, nie w legendzie", "Podpis stoi przy tym, co opisuje. Legenda to koszt "
  "przenoszenia wzroku i pierwszy element, który znika przy druku jednobarwnym."),
 ("Bez wykresu kołowego powyżej trzech części", "Oko nie porównuje kątów. Cztery kategorie "
  "to słupki poziome z podpisami."),
 ("Rysunek musi działać w druku jednobarwnym", "Sprawdzenie: wydruk w skali szarości. "
  "Jeśli rysunek przestaje być czytelny, znaczenie niosła sama barwa."),
 ("Podpisy nie nachodzą na siebie", "Rozmieszczenie podpisów wylicza program: szacuje szerokość "
  "napisu i przydziela mu wolny pas nad albo pod osią, prowadząc kreskę do punktu. Podpis "
  "przesunięty ręcznie przestaje pasować przy pierwszej zmianie danych."),
 ("Znak może być złoty, napis nie", "Złoto 500 na bieli daje 3,23 : 1 — dość dla rysunku "
  "(próg 3 : 1), za mało dla tekstu (próg 4,5 : 1). Znacznik zostaje złoty, podpis schodzi "
  "do złota 700. To ta sama reguła, co przy znaku marki."),
]

TYPY = [
 ("Oś terminu", "Jedno zdarzenie z datą początku i końca.",
  "Sprzeciw, odwołanie, apelacja, odstąpienie od umowy."),
 ("Oś biegu", "Wiele zdarzeń rozłożonych w czasie, z podziałem na okresy.",
  "Przedawnienie, historia sprawy, kolejne pisma w postępowaniu."),
 ("Waga argumentów", "Lista pozycji z porządkiem ważności.",
  "Podstawy sprzeciwu, mocne i słabe strony sprawy."),
 ("Porównanie wartości", "Kilka wielkości tej samej jednostki, z odniesieniem.",
  "Koszt, czas realizacji, kwota roszczenia wobec kosztów procesu."),
 ("Łańcuch podmiotów", "Przepływ prawa albo obowiązku między stronami.",
  "Cesja wierzytelności, droga pisma przez sąd."),
 ("Rozgałęzienie", "Wybór z następstwami — co się stanie, jeśli.",
  "Ścieżka po nakazie zapłaty: sprzeciw, ugoda, brak reakcji."),
]

def zasady():
    return "".join(
        f'<div class="zas"><b>{e(t)}</b><span>{o}</span></div>' for t, o in ZASADY)

def typy():
    return "".join(
        f'<tr><td><b>{e(n)}</b></td><td>{e(o)}</td><td class="szara">{e(g)}</td></tr>'
        for n, o, g in TYPY)

def tabela_argumentow():
    return "".join(
        f'<tr><td>{e(a["teza"])}</td><td class="mono">{e(a["podstawa"])}</td>'
        f'<td class="mono">{e(a["waga"])}</td></tr>' for a in D["argumenty"])

def tabela_biegu():
    return "".join(
        f'<tr><td class="mono">{p["rok"]}</td><td>{e(p["etykieta"])}</td>'
        f'<td>{e(p.get("uwaga", "—"))}</td></tr>' for p in D["przedawnienie"]["punkty"])

T = D["termin"]

DOK = glowa("Grafika informacyjna") + """
.rys{width:100%;height:auto;display:block}
.plansza{background:var(--biel);border:1px solid var(--linia);border-radius:16px;
  padding:26px 24px;margin-top:22px}
.plansza--ciemna{background:var(--atrament)}
.plansza--ciemna .rys text{fill:#F3F1EB}
.plansza-e{font-family:var(--mono);font-size:9.5px;letter-spacing:.13em;text-transform:uppercase;
  color:var(--tekst3);margin-bottom:16px}
.plansza-p{font-size:12.5px;color:var(--tekst2);margin-top:14px;line-height:1.5;max-width:72ch}
.dwie{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));
  margin-top:22px}
.zasady-siatka{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));
  margin-top:22px}
.zas{background:var(--biel);border:1px solid var(--linia);border-radius:14px;padding:18px 20px;
  display:grid;gap:6px}
.zas b{font-size:14px}
.zas span{font-size:13px;color:var(--tekst2);line-height:1.5}
.szara{color:var(--tekst3);font-size:13px}
.szarosc{filter:grayscale(1)}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział V · 5.2 — szkic roboczy</div>
<h1>Grafika informacyjna</h1>
<p class="lead">Produkt sprzedaje jedną rzecz: zrozumienie własnej sytuacji prawnej. Termin,
podstawa, waga argumentu i koszt to cztery wielkości, które trzeba pokazać tak, żeby dało się
je pojąć w kilka sekund — i żeby dało się je wydrukować, przeczytać czytnikiem ekranu
i odczytać bez rozróżniania barw.</p>

<div class="uwaga">{e(D["zrodlo"])}</div>

<section>
<div class="nad">Oś terminu</div><h2>Licznik bez daty jest niekompletny</h2>
<div class="plansza">
  <div class="plansza-e">rysunek podstawowy · tło jasne</div>
  {wykresy.os_terminu(T)}
  <p class="plansza-p">Trzy punkty: doręczenie, dziś, upływ. Wypełniona część osi pokazuje,
  ile czasu minęło; barwa zmienia się na ostrzegawczą, gdy zostają trzy dni albo mniej —
  ale samo „pozostały {T["pozostalo"]} dni” stoi też słowami, a data upływu jest zawsze
  widoczna.</p>
</div>
<div class="plansza plansza--ciemna">
  <div class="plansza-e" style="color:rgba(243,241,235,.55)">ten sam rysunek · tło atramentowe</div>
  {wykresy.os_terminu(T)}
</div>
<div class="dwie">
  <div class="plansza"><div class="plansza-e">próba druku jednobarwnego</div>
    <div class="szarosc">{wykresy.os_terminu(T)}</div>
    <p class="plansza-p">Rysunek zachowuje sens po odjęciu barwy: pozostaje kształt osi,
    położenie znacznika i liczba wypisana słowami.</p></div>
  <div class="plansza"><div class="plansza-e">co czyta czytnik ekranu</div>
    <p style="font-size:14px;line-height:1.6;color:var(--tekst2);margin-top:8px">
    „Oś terminu: {T["dni"]} dni od doręczenia {T["doreczenie"]} do upływu {T["uplyw"]}.
    Dziś {T["dzis"]}, pozostały {T["pozostalo"]} dni.”</p>
    <p class="plansza-p">Tekst zastępczy nie mówi „wykres”. Mówi to samo, co widzi
    patrzący — z liczbami.</p></div>
</div>
</section>

<section>
<div class="nad">Oś biegu</div><h2>Siedem lat po upływie terminu</h2>
<div class="plansza">
  <div class="plansza-e">wiele zdarzeń, dwa okresy</div>
  {wykresy.bieg_przedawnienia(D["przedawnienie"])}
  <p class="plansza-p">{e(D["przedawnienie"]["uwaga_o_koncu_roku"])} Okres, w którym termin
  biegnie, i okres po upływie mają różne wypełnienie tła — a dodatkowo podpisy pod osią,
  bo różnica nasycenia znika w druku.</p>
</div>
<div class="przewin"><table>
<tr><th>Rok</th><th>Zdarzenie</th><th>Uwaga</th></tr>
{tabela_biegu()}
</table></div>
<p class="podpis" style="font-size:12.5px;color:var(--tekst3);margin-top:10px">
Każdy rysunek ma pod sobą tę samą treść w tabeli. Nie jest to powtórzenie — to jedyna postać,
z której da się skopiować liczbę.</p>
</section>

<section>
<div class="nad">Waga argumentów</div><h2>Trzy sposoby zapisania jednej wielkości</h2>
<div class="plansza">
  <div class="plansza-e">barwa, liczba pól i podpis — każde wystarczy osobno</div>
  {wykresy.waga_argumentow(D["argumenty"])}
  <p class="plansza-p">To jest wprost odpowiedź na wytyczną 1.4.1: barwa nie może być jedynym
  nośnikiem znaczenia. Trzy wypełnione pola to argument silny, jedno — formalny; obok stoi
  słowo. Osoba nierozróżniająca zieleni i złota czyta ten rysunek bez straty.</p>
</div>
<div class="dwie">
  <div class="plansza"><div class="plansza-e">próba druku jednobarwnego</div>
    <div class="szarosc">{wykresy.waga_argumentow(D["argumenty"][:2])}</div></div>
  <div class="plansza"><div class="plansza-e">te same dane w tabeli</div>
    <div class="przewin"><table style="margin-top:8px">
    <tr><th>Teza</th><th>Podstawa</th><th>Waga</th></tr>
    {tabela_argumentow()}
    </table></div></div>
</div>
</section>

<section>
<div class="nad">Porównanie</div><h2>Cztery wielkości, jedna jednostka</h2>
<div class="plansza">
  <div class="plansza-e">słupki poziome z odniesieniem</div>
  {wykresy.porownanie_kosztow(D["koszty"])}
  <p class="plansza-p">Wartość odniesienia — koszt kancelarii stacjonarnej — narysowana jest
  słabszym wypełnieniem, bo nie jest ofertą. Zero ma własny znak: krótka kreska, nie brak słupka,
  żeby nie dało się pomylić zera z brakiem danych (tablica IV · 4.11).</p>
</div>
</section>

<section>
<div class="nad">Repertuar</div><h2>Sześć typów rysunku i nic poza nimi</h2>
<p class="lead">Zamknięty zestaw jest wart więcej niż swoboda: rysunek spoza listy wymaga wpisu
do księgi, a to wymusza pytanie, czy naprawdę jest potrzebny.</p>
<div class="przewin"><table>
<tr><th>Typ</th><th>Kiedy</th><th>Przykłady w produkcie</th></tr>
{typy()}
</table></div>
</section>

<section>
<div class="nad">Zasady</div><h2>Osiem reguł</h2>
<div class="zasady-siatka">{zasady()}</div>
<div class="blok-css"><pre>python3 -c "import wykresy, json; \\
  d = json.load(open('dane.json')); print(wykresy.os_terminu(d['termin']))"

# rysunki są funkcjami przyjmującymi dane:
#   os_terminu(termin)            oś jednego terminu z datami
#   bieg_przedawnienia(bieg)      oś wielu zdarzeń z podziałem na okresy
#   waga_argumentow(lista)        lista z porządkiem ważności
#   porownanie_kosztow(lista)     słupki poziome z wartością odniesienia</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 5.2 — rysunki wchodzą do wyniku analizy (6.3),
do kreacji (7.1) i do stron lokalnych (7.2) z tego samego pliku.</span></div></div>
</section>

</div></body></html>"""

(K / "grafika-informacyjna.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano grafika-informacyjna.html", len(DOK), "znaków")
