# -*- coding: utf-8 -*-
"""Rozdział II · 2.5 — tryb ciemny. Tablica składana z ciemny.json."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
ROB = K.parent
sys.path.insert(0, str(ROB))
from wspolne import glowa, owin_tabele   # noqa: E402
from znak import sygnet                  # noqa: E402

D = json.loads((K / "ciemny.json").read_text(encoding="utf-8"))
CSS_CIEMNY = (K / "ciemny.css").read_text(encoding="utf-8")
e = html.escape
POW, SEM, OBR, W = D["powierzchnie"], D["semantyka"], D["obramowania"], D["wnioski"]
TLO = POW["tlo-powierzchni"]["hex"]
STR = POW["tlo-strony"]["hex"]
WYN = POW["tlo-wyniesione"]["hex"]
TEKST = SEM["tekst-podstawowy"]["hex"]
UZUP = SEM["tekst-uzupelniajacy"]["hex"]


def wiersze_odwrocenia():
    out = ""
    for x in D["odwrocenie"]["szczegoly"]:
        o = x["odwrocony"]
        if o is None:
            wynik, klasa, opis = "brak odpowiednika", "zle", "barwa marki nie ma pary w odwróceniu skali"
        else:
            zdal = o["kontrast"] >= x["prog"]
            klasa = "dobra-t" if zdal else "zle"
            wynik = f'{o["kontrast"]:.2f} : 1'.replace(".", ",")
            opis = "przechodzi" if zdal else f'poniżej progu {x["prog"]:g}'.replace(".", ",")
        jasny = f'{x["jasny"]["kontrast"]:.2f} : 1'.replace(".", ",")
        out += (f'<tr><td>{e(x["para"])}</td>'
                f'<td class="mono">{jasny}</td>'
                f'<td class="mono {klasa}">{e(wynik)}</td>'
                f'<td class="szara">{e(opis)}</td></tr>')
    return out


def probki_powierzchni():
    out = ""
    for nazwa, d in POW.items():
        out += (f'<div class="prob" style="background:{d["hex"]};color:{TEKST}">'
                f'<b>{e(nazwa)}</b>'
                f'<span class="mono" style="color:{UZUP}">{d["hex"]}</span>'
                f'<span class="mono" style="color:{UZUP}">L = {d["L"]:.3f}'.replace(".", ",")
                + f' · krok {d["krok"]}</span></div>')
    return out


def wiersze_semantyki():
    out = ""
    for nazwa, d in list(SEM.items()) + list(OBR.items()):
        if not d:
            continue
        podn = d.get("podniesienie_L", 0)
        skad = e(d["token"]) + (" — podniesiona jasność" if podn else "")
        out += (f'<tr><td class="mono">--{e(nazwa)}</td>'
                f'<td><span class="plamka" style="background:{d["hex"]};'
                f'outline:1px solid {OBR["obramowanie-pola"]["hex"]}"></span>'
                f'<span class="mono">{d["hex"]}</span></td>'
                f'<td class="mono">{d["kontrast"]:.2f} : 1'.replace(".", ",") + '</td>'
                f'<td class="szara">{skad}</td></tr>')
    return out


def karta_okazu():
    """Kawałek interfejsu w barwach wyliczonych — nie opis, tylko okaz."""
    marka = SEM["marka"]["hex"]
    akcent = SEM["akcent-tekst"]["hex"]
    blad = SEM["stan-blad"]["hex"]
    linia = OBR["obramowanie-pola"]["hex"]
    return f'''<div class="okaz" style="background:{STR}">
  <div class="okaz-karta" style="background:{TLO};border-color:{linia}">
    <div class="okaz-nad mono" style="color:{akcent}">Sprawa EK-2026/04/0847</div>
    <div class="okaz-tyt" style="color:{TEKST}">Sprzeciw od nakazu zapłaty</div>
    <p style="color:{UZUP}">Sąd Rejonowy dla Krakowa-Śródmieścia. Pismo gotowe do podpisu.</p>
    <div class="okaz-pas">
      <span class="okaz-plak" style="background:{WYN};color:{blad};border:1px solid {blad}">
        Termin mija za 2 dni</span>
      <span class="okaz-plak" style="background:{WYN};color:{marka};border:1px solid {linia}">
        Gotowa</span>
    </div>
  </div>
  <div class="okaz-podpis mono" style="color:{UZUP}">
    Wszystkie pary w tym okazie zmierzone — najniższa {min(
        SEM["marka"]["kontrast"], SEM["stan-blad"]["kontrast"],
        SEM["akcent-tekst"]["kontrast"]):.2f} : 1</div>
</div>'''.replace("1</div>\n</div>", "1</div>\n</div>")


DOK = glowa("Tryb ciemny") + """
.prob-siatka{display:grid;gap:2px;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));
  margin-top:24px;border-radius:14px;overflow:hidden}
