# -*- coding: utf-8 -*-
"""Rozdział VIII · 8.2 — kontrole maszynowe jako warunek scalenia.
Wykaz kontroli liczony z dysku: rozdział nie może wymienić kontroli, której nie ma."""
import json, html, pathlib, sys, re

K = pathlib.Path(__file__).parent
ROB = K.parent
sys.path.insert(0, str(ROB))
from wspolne import glowa   # noqa: E402
from znak import sygnet     # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

D = json.loads((K / "dane.json").read_text(encoding="utf-8"))
STAN = json.loads((ROB / "ksiega" / "stan.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")

SLOWNIE = {8: "Osiem", 9: "Dziewięć", 10: "Dziesięć", 11: "Jedenaście", 12: "Dwanaście"}


def linii(sciezka):
    p = ROB / sciezka
    if not p.is_file():
        return None
    return p.read_text(encoding="utf-8", errors="ignore").count("\n") + 1

WYKAZ = [(k, linii(k["plik"])) for k in D["kontrole"]]
ISTNIEJA = sum(1 for _, n in WYKAZ if n)
LINII = sum(n for _, n in WYKAZ if n)
P = STAN["podsumowanie"]

def kontrole():
    out = ""
    for k, n in WYKAZ:
        out += f"""<div class="kt">
  <div class="kt-glowa">
    <code>{e(k["plik"])}</code>
    <span class="kt-linii">{n if n else "brak pliku"}{" linii" if n else ""}</span>
  </div>
  <b>{e(k["co"])}</b>
  <p class="kt-jak">{e(k["jak"])}</p>
  <p class="kt-wynik"><i>wynik</i>{e(k["wynik"])}</p>
  <p class="kt-znal"><i>co znalazła</i>{e(k["znalazlo"])}</p>
</div>"""
    return out

def wyjatki():
    return "".join(
        f'<tr><td class="mono">{e(w["atrybut"])}</td><td>{e(w["co"])}</td>'
        f'<td class="szara">{e(w["gdzie"])}</td></tr>' for w in D["wyjatki"])

def momenty():
    return "".join(
        f'<tr><td><b>{e(b["krok"])}</b></td><td>{e(b["kiedy"])}</td>'
        f'<td class="mono">{e(b["co"])}</td></tr>' for b in D["momenty"])

DOK = glowa("Kontrole maszynowe", wycofane=("4,19 mm", "4.19 mm")) + """
.kontrole{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));
  margin-top:24px}
.kt{background:var(--biel);border:1px solid var(--linia);border-radius:14px;padding:20px;
  display:grid;gap:8px;align-content:start}
.kt-glowa{display:flex;gap:10px;align-items:baseline;justify-content:space-between;flex-wrap:wrap}
.kt-glowa code{font-size:11.5px;color:var(--zlotoT);overflow-wrap:anywhere}
.kt-linii{font-family:var(--mono);font-size:10px;color:var(--tekst3);white-space:nowrap}
.kt b{font-size:14.5px}
.kt-jak{font-size:13px;color:var(--tekst2);line-height:1.5}
.kt-wynik,.kt-znal{font-size:12.5px;line-height:1.5;border-left:2px solid var(--linia2);
  padding-left:11px;color:var(--tekst2)}
.kt-znal{border-left-color:var(--zielen600)}
.kt-wynik i,.kt-znal i{display:block;font-style:normal;font-family:var(--mono);font-size:9px;
  letter-spacing:.13em;text-transform:uppercase;color:var(--tekst3);margin-bottom:3px}
td.szara{color:var(--tekst3);font-size:12.5px}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział VIII · 8.2 — szkic roboczy</div>
<h1>Kontrole maszynowe</h1>
<p class="lead">{e(D["zasada"])}</p>

<div class="karty">
  <div class="karta"><div class="glowa">Kontroli</div><div class="liczba">{ISTNIEJA}</div>
    <p>Wszystkie obecne na dysku — wykaz liczony z plików, nie z pamięci.</p></div>
  <div class="karta"><div class="glowa">Linii kodu</div><div class="liczba">{LINII}</div>
    <p>Cały aparat kontrolny. Mniej niż jeden rozdział księgi.</p></div>
  <div class="karta"><div class="glowa">Rozdziałów objętych</div>
    <div class="liczba">{P["z_kontrola"]}</div>
    <p>Z {P["rozdzialow"]}. Rozdział jest objęty, gdy ma dokument albo własny skrypt pomiarowy.</p></div>
  <div class="karta"><div class="glowa">Rodzajów wyjątku</div>
    <div class="liczba">{len(D["wyjatki"])}</div>
    <p>Każdy deklarowany w dokumencie, nigdy w kontroli.</p></div>
</div>

<section>
<div class="nad">Wykaz</div><h2>{SLOWNIE.get(ISTNIEJA, ISTNIEJA)} kontroli i co każda znalazła</h2>
<p class="lead">Przy każdej stoi nie tylko opis, ale i konkretna rzecz, którą wychwyciła w tym
pakiecie. Kontrola, która nigdy niczego nie znalazła, jest podejrzana — albo nie działa,
albo sprawdza coś, co i tak nigdy się nie psuje.</p>
<div class="kontrole">{kontrole()}</div>
</section>

<section>
<div class="nad">Kontrola scalenia</div><h2>Cztery momenty</h2>
<div class="przewin"><table>
<tr><th>Krok</th><th>Kiedy</th><th>Polecenie</th></tr>
{momenty()}
</table></div>
<div class="uwaga">Drugi wiersz jest tym, który zmienia charakter całej pracy. Kontrola
uruchamiana ręcznie działa dopóty, dopóki ktoś o niej pamięta. Kontrola wpięta w proces scalenia
działa wtedy, gdy nikt o niej nie pamięta — a to jest jedyny stan, który utrzymuje się
przez lata.</div>
</section>

<section>
<div class="nad">Wyjątki</div><h2>Deklarowane w dokumencie, nie w kontroli</h2>
<p class="lead">Wyciszenie fałszywego alarmu w skrypcie ukrywa też przypadki prawdziwe.
Dlatego wyjątek zapisuje się przy elemencie, którego dotyczy — i podlega przeglądowi
tak samo jak reszta kodu.</p>
<div class="przewin"><table>
<tr><th>Zapis</th><th>Co znaczy</th><th>Gdzie użyty</th></tr>
{wyjatki()}
</table></div>
</section>

<section>
<div class="nad">Granice</div><h2>Pięć rzeczy, których kontrola nie zobaczy</h2>
<ol class="zasady">{"".join(f"<li>{e(x)}</li>" for x in D["czego_nie_widzi"])}</ol>
<div class="uwaga uwaga--blad">Pierwsza z nich jest najgroźniejsza i mam na nią własny przykład.
Kontrola sprawdziła kontrast napisu z podstawą prawną i przepuściła go bez uwag — bo napis był
czytelny. To, że przepis był błędny, wyszło dopiero z porównania z treścią produktu.
<b>Kontrola pilnuje formy. Treści pilnuje człowiek.</b></div>
</section>

<section>
<div class="nad">Porządki</div><h2>Jedna kontrola zamiast jedenastu kopii</h2>
<p class="lead">Pakiet miał przez pewien czas kopię skryptu kontrolnego w każdym katalogu
rozdziału — jedenaście plików, które zaczęły się różnić, bo poprawki trafiały tylko do tego,
nad którym akurat pracowałem. Zastąpiła je jedna kontrola dla całego pakietu.</p>
<div class="blok-css"><pre>node kontrola-pakietu.cjs               # wszystkie dokumenty, cztery szerokości
node kontrola-pakietu.cjs <i>plik</i>          # jeden dokument
node sprawdz-render.cjs <i>plik</i>            # czy strona faktycznie coś rysuje
python3 tokeny/kontrola_tokenow.py      # rozwiązywanie odwołań w tokenach
python3 barwy/walidator_kontrastu.py    # pary barw ze skali
python3 spojnosc.py                     # te same liczby w różnych rozdziałach
python3 wydanie.py                      # składa pakiet, przerywa przy kolizji nazw

# podkatalog zrodla/ jest pomijany: zawiera pliki robocze generatorów,
# a kontrola sprawdza to, co trafia do czytelnika</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 8.2 — lista kontrolna w 8.3, plan migracji w 8.4,
rejestr w 8.5.</span></div></div>
</section>

</div></body></html>"""

(K / "kontrole.html").write_text(owin_tabele(DOK), encoding="utf-8")
print(f"zapisano kontrole.html {len(DOK)} znaków · kontroli obecnych {ISTNIEJA} · linii {LINII}")
