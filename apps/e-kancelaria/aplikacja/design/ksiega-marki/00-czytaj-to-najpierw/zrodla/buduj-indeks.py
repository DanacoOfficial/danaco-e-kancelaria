# -*- coding: utf-8 -*-
"""Tablica „Architektura marki” — architektura księgi marki.
Stan każdego rozdziału liczony z dysku przez inwentarz.py, nie deklarowany ręcznie."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa   # noqa: E402
from znak import sygnet     # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

S = json.loads((K / "stan.json").read_text(encoding="utf-8"))
e = html.escape
P = S["podsumowanie"]
ZNAK_C = sygnet(26, "ciemne", "flex:none")

KLASA = {"szkic": "st-szkic", "częściowo": "st-czesc",
         "do zrobienia": "st-brak", "decyzja właściciela": "st-decyzja"}

def znaczniki(d):
    """Trzy znaczniki dowodu: źródło danych, skrypt, kontrola."""
    if not d.get("istnieje"):
        return '<span class="zn-pusty">—</span>'
    poz = [("dane", d.get("ma_zrodlo_danych")), ("skrypt", d.get("ma_skrypt")),
           ("kontrola", d.get("ma_kontrole"))]
    return "".join(
        f'<span class="zn {"zn--tak" if ok else "zn--nie"}">'
        f'{"✓" if ok else "×"} {n}</span>'
        for n, ok in poz)

def tomy():
    out = ""
    for t in S["tomy"]:
        w = t["rozdzialy"]
        gotowe = sum(1 for r in w if r["dowod"].get("istnieje"))
        pasek = round(gotowe / len(w) * 100)
        wiersze = ""
        for r in w:
            d = r["dowod"]
            miara = (f'{d["plikow"]} plików · {d["kilobajtow"]} kB'
                     if d.get("istnieje") else "—")
            wiersze += f"""<tr>
  <td class="mono nrr">{e(r["nr"])}</td>
  <td>{e(r["tytul"])}</td>
  <td><span class="stan {KLASA[r["stan"]]}">{e(r["stan"])}</span></td>
  <td class="zn-kom">{znaczniki(d)}</td>
  <td class="mono miara">{e(miara)}</td>
</tr>"""
        out += f"""<section class="tom">
  <div class="tom-glowa">
    <div>
      <div class="nad">Tom {e(t["nr"])}</div>
      <h2>{e(t["tytul"])}</h2>
      <p class="lead">{e(t["opis"])}</p>
    </div>
    <div class="tom-licz">
      <div class="tom-ulamek"><b>{gotowe}</b><span>/ {len(w)}</span></div>
      <div class="tom-pasek"><span style="width:{pasek}%"></span></div>
      <div class="tom-podpis">rozdziałów ze szkicem</div>
    </div>
  </div>
  <div class="przewin"><table>
    <tr><th>Nr</th><th>Rozdział</th><th>Stan</th><th>Dowód</th><th>Objętość</th></tr>
    {wiersze}
  </table></div>
</section>"""
    return out

POWODY = {
 "2.4": ("Skala barw ma dziś jeden zestaw wartości ekranowych. Wersja drukowana wymaga osobnego "
         "przeliczenia i próbnika na papierze docelowym — to koszt i czas, nie oczywistość."),
 "2.5": ("Tryb ciemny podwaja liczbę par barw do sprawdzenia i wymaga drugiego kompletu materiałów. "
         "Decyzja zapada przed pisaniem rozdziału, nie po."),
}

def decyzje():
    d = [r for t in S["tomy"] for r in t["rozdzialy"] if r["stan"] == "decyzja właściciela"]
    return "".join(
        f'<tr><td class="mono">{e(r["nr"])}</td><td>{e(r["tytul"])}</td>'
        f'<td>{e(POWODY.get(r["nr"], "—"))}</td></tr>' for r in d)

DO_ZROBIENIA = [r for t in S["tomy"] for r in t["rozdzialy"] if r["stan"] == "do zrobienia"]

DOK = glowa("Architektura księgi marki") + """
.tom{border-top:1px solid var(--linia);padding-block-start:26px;margin-block-start:46px}
.tom-glowa{display:grid;gap:20px;grid-template-columns:minmax(0,1fr);align-items:start}
@media (min-width:760px){.tom-glowa{grid-template-columns:minmax(0,1fr) 190px}}
.tom-licz{display:grid;gap:6px}
.tom-ulamek{font-family:var(--display);font-weight:600;line-height:1;
  font-variant-numeric:tabular-nums;display:flex;align-items:baseline;gap:4px}
.tom-ulamek b{font-size:34px}
.tom-ulamek span{font-size:17px;color:var(--tekst3)}
.tom-pasek{height:6px;background:var(--linia);border-radius:3px;overflow:hidden}
.tom-pasek span{display:block;height:100%;background:var(--zielen600);border-radius:3px}
.tom-podpis{font-family:var(--mono);font-size:9.5px;letter-spacing:.11em;text-transform:uppercase;
  color:var(--tekst3)}
td.nrr{width:52px;color:var(--zlotoT)}
td.miara{color:var(--tekst3);font-size:11.5px;white-space:nowrap}
.stan{display:inline-block;font-family:var(--mono);font-size:10px;letter-spacing:.06em;
  padding:3px 8px;border-radius:999px;white-space:nowrap}