.prob{padding:22px 20px;display:grid;gap:5px;align-content:start;min-height:112px}
.prob b{font-size:13.5px}
.prob .mono{font-size:11px;opacity:.85}
.plamka{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:8px;
  vertical-align:-1px}
.okaz{padding:30px;border-radius:16px;margin-top:24px;display:grid;gap:16px;justify-items:center}
.okaz-karta{border:1px solid;border-radius:14px;padding:24px;max-width:420px;width:100%;
  display:grid;gap:9px}
.okaz-nad{font-size:10px;letter-spacing:.13em;text-transform:uppercase}
.okaz-tyt{font-family:var(--display);font-size:22px;font-weight:600;line-height:1.15}
.okaz-karta p{font-size:13.5px;line-height:1.5}
.okaz-pas{display:flex;gap:8px;flex-wrap:wrap;margin-top:5px}
.okaz-plak{font-size:11.5px;padding:6px 11px;border-radius:999px;line-height:1}
.okaz-podpis{font-size:11px}
.dwie{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));
  margin-top:22px}
.dwie>div{background:var(--biel);border:1px solid var(--linia);border-radius:14px;padding:20px}
.dwie h3{margin-bottom:8px}
.dwie p{font-size:13.5px;color:var(--tekst2);line-height:1.55}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Rozdział II · 2.5 — szkic roboczy</div>
<h1>Tryb ciemny</h1>
<p class="lead">Rozdział powstał bez decyzji właściciela marki, więc przyjmuję założenie
i zapisuję je wprost: tryb ciemny ma być <b>wariantem tej samej marki</b>, a nie drugą
marką. Znak, krój i proporcje zostają; zmienia się wyłącznie warstwa semantyczna barw.
Gdyby założenie okazało się złe, do wymiany jest jeden plik — <span class="mono">ciemny.css</span> —
a nie żaden komponent.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Odwrócenie skali</div>
    <div class="liczba zla">{D["odwrocenie"]["przechodzi"]} z {D["odwrocenie"]["par"]}</div>
    <p>Par przechodzi próg, gdy tryb ciemny robi się przez zamianę stopni miejscami.</p></div>
  <div class="karta"><div class="glowa">Stopni tekstu</div>
    <div class="liczba">{W["stopni_tekstu_na_jasnym"]["ile"]} → {W["stopni_tekstu_na_ciemnym"]["ile"]}</div>
    <p>Na jasnym tle mieszczą się trzy stopnie szarości pisma. Na ciemnym — dwa.</p></div>
  <div class="karta"><div class="glowa">Cień czarny</div>
    <div class="liczba zla">{W["cien_na_ciemnym"]:.2f} : 1</div>
    <p>Na bieli ten sam cień daje {W["cien_na_jasnym"]:.0f} : 1. Na ciemnym tle cień nie niesie nic.</p></div>
  <div class="karta"><div class="glowa">Sygnałów do poprawki</div>
    <div class="liczba">{W["sygnalow_wymagajacych_podniesienia"]}</div>
    <p>Barw stanu, które w postaci z palety jasnej nie przechodzą progu na ciemnym tle.</p></div>
</div>

<section>
<div class="nad">Próba</div><h2>Dlaczego odwrócenie skali nie wystarcza</h2>
<p class="lead">Najczęstszy sposób robienia trybu ciemnego to zamiana stopni miejscami:
900 idzie na 0, 800 na 50 i tak dalej. Poniżej ta zamiana zmierzona parami, których
naprawdę używa interfejs.</p>
<table>
<tr><th>Para</th><th>Tryb jasny</th><th>Po odwróceniu</th><th>Wynik</th></tr>
{wiersze_odwrocenia()}
</table>
<div class="uwaga uwaga--blad">Trzy pary wypadają, ale ważniejsze jest to, czego tabela nie
pokazuje: odwrócenie nie ma co zrobić z barwami marki. Zieleń i złoto nie mają
„odpowiednika po drugiej stronie skali” — mają własną jasność, dobraną pod jedno podłoże.
Tryb ciemny to nie jest ta sama paleta widziana z drugiej strony. To druga paleta.</div>
</section>

<section>
<div class="nad">Powierzchnie</div><h2>Cztery poziomy, jeden skok jasności</h2>
<p class="lead">Podstawą jest atrament marki <span class="mono">{D["podstawa"]}</span>.
Kolejne powierzchnie powstają przez podniesienie jasności w OKLab o stały skok
{str(D["skok_jasnosci"]).replace(".", ",")} — odcień i chroma bez zmian, więc każda warstwa
jest tym samym atramentem, tylko bliżej patrzącego. W HSL równy skok zapisu daje
nierówny skok postrzegany i warstwy przestają być równo oddalone.</p>
<div class="prob-siatka">{probki_powierzchni()}</div>
<div class="uwaga">Na jasnym tle wyniesienie niesie cień. Na ciemnym nie ma czego cieniować —
czarny cień na powierzchni {TLO} daje {W["cien_na_ciemnym"]:.2f} : 1, czyli nic.
Dlatego w trybie ciemnym wyniesienie niesie <b>jasność</b>: karta stojąca wyżej ma jaśniejsze tło,
a różnica {W["wyniesienie_jasnoscia"]:.2f} : 1 między stroną a warstwą najwyższą jest mierzalna.</div>
</section>

