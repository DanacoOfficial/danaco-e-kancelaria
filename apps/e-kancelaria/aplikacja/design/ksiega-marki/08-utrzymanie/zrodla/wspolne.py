# -*- coding: utf-8 -*-
"""Wspólna powłoka tablic — barwy, kroje i typografia dokumentu.
Jedno źródło dla nowych tablic, żeby nie rozjeżdżały się między sobą.

Typografia NIE jest tu wpisana ręcznie. Pomiar rytmu pionowego (siatka/zmierz.cjs)
pokazał, że tablice pakietu stosowały własne stopnie — 15, 27, 19, 12,5 px —
i wysokości wiersza podane ilorazem, więc na module 4 px lądowało 17,5 % bloków
tekstu, mimo że rozdział 3.1 deklaruje skalę z interlinią zawsze wielokrotną 4 px.
Dokumentacja nie była budowana systemem, który opisuje. Teraz stopnie pochodzą
wprost ze skala.json i wystarczy zmienić skalę, żeby zmieniły się wszystkie tablice.
"""
import json as _json
import pathlib as _pathlib

_SKALA = _json.loads((_pathlib.Path(__file__).parent / "typografia" / "skala.json")
                     .read_text(encoding="utf-8"))
STOPNIE = {s["nazwa"]: s for s in _SKALA["stopnie"]}


# Kolejność stopni od najmniejszego — potrzebna do wyznaczenia dolnej granicy
# stopni wielkich na wąskiej rzutni.
_KOLEJNOSC = [s["nazwa"] for s in sorted(_SKALA["stopnie"], key=lambda s: s["px"])]
PROG_PLYNNY = 32       # od tego stopnia wielkość maleje na wąskiej rzutni


def _plynny(s):
    """Stopnie wielkie muszą maleć na wąskiej rzutni, bo inaczej jedno słowo
    nie mieści się w kolumnie. Pomiar to pokazał: nagłówek 48 px przycinał się
    przy 360 px. Dolna granica to stopień dwa niżej w skali — obie granice
    zostają na module 4 px, płynna wartość pomiędzy nimi już nie i tylko
    stopnie wielkie mają do tego prawo."""
    i = _KOLEJNOSC.index(s["nazwa"])
    dolny = STOPNIE[_KOLEJNOSC[max(0, i - 2)]]
    # przyrost liniowy między 360 a 1080 px szerokości rzutni
    nachylenie = (s["px"] - dolny["px"]) / (1080 - 360) * 100
    przeciecie = s["px"] - nachylenie * 1080 / 100
    return (f"font-size:clamp({dolny['px']}px,{przeciecie:.2f}px + {nachylenie:.3f}vw,{s['px']}px);"
            f"line-height:clamp({dolny['lh']}px,{przeciecie:.2f}px + {nachylenie * s['lh'] / s['px']:.3f}vw,{s['lh']}px);"
            "overflow-wrap:break-word;")


def krok(nazwa, waga=None, dodatki=""):
    """Deklaracje CSS jednego stopnia skali — wielkość, interlinia, ewentualnie waga
    i rozstrzelenie. Interlinia zawsze w pikselach: iloraz nie ląduje na module."""
    s = STOPNIE[nazwa]
    css = (_plynny(s) if s["px"] >= PROG_PLYNNY
           else f"font-size:{s['px']}px;line-height:{s['lh']}px;")
    if waga is not None:
        css += f"font-weight:{waga};"
    if s.get("trac"):
        css += f"letter-spacing:{s['trac']};"
    if s.get("wersaliki"):
        css += "text-transform:uppercase;"
    return css + (dodatki + ";" if dodatki else "")


BARWY = """--krem:#F3F1EB;--biel:#fff;--pow2:#F8F7F3;--atrament:#0C1F14;--zielen700:#1A4D2E;
--zielen600:#2D6B48;--zielen400:#4FA87D;--zloto:#AE8A38;--zlotoC:#8C6F2D;--zlotoT:#6E5724;
--zlotoJ:#EAD79B;--linia:#E8E5DD;--linia2:#D9D6CC;--grafika:#8E8A7E;
--tekst2:#4A5C52;--tekst3:#5F7168;--blad:#C4392A"""

KROJE = """--ui:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif;
--display:"Cormorant Garamond",Georgia,"Times New Roman",serif;
--mono:"JetBrains Mono",ui-monospace,"SF Mono",Menlo,monospace"""

