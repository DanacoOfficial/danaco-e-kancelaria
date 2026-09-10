# -*- coding: utf-8 -*-
"""Tablica IV · 4.10 — formularze, walidacja i brzmienie komunikatów.
Okazy pól renderują się z tych samych wartości, które opisuje anatomia."""
import json, html, pathlib, sys

K = pathlib.Path(__file__).parent
sys.path.insert(0, str(K.parent))
from wspolne import glowa, metryczka  # noqa: E402
from znak import sygnet     # noqa: E402
import sys as _sys, pathlib as _pathlib
_sys.path.insert(0, str(_pathlib.Path(__file__).resolve().parent.parent))
from wspolne import owin_tabele   # tabela szersza niż kolumna przewija się sama

W = json.loads((K / "wzorce.json").read_text(encoding="utf-8"))
U = json.loads((K / "ustalenia.json").read_text(encoding="utf-8"))
e = html.escape
ZNAK_C = sygnet(26, "ciemne", "flex:none")
WAGA = {"krytyczna": "w-kryt", "poważna": "w-pow", "średnia": "w-sr"}

def zdrowe():
    return "".join(
        f'<tr><td>{e(z["co"])}</td><td class="dobra-t mono">{e(z["wynik"])}</td>'
        f'<td>{e(z["dlaczego"])}</td></tr>' for z in U["zdrowe"])

def usterki():
    out = ""
    for u in U["usterki"]:
        out += f"""<div class="ust">
  <div class="ust-glowa">
    <span class="waga {WAGA[u["waga"]]}">{e(u["waga"])}</span>
    <b>{e(u["co"])}</b>
  </div>
  <code class="ust-pomiar">{e(u["pomiar"])}</code>
  <p class="ust-opis">{e(u["opis"])}</p>
  <p class="ust-nap"><span>naprawa</span>{e(u["naprawa"])}</p>
</div>"""
    return out

def anatomia():
    return "".join(
        f'<tr><td><b>{e(a["czesc"])}</b></td>'
        f'<td class="mono">{"obowiązkowa" if a["obowiazkowa"] else "zależnie od pola"}</td>'
        f'<td>{e(a["zasada"])}</td></tr>' for a in W["anatomia"])

def walidacja():
    return "".join(
        f'<li><span class="knr">{i + 1}</span><b>{e(w["kiedy"])}</b>'
        f'<span>{e(w["co"])}</span><span class="wyj">{e(w["wyjatek"])}</span></li>'
        for i, w in enumerate(W["walidacja"]))

def brzmienie():
    return "".join(
        f'<tr><td class="zle">{e(b["zle"])}</td><td class="dobra-t">{e(b["dobrze"])}</td>'
        f'<td>{e(b["reguła"])}</td></tr>' for b in W["brzmienie"])

def obszary():
    return "".join(
        f'<tr><td><b>{e(o["rodzaj"])}</b></td><td class="mono">{e(o["atrybut"])}</td>'
        f'<td>{e(o["do_czego"])}</td><td>{e(o["uwaga"])}</td></tr>' for o in W["obszary_zywe"])

G = U["grupa"]
POST = U["postep"]
KRYT = sum(1 for u in U["usterki"] if u["waga"] == "krytyczna")