<section>
<div class="nad">Okaz</div><h2>Karta sprawy w barwach wyliczonych</h2>
<p class="lead">Nie rysunek poglądowy — ten sam układ, który stoi w rozdziale 4.1,
przemalowany wartościami z tabeli poniżej.</p>
{karta_okazu()}
</section>

<section>
<div class="nad">Warstwa semantyczna</div><h2>Co dostaje którą wartość i dlaczego właśnie tę</h2>
<p class="lead">Reguła doboru jest jedna: bierzemy <b>najciemniejszy</b> stopień, który przechodzi próg,
nie najjaśniejszy. Biały tekst na ciemnym tle rozlewa się optycznie (halo) i męczy przy dłuższym
czytaniu — im bliżej progu, tym spokojniej się czyta.</p>
<div class="przewin"><table>
<tr><th>Token</th><th>Wartość</th><th>Kontrast na powierzchni</th><th>Skąd</th></tr>
{wiersze_semantyki()}
</table></div>
<div class="dwie">
  <div><h3>Dwa stopnie pisma, nie trzy</h3>
  <p>Na bieli próg 4,5 : 1 przechodzą {W["stopni_tekstu_na_jasnym"]["ile"]} stopnie szarości,
  więc tekst ma trzy głosy: podstawowy, uzupełniający i etykietę. Na powierzchni ciemnej
  przechodzą {W["stopni_tekstu_na_ciemnym"]["ile"]}. Trzeci głos trzeba oddać czemu innemu niż barwa —
  wielkości albo krojowi — bo szarość go już nie udźwignie.</p></div>
  <div><h3>Sygnał zostaje sobą</h3>
  <p>Czerwień błędu z palety jasnej nie przechodzi progu na ciemnym tle. Zamiast podmieniać ją
  na inną barwę z palety podnosimy jej jasność w OKLab dokładnie tyle, ile trzeba — odcień
  i chroma bez zmian. Czerwień zostaje czerwienią, tylko jaśniejszą; użytkownik nie uczy się
  drugiego kodu barw dla drugiego trybu.</p></div>
</div>
</section>

<section>
<div class="nad">Wdrożenie</div><h2>Jeden plik, żadnej zmiany w komponentach</h2>
<p class="lead">Warstwa ciemna nadpisuje wyłącznie tokeny semantyczne. Prymitywy zostają
nietknięte, tokeny komponentów też — komponent nie wie, w jakim trybie stoi, i nie powinien
wiedzieć. Wybór ręczny wygrywa z ustawieniem systemu w obie strony, dlatego bloków są dwa.</p>
<div class="blok-css"><pre>{e(CSS_CIEMNY)}</pre>
<div class="stopka">{sygnet(26, "ciemne", "flex:none")}<span>Wartości wyliczone przez
<span class="mono">wylicz.py</span> z tokeny.json — plik CSS nie jest pisany ręcznie.</span></div></div>
<ol class="zasady">
<li>Tryb ciemny nie jest odwróceniem — jest drugą paletą, wyprowadzoną z tej samej podstawy.</li>
<li>Wyniesienie na ciemnym tle niesie jasność powierzchni, nie cień.</li>
<li>Dobieramy najciemniejszy stopień, który przechodzi próg, nie najjaśniejszy dostępny.</li>
<li>Sygnał podnosi jasność, nie zmienia odcienia — kod barw zostaje jeden dla obu trybów.</li>
<li>Nadpisujemy tylko warstwę semantyczną; komponent nie zna trybu.</li>
</ol>
</section>

<section>
<div class="nad">Do decyzji</div><h2>Czego ten rozdział nie rozstrzyga</h2>
<div class="uwaga">Trzy rzeczy wymagają decyzji właściciela marki i celowo zostawiam je otwarte,
zamiast rozstrzygać po cichu: (1) czy tryb ciemny ma być domyślny przy ustawieniu systemowym,
czy wyłącznie do wyboru; (2) czy dokumenty do druku i podgląd pisma mają iść w tryb ciemny —
moje założenie brzmi „nie”, bo dokument ma wyglądać jak wydruk; (3) czy znak w pasku ma używać
wariantu ciemnego automatycznie — wariant istnieje i jest zmierzony ({e("złoto 500 na atramencie daje 5,31 : 1")}),
ale przełączanie znaku razem z motywem to decyzja o marce, nie o dostępności.</div>
</section>

</div></body></html>"""

DOK = owin_tabele(DOK)
(K / "tryb-ciemny.html").write_text(DOK, encoding="utf-8")
print(f"zapisano tryb-ciemny.html {len(DOK)} znaków")