ARKUSZ_KROJOW = ('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600'
                 '&family=Plus+Jakarta+Sans:wght@400;500;700'
                 '&family=JetBrains+Mono:wght@400;500&display=swap')

POWLOKA = """
:root{""" + BARWY + ";" + KROJE + f"""}}
*{{box-sizing:border-box;margin:0}}
body{{background:var(--krem);color:var(--atrament);font-family:var(--ui);{krok("tekst")}}}
.owij{{max-width:1080px;margin:0 auto;padding:48px 28px 96px}}
h1{{font-family:var(--display);{krok("nagłówek strony", 600)}letter-spacing:-.02em;text-wrap:balance}}
h2{{font-family:var(--display);{krok("nagłówek sekcji", 600)}text-wrap:balance}}
h3{{font-family:var(--display);{krok("nagłówek karty", 600)}}}
.nad{{font-family:var(--mono);{krok("etykieta", 500)}color:var(--zlotoT)}}
.lead{{max-width:68ch;color:var(--tekst2);margin-top:12px;{krok("wprowadzenie")}}}
section{{margin-block-start:46px;border-top:1px solid var(--linia);padding-block-start:26px}}
code{{font-family:var(--mono);{krok("podpis")}color:var(--tekst3)}}
.mono{{font-family:var(--mono);{krok("podpis")}font-variant-numeric:tabular-nums}}
table{{border-collapse:collapse;width:100%;margin-top:20px;{krok("podpis")}background:var(--biel)}}
th,td{{text-align:left;padding:11px;border-bottom:1px solid var(--linia);vertical-align:top}}
th{{font-family:var(--mono);{krok("etykieta", 500)}color:var(--tekst3)}}
td.zle{{color:var(--blad);font-weight:600}}
td.dobra-t{{color:var(--zielen700);font-weight:600}}
.przewin{{overflow-x:auto}}
.karty{{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,232px),1fr));margin-top:22px}}
.karta{{background:var(--biel);border:1px solid var(--linia);border-radius:16px;padding:22px}}
.karta .glowa{{font-family:var(--mono);{krok("etykieta", 500)}
  color:var(--tekst3);margin-bottom:10px}}
.karta .liczba{{font-family:var(--display);{krok("liczba", 600)}
  font-variant-numeric:tabular-nums}}
.karta .liczba.zla{{color:var(--blad)}}
.karta p{{{krok("podpis")}color:var(--tekst2);margin-top:8px}}
.uwaga{{background:var(--biel);border-left:3px solid var(--zlotoC);padding:18px 20px;margin-top:20px;
  {krok("tekst")}color:var(--tekst2)}}
.uwaga--blad{{border-left-color:var(--blad)}}
.blok-css{{background:var(--atrament);color:var(--krem);border-radius:16px;padding:24px 26px;margin-top:22px}}
.blok-css pre{{font-family:var(--mono);{krok("podpis")}margin:0;
  color:rgba(243,241,235,.9);overflow-x:auto}}
.blok-css .stopka{{display:flex;gap:10px;align-items:center;margin-top:18px;padding-top:16px;
  border-top:1px solid rgba(243,241,235,.14);{krok("podpis")}color:rgba(243,241,235,.62)}}
ol.zasady{{margin:22px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:10px;
  max-width:74ch;color:var(--tekst2);{krok("tekst")}}}
"""

def glowa(tytul, wycofane=()):
    """Nagłówek tablicy.

    `wycofane` to wartości, które ta tablica świadomie przytacza mimo tego, że
    zostały zastąpione — bo opisuje właśnie tę poprawkę. Deklaracja stoi w
    dokumencie, nie w kontroli spójności: kontrola nie ma i nie może mieć
    własnej listy wyjątków, inaczej milczałaby o błędach, których nikt nie zgłosił.
    """
    meta = "".join(f'<meta name="wycofane" content="{w}">\n' for w in wycofane)
    return (f'<!doctype html><html lang="pl"><head><meta charset="utf-8">\n'
            f'<meta name="viewport" content="width=device-width,initial-scale=1">\n'
            f'{meta}'
            f'<title>{tytul}</title>\n'
            f'<link rel="stylesheet" href="{ARKUSZ_KROJOW}">\n<style>{POWLOKA}{METRYCZKA_CSS}')


# ── metryczka pochodzenia ────────────────────────────────────────────────────