.st-szkic{background:rgba(45,107,72,.12);color:var(--zielen700)}
.st-czesc{background:rgba(174,138,56,.16);color:var(--zlotoT)}
.st-brak{background:var(--pow2);color:var(--tekst3);border:1px solid var(--linia2)}
.st-decyzja{background:rgba(196,57,42,.10);color:var(--blad)}
.zn-kom{white-space:nowrap}
.zn{display:inline-block;font-family:var(--mono);font-size:9px;letter-spacing:.05em;
  padding:2px 6px;border-radius:4px;margin-right:4px}
.zn--tak{background:rgba(45,107,72,.14);color:var(--zielen700)}
.zn--nie{background:var(--pow2);color:var(--tekst3);border:1px solid var(--linia2);
  text-decoration:line-through;text-decoration-thickness:1px}
.zn-pusty{color:var(--linia2)}
.legenda2{display:flex;flex-wrap:wrap;gap:14px;margin-top:16px;font-size:12.5px;color:var(--tekst2)}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Tablica „Architektura marki” — szkic roboczy</div>
<h1>Architektura księgi marki</h1>
<p class="lead">{e(S["zasada"])} Stan każdego rozdziału w tej tabeli nie jest deklaracją —
liczy go skrypt, przeglądając katalog roboczy i sprawdzając, czy rozdział ma źródło danych,
skrypt wytwarzający i kontrolę.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Rozdziałów</div><div class="liczba">{P["rozdzialow"]}</div>
    <p>W ośmiu tomach. Tyle liczy pełne opracowanie z etapu drugiego.</p></div>
  <div class="karta"><div class="glowa">Ze szkicem roboczym</div>
    <div class="liczba">{P["ze_szkicem"]}</div>
    <p>Rozdziałów, pod którymi leży już materiał na dysku — {P["plikow_lacznie"]} plików,
    {P["megabajtow"]} MB w {P["katalogow"]} katalogach.</p></div>
  <div class="karta"><div class="glowa">Z kontrolą maszynową</div>
    <div class="liczba">{P["z_kontrola"]}</div>
    <p>Rozdziałów, które mają skrypt sprawdzający, czy produkt się od nich nie oddalił.</p></div>
  <div class="karta"><div class="glowa">Decyzji właściciela</div>
    <div class="liczba zla">{P["decyzji_wlasciciela"]}</div>
    <p>Rozdziały, których nie da się napisać bez rozstrzygnięcia — bo zmieniają zakres, a nie treść.</p></div>
</div>

<div class="legenda2">
  <span><span class="zn zn--tak">✓ dane</span> rozdział ma plik danych, z którego się renderuje</span>
  <span><span class="zn zn--tak">✓ skrypt</span> rozdział powstaje ze skryptu, nie z ręki</span>
  <span><span class="zn zn--tak">✓ kontrola</span> rozdział ma sprawdzenie maszynowe</span>
</div>
<p class="lead" style="font-size:12.5px;margin-top:10px">Objętość opisuje katalog źródłowy
rozdziału. Kilka rozdziałów jednego tomu może dzielić katalog — wtedy powtarza się ta sama
liczba, bo materiał jest wspólny.</p>

{tomy()}

<section>
<div class="nad">Do rozstrzygnięcia</div><h2>Dwa rozdziały czekają na decyzję</h2>
<div class="przewin"><table>
<tr><th>Nr</th><th>Rozdział</th><th>Dlaczego to decyzja, nie robota</th></tr>
{decyzje()}
</table></div>
<div class="uwaga">Pozostałe {len(DO_ZROBIENIA)} rozdziałów oznaczonych jako „do zrobienia”
nie czekają na nic poza pracą — mają ustalony zakres i miejsce w strukturze.
Są to między innymi: {", ".join(e(r["tytul"].lower()) for r in DO_ZROBIENIA[:5])}.</div>
</section>

<section>
<div class="nad">Metoda</div><h2>Dlaczego stan liczy skrypt</h2>
<p class="lead">Spis treści, w którym ktoś sam wpisuje „gotowe”, mówi o intencjach.
Ten spis czyta katalog roboczy i podaje liczbę plików oraz objętość każdego rozdziału.
Kiedy rozdział zniknie albo przestanie mieć kontrolę, tabela to pokaże przy najbliższym
przebudowaniu — bez niczyjej pamięci.</p>
<div class="blok-css"><pre>python3 inwentarz.py     # przegląda katalog roboczy, zapisuje stan.json
python3 buduj.py         # renderuje tę tablicę ze stan.json
node sprawdz.cjs         # kontrola układu i kontrastu na czterech szerokościach

# stan policzony {P["ze_szkicem"]}/{P["rozdzialow"]} rozdziałów ze szkicem
#               {P["z_kontrola"]}/{P["rozdzialow"]} z kontrolą maszynową
#               {P["ze_zrodlem_danych"]}/{P["rozdzialow"]} ze źródłem danych</pre>
<div class="stopka">{ZNAK_C}<span>Tablica przebudowuje się razem z pakietem — nie trzeba jej
aktualizować ręcznie.</span></div></div>
</section>

</div></body></html>"""

(K / "architektura-ksiegi.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano architektura-ksiegi.html", len(DOK), "znaków")