DOK = glowa("Formularze i walidacja") + """
/* ── okazy pól ────────────────────────────────────────────────── */
.okazy{display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));
  margin-top:22px}
.pole-o{background:var(--biel);border:1px solid var(--linia);border-radius:16px;padding:24px}
.pole-e{display:block;font-size:14px;font-weight:600;margin-bottom:4px}
.pole-e i{font-style:normal;font-weight:400;color:var(--tekst3);font-size:12.5px}
.pole-h{font-size:12.5px;color:var(--tekst2);margin-bottom:10px;line-height:1.45}
.pole-w{width:100%;min-height:44px;font-family:var(--ui);font-size:16px;padding:10px 14px;
  border:1px solid var(--linia2);border-radius:8px;background:var(--biel);color:var(--atrament)}
.pole-w::placeholder{color:var(--tekst3)}
.pole-w--blad{border-color:var(--blad);border-width:2px}
.pole-b{display:flex;gap:7px;align-items:flex-start;margin-top:8px;font-size:12.5px;
  color:var(--blad);line-height:1.45}
.pole-b svg{width:15px;height:15px;flex:none;margin-top:1px}
.pole-l{font-family:var(--mono);font-size:11px;color:var(--tekst3);text-align:right;margin-top:6px}
.pole-stan{font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--tekst3);margin-bottom:12px}

/* ── usterki ──────────────────────────────────────────────────── */
.usterki{display:grid;gap:14px;margin-top:22px}
.ust{background:var(--biel);border:1px solid var(--linia);border-radius:14px;padding:18px 20px;
  display:grid;gap:8px}
.ust-glowa{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
.ust-glowa b{font-size:14.5px}
.waga{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;padding:3px 8px;border-radius:999px;
  white-space:nowrap}
.w-kryt{background:rgba(196,57,42,.12);color:#B33324}   /* 5,14 : 1 na tej apli */
.w-pow{background:rgba(174,138,56,.18);color:var(--zlotoT)}
.w-sr{background:var(--pow2);color:var(--tekst2);border:1px solid var(--linia2)}
.ust-pomiar{font-size:11px;color:var(--zlotoT);background:var(--pow2);padding:5px 9px;
  border-radius:6px;justify-self:start;max-width:100%;overflow-wrap:anywhere}
.ust-opis{font-size:13.5px;color:var(--tekst2);line-height:1.55;max-width:74ch}
.ust-nap{font-size:13px;color:var(--zielen700);line-height:1.55;max-width:74ch;
  border-top:1px dashed var(--linia);padding-top:8px}
.ust-nap span{font-family:var(--mono);font-size:9px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--zielen600);margin-right:8px}

/* ── kolejność walidacji ──────────────────────────────────────── */
ol.kolej{list-style:none;padding:0;margin:22px 0 0;display:flex;flex-direction:column;gap:0}
ol.kolej li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:3px 14px;
  padding:15px 0;border-top:1px solid var(--linia)}
ol.kolej li:first-child{border-top:0}
.knr{grid-row:1/4;font-family:var(--mono);font-size:12px;color:var(--zlotoT);padding-top:2px}
ol.kolej b{font-size:14.5px}
ol.kolej span{font-size:13.5px;color:var(--tekst2)}
ol.kolej .wyj{font-size:12.5px;color:var(--tekst3);font-style:italic}

/* ── grupa radiowa ────────────────────────────────────────────── */
.grupa{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));
  margin-top:22px}
.gr{background:var(--biel);border:1px solid var(--linia);border-radius:16px;padding:20px}
.gr-t{font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;
  margin-bottom:12px}
.gr-t.zla{color:var(--blad)} .gr-t.dobra{color:var(--zielen700)}
.gr-lista{display:grid;gap:8px}
.gr-p{border:1px solid var(--linia2);border-radius:10px;padding:10px 12px;font-size:13px;
  display:flex;gap:9px;align-items:center;min-height:44px}
.gr-p.zazn{border-color:var(--zielen600);border-width:2px;background:rgba(45,107,72,.06)}
.gr-k{font-family:var(--mono);font-size:9.5px;color:var(--tekst3);margin-left:auto;white-space:nowrap}
.gr-podpis{font-size:12.5px;color:var(--tekst2);margin-top:12px;line-height:1.5}
""" + f"""</style></head><body><div class="owij">

<div class="nad">Tablica IV · 4.10 — szkic roboczy</div>
<h1>Formularze i walidacja</h1>
<p class="lead">Ścieżka zgłoszenia jest tym miejscem, w którym produkt zarabia — i jednym
z lepiej zrobionych w serwisie. Grupa wyboru ma poprawną rolę, wskaźnik postępu jest prawdziwym
wskaźnikiem, a dwanaście kategorii opisano ludzkim językiem. Ale wszystkie dwanaście opcji jest
osiągalnych tabulatorem, a na całej stronie nie ma <b>ani jednego</b> obszaru żywego — więc
komunikat walidacji nie dotrze do nikogo, kto nie patrzy na ekran.</p>

<div class="karty">
  <div class="karta"><div class="glowa">Opcji w grupie</div><div class="liczba">{G["radiow"]}</div>
    <p>Wszystkie z <code>tabIndex = {G["tabindexy"][0]}</code>. Wzorzec grupy radiowej wymaga
    jednego przystanku, nie dwunastu.</p></div>
  <div class="karta"><div class="glowa">Obszarów żywych</div><div class="liczba zla">0</div>
    <p>Ani <code>aria-live</code>, ani <code>role="alert"</code>, ani <code>role="status"</code>
    na całej stronie zgłoszenia.</p></div>
  <div class="karta"><div class="glowa">Usterek krytycznych</div>
    <div class="liczba zla">{KRYT}</div>
    <p>Z {len(U["usterki"])} znalezionych. Obie dotyczą obsługi bez wzroku i bez myszy.</p></div>
  <div class="karta"><div class="glowa">Wskaźnik postępu</div>
    <div class="liczba">{POST["teraz"]}/{POST["max"]}</div>
    <p>Prawdziwy <code>role="progressbar"</code> z nazwą „{e(POST["nazwa"])}”. Zrobione dobrze.</p></div>
</div>

<section>
<div class="nad">Co już działa</div><h2>Cztery rzeczy zrobione dobrze</h2>
<div class="przewin"><table>
<tr><th>Co sprawdzono</th><th>Wynik</th><th>Dlaczego to ważne</th></tr>
{zdrowe()}
</table></div>
</section>

<section>
<div class="nad">Grupa wyboru</div><h2>Jeden przystanek tabulatora, nie dwanaście</h2>
<div class="grupa">
  <div class="gr"><div class="gr-t zla">Dziś — {G["radiow"]} przystanków</div>
    <div class="gr-lista">
      <div class="gr-p">Dostałem pismo z sądu<span class="gr-k">tab · 0</span></div>
      <div class="gr-p">Podpisuję ważną umowę<span class="gr-k">tab · 0</span></div>
      <div class="gr-p">Sprawa z umową<span class="gr-k">tab · 0</span></div>
      <div class="gr-p">Rozwód lub alimenty<span class="gr-k">tab · 0</span></div>
    </div>
    <p class="gr-podpis">Tabulator przechodzi przez każdą kategorię osobno. Strzałki nie mają
    czego przenosić, bo zaznaczenie nie wędruje razem z ogniskiem.</p></div>
  <div class="gr"><div class="gr-t dobra">Wzorzec — jeden przystanek</div>
    <div class="gr-lista">
      <div class="gr-p zazn">Dostałem pismo z sądu<span class="gr-k">tab · 0</span></div>
      <div class="gr-p">Podpisuję ważną umowę<span class="gr-k">tab · −1</span></div>
      <div class="gr-p">Sprawa z umową<span class="gr-k">tab · −1</span></div>
      <div class="gr-p">Rozwód lub alimenty<span class="gr-k">tab · −1</span></div>
    </div>
    <p class="gr-podpis">Tabulator wchodzi do grupy raz, na element zaznaczony. Strzałki przenoszą
    zaznaczenie i ognisko razem — to samo zachowanie, co w zwykłych przyciskach radiowych.</p></div>
</div>
</section>

<section>
<div class="nad">Anatomia</div><h2>Sześć części pola</h2>
<p class="lead">Okazy poniżej narysowane są z wartości opisanych w tabeli — wysokość 44 px,
pismo w stopniu „tekst” 16 px, komunikat wiązany z polem.</p>
<div class="okazy">
  <div class="pole-o">
    <div class="pole-stan">stan spoczynku</div>
    <label class="pole-e" for="ok1">Sygnatura sprawy</label>
    <div class="pole-h" id="ok1-h">Znajdziesz ją w prawym górnym rogu pierwszej strony pisma,
    w postaci <span style="font-family:var(--mono)">I C 1234/25</span>.</div>
    <input class="pole-w" id="ok1" type="text" aria-describedby="ok1-h" placeholder="I C 1234/25"
      inputmode="text" autocomplete="off" readonly>
  </div>
  <div class="pole-o">
    <div class="pole-stan">stan błędu</div>
    <label class="pole-e" for="ok2">Adres e-mail</label>
    <div class="pole-h" id="ok2-h">Na ten adres wyślemy gotową analizę.</div>
    <input class="pole-w pole-w--blad" id="ok2" type="email" value="jan.kowalski@"
      aria-invalid="true" aria-describedby="ok2-h ok2-b" autocomplete="email" inputmode="email" readonly>
    <div class="pole-b" id="ok2-b">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></svg>
      <span>Wpisz adres w postaci jan.kowalski@poczta.pl</span>
    </div>
  </div>
  <div class="pole-o">
    <div class="pole-stan">pole nieobowiązkowe z licznikiem</div>
    <label class="pole-e" for="ok3">Opis sytuacji <i>— opcjonalne</i></label>
    <div class="pole-h" id="ok3-h">Cokolwiek, co Twoim zdaniem ma znaczenie. Możesz zostawić puste.</div>
    <textarea class="pole-w" id="ok3" rows="3" aria-describedby="ok3-h ok3-l"
      style="min-height:88px;resize:vertical" readonly>Nakaz przyszedł 14 kwietnia, dług jest z 2016 roku</textarea>
    <div class="pole-l" id="ok3-l">1 850 z 2 000 znaków</div>
  </div>
</div>
<div class="przewin"><table>
<tr><th>Część</th><th>Kiedy</th><th>Zasada</th></tr>
{anatomia()}
</table></div>
</section>

<section>
<div class="nad">Walidacja</div><h2>Kiedy formularz się odzywa</h2>
<ol class="kolej">{walidacja()}</ol>
<div class="uwaga">Najważniejsza z tych pięciu reguł to czwarta: <b>przycisk przejścia dalej
nigdy nie jest wyłączony</b>. Wyłączony przycisk nie mówi, czego brakuje — użytkownik szuka
po omacku, a czytnik ekranu w ogóle go nie znajdzie. Przycisk czynny, który po naciśnięciu
wskazuje brakujące pole, załatwia to samo i mówi po ludzku.</div>
</section>

<section>
<div class="nad">Obszary żywe</div><h2>Dwa, i nie więcej</h2>
<div class="przewin"><table>
<tr><th>Rodzaj</th><th>Zapis</th><th>Do czego</th><th>Zachowanie</th></tr>
{obszary()}
</table></div>
<div class="uwaga uwaga--blad">Dziś na stronie zgłoszenia nie ma ani jednego. Zmiana kroku
z pierwszego na drugi, postęp wgrywania dokumentu i błąd wysyłki nie docierają do czytnika
ekranu. To jest ta usterka, którą naprawia się dwoma pustymi znacznikami w korzeniu dokumentu.</div>
</section>

<section>
<div class="nad">Brzmienie</div><h2>Pięć komunikatów przed i po</h2>
<div class="przewin"><table>
<tr><th>Zamiast</th><th>Piszemy</th><th>Reguła</th></tr>
{brzmienie()}
</table></div>
</section>

<section>
<div class="nad">Usterki</div><h2>Osiem rzeczy do poprawienia</h2>
<div class="usterki">{usterki()}</div>
</section>

<section>
<div class="nad">Zasady</div><h2>Osiem reguł</h2>
<ol class="zasady">{"".join(f"<li>{e(z)}</li>" for z in W["zasady"])}</ol>
<div class="blok-css"><pre>&lt;!-- dwa obszary żywe, oba puste na starcie, oba w korzeniu dokumentu --&gt;
&lt;div id="stan-formularza" aria-live="polite" class="tylko-dla-czytnika"&gt;&lt;/div&gt;
&lt;div id="blad-formularza" role="alert" class="tylko-dla-czytnika"&gt;&lt;/div&gt;

&lt;!-- pole z pełną obudową --&gt;
&lt;label for="email"&gt;Adres e-mail&lt;/label&gt;
&lt;p id="email-h"&gt;Na ten adres wyślemy gotową analizę.&lt;/p&gt;
&lt;input id="email" type="email" autocomplete="email" inputmode="email"
       aria-describedby="email-h email-b" aria-invalid="true"&gt;
&lt;p id="email-b" class="blad"&gt;Wpisz adres w postaci jan.kowalski@poczta.pl&lt;/p&gt;</pre>
<div class="stopka">{ZNAK_C}<span>Rozdział 4.10 księgi — wchodzi razem z prymitywami z 4.1
i ogniskiem z 4.4.</span></div></div>
</section>

{metryczka(U, "formularze/ustalenia.json")}
</div></body></html>"""

(K / "formularze.html").write_text(owin_tabele(DOK), encoding="utf-8")
print("zapisano formularze.html", len(DOK), "znaków")