METRYCZKA_CSS = """
.metryczka{background:var(--pow2);border:1px solid var(--linia);border-radius:12px;
  padding:16px 18px;margin-top:22px;display:grid;gap:6px;font-size:13px;line-height:20px;
  color:var(--tekst2);max-width:74ch}
.metryczka dl{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:0}
.metryczka dt{font-family:var(--mono);font-size:11px;line-height:20px;letter-spacing:.1em;
  text-transform:uppercase;color:var(--tekst3)}
.metryczka dd{margin:0}
.metryczka .mono{font-family:var(--mono);font-size:12px;line-height:20px}
"""


def metryczka(ustalenia, plik_danych, dodatkowe=None):
    """Skąd pochodzą liczby w rozdziale — data, metoda, plik.

    Liczba bez daty pomiaru jest twierdzeniem, nie pomiarem: za rok nikt nie wie,
    czy „94 elementy z przejściem” to stan sprzed przebudowy serwisu, czy po niej.
    Kontrola pochodzenia sprawdza obecność tej metryczki; sama treść pochodzi
    z pliku pomiaru, więc nie da się jej rozminąć z danymi.
    """
    import html as _html
    import re as _re

    metoda = str(ustalenia.get("metoda") or ustalenia.get("zrodlo")
                 or ustalenia.get("pomiar") or "")
    m = _re.search(r"\d{4}-\d{2}-\d{2}|\d{1,2}\s+\w+\s+\d{4}", metoda)
    data = m.group(0) if m else "—"
    opis = metoda.replace(data, "").strip(" ,.;—") or "—"
    wiersze = [("metoda", opis), ("data pomiaru", data), ("plik", plik_danych)]
    for k, v in (dodatkowe or {}).items():
        wiersze.append((k, str(v)))
    pola = "".join(
        f"<dt>{_html.escape(k)}</dt><dd"
        + (' class="mono"' if k in {"plik", "data pomiaru"} else "")
        + f">{_html.escape(v)}</dd>" for k, v in wiersze)
    return (f'<div class="metryczka"><dl>{pola}</dl>'
            f'<div>Liczby w tym rozdziale pochodzą z tego pomiaru. Powtórzenie go '
            f'na nowej wersji serwisu jest jedynym sposobem, żeby sprawdzić, '
            f'czy nadal są prawdziwe.</div></div>')


# ── porządki poszerzające zasięg tablic ──────────────────────────────────────
import re as _re

PRZEWIN_CSS = (
    "\n/* tabela szersza niż kolumna treści przewija się sama, nie razem ze stroną */\n"
    ".przewin{overflow-x:auto;-webkit-overflow-scrolling:touch}\n"
    ".przewin>table{min-width:520px}\n"
)


def owin_tabele(dok: str) -> str:
    """Owija każdą tabelę spoza pojemnika przewijanego i dokłada regułę do arkusza.

    Powód: na rzutni 360 px goła tabela rozpycha całą stronę w bok. Zamiast poprawiać
    to osobno w każdej tablicy, robi to jedna funkcja wywoływana na gotowym dokumencie.
    """
    if "<table" not in dok:
        return dok
    wynik, poz = [], 0
    for m in _re.finditer(r"<table\b", dok):
        start = m.start()
        przed = dok[max(0, start - 220):start]
        if 'class="przewin"' in przed and "</div>" not in przed[przed.rindex('class="przewin"'):]:
            continue
        koniec = dok.find("</table>", start)
        if koniec == -1:
            continue
        koniec += len("</table>")
        wynik.append(dok[poz:start])
        wynik.append('<div class="przewin">')
        wynik.append(dok[start:koniec])
        wynik.append("</div>")
        poz = koniec
    wynik.append(dok[poz:])
    out = "".join(wynik)
    if ".przewin{overflow-x:auto" not in out:
        out = out.replace("</style>", PRZEWIN_CSS + "</style>", 1)
    return out


def katalog_wyniku(domyslny):
    """Gdzie kontrola ma zapisać swój plik wyniku.

    W drzewie roboczym wynik pomiaru jest źródłem rozdziału i leży obok skryptu.
    Uruchomiona przeciwko wydaniu ta sama kontrola nie ma prawa nic do pakietu
    dopisać — kontrola scalenia ustawia wtedy EK_WYNIK na katalog tymczasowy.
    """
    import os as _os
    z = _os.environ.get("EK_WYNIK")
    return _pathlib.Path(z) if z else _pathlib.Path(domyslny)
