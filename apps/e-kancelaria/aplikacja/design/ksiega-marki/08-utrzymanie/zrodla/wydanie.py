# -*- coding: utf-8 -*-
"""Składa pakiet wydawniczy z katalogu roboczego.

Nazewnictwo produkcyjne, stosowane bez wyjątków:
  · katalogi i pliki wyłącznie małymi literami, bez polskich znaków i bez spacji,
    wyrazy łączone łącznikiem — nazwa musi przetrwać przeniesienie między systemami
    plików, wpisanie do adresu i wysłanie pocztą;
  · katalog tomu z numerem dwucyfrowym: 01-znak, 02-barwa, …;
  · plik rozdziału z numerem tomu i rozdziału: 01-01-konstrukcja-znaku.html;
  · w każdym tomie stałe podkatalogi: dokumentacja/ (do czytania),
    zrodla/ (skrypty i dane, z których dokumentacja powstaje), pliki/ (wynik do użycia);
  · katalog 00 zawiera spis całości, 99 — kontrolę, która musi przejść przed wydaniem.

Uruchomienie:  python3 wydanie.py            (buduje ../wydanie)
               python3 wydanie.py --sprawdz  (tylko wypisuje plan, nic nie kopiuje)
"""
import json, os, re, shutil, sys, pathlib, unicodedata
from urllib.parse import unquote

ROB = pathlib.Path(__file__).parent
CEL = ROB.parent / "wydanie"
SPIS = json.loads((ROB / "ksiega" / "stan.json").read_text(encoding="utf-8"))

TOMY = {
    "I": ("01", "znak"),
    "II": ("02", "barwa"),
    "III": ("03", "typografia-i-przestrzen"),
    "IV": ("04", "interfejs"),
    "V": ("05", "jezyk-wizualny"),
    "VI": ("06", "dokumenty-i-identyfikacja"),
    "VII": ("07", "komunikacja"),
    "VIII": ("08", "utrzymanie"),
}

# katalog roboczy → (tom, nazwa pliku bez rozszerzenia)
PRZYPISANIE = {
    "konstrukcja":   ("I",    "konstrukcja-znaku"),
    "poziomy":       ("I",    "znak-poziomy"),
    "jednobarwny":   ("I",    "druk-jednobarwny"),
    "papier":        ("VI",   "papier-firmowy"),
    "barwy":         ("II",   "skala-barw-i-kontrast"),
    "stany":         ("IV",   "stany-widoku"),
    "druk":          ("II",   "barwa-w-druku"),
    "ciemny":        ("II",   "tryb-ciemny"),
    "typografia":    ("III",  "skala-typograficzna"),
    "przestrzen":    ("III",  "odstepy-i-wyniesienie"),
    "siatka":        ("III",  "siatka-i-rytm"),
    "tokeny":        ("VIII", "tokeny"),
    "prymitywy":     ("IV",   "biblioteka-prymitywow"),
    "warstwy":       ("IV",   "warstwy-i-nakladanie"),
    "ognisko":       ("IV",   "ognisko-klawiatury"),
    "nawigacja":     ("IV",   "architektura-nawigacji"),
    "formularze":    ("IV",   "formularze-i-walidacja"),
    "tabele":        ("IV",   "tabele-danych"),
    "wzorzec":       ("IV",   "wzorzec-ladowania"),
    "sciezka":       ("IV",   "sciezka-zgloszenia"),
    "ikony":         ("IV",   "zestaw-ikon"),
    "makieta":       ("IV",   "makieta-odniesienia"),
    "fotografia":    ("V",    "fotografia-duotone"),
    "grafika":       ("V",    "grafika-informacyjna"),
    "ruch":          ("V",    "ruch-i-przejscia"),
    "ornament":      ("V",    "ornament-i-giloszowanie"),
    "dokument":      ("VI",   "wzorzec-analizy"),
    "wynik":         ("VI",   "wynik-analizy"),
    "identyfikacja": ("VI",   "wizytowka-koperta-teczka"),
    "podpis":        ("VI",   "podpis-poczty"),
    "kreacje":       ("VII",  "kreacje-reklamowe"),
    "landing":       ("VII",  "strony-kampanijne"),
    "kampania":      ("VII",  "koncept-kampanii"),
    "taksonomia":    ("VII",  "taksonomia-tresci"),
    "prasa":         ("VII",  "materialy-prasowe"),
    "spolecznosci":  ("VII",  "media-spolecznosciowe"),
    "przeglad":      ("VIII", "lista-kontrolna-przegladu"),
    "migracja":      ("VIII", "plan-migracji"),
    "rejestr":       ("VIII", "rejestr-rozbieznosci"),
    "kontrole":      ("VIII", "kontrole-maszynowe"),
}

ROZSZERZENIA = {
    "dokumentacja": {".html", ".md", ".pdf"},
    "zrodla":       {".py", ".cjs", ".js", ".json", ".tsx", ".ts"},
    "pliki":        {".css", ".svg", ".png", ".jpg", ".woff2"},
}

POMIN = {"__pycache__", "node_modules", ".mypy_cache"}

# Skrypty kontrolne mają w wydaniu jeden dom: 99-kontrola. Bez tej listy generyczny
# obchód katalogów kładł ten sam plik drugi raz w źródłach rozdziału (np. kontrolę
# formatu kreacji jako 07-01-sprawdz-format.py) i pakiet wiózł dwie kopie tego samego.
TYLKO_KONTROLA = {
    "kreacje/sprawdz-format.py",
    "tokeny/kopie.py",
    "wdrozenie/zloz.py",
    "siatka/zmierz.cjs",
    "ikony/zmierz.py",
    "duplikaty.py",
    "odnosniki.py",
    "poprawnosc-znacznikow.py",
    "zgodnosc-tokenow.py",
    "warianty-znaku.py",
    "duplikaty-dopuszczone.json",
}

# pliki współdzielone: leżą w wielu katalogach roboczych jako kopie robocze,
# ale w wydaniu mają jedno miejsce — inaczej cztery kopie rozjeżdżają się po pierwszej zmianie
WSPOLDZIELONE = {"znak.py", "wspolne.py", "kontrola-pakietu.cjs", "sprawdz.cjs",
                 "sprawdz-render.cjs", "tokeny.css", "tokeny.json", "kontrast.py",
                 "package.json", "package-lock.json", "tsconfig.json", "tsconfig.build.json"}

# pliki leżące w korzeniu katalogu roboczego, przypisane wprost
# katalogi trafiające poza tomy
# Teka prezentacyjna leży poza katalogiem roboczym (składana z fragmentów w korzeniu
# projektu), a jest dokumentem, od którego zaczyna się czytanie pakietu — więc wchodzi
# do tomu zerowego razem ze spisem.
POZA_KATALOGIEM = {
    "teka-projektowa-ekancelaria.html": "00-czytaj-to-najpierw/00-teka-propozycja.html",
}

POZA_TOMAMI = {
    "ksiega": ("00-czytaj-to-najpierw", {
        "architektura-ksiegi.html": "00-architektura-ksiegi.html",
        "buduj.py": "zrodla/buduj-indeks.py",
        "inwentarz.py": "zrodla/inwentarz.py",
        "spis.json": "zrodla/spis.json",
        "stan.json": "zrodla/stan.json",
    }),
}

# Plik współdzielony jest pomijany przy kopiowaniu rozdziałów — więc musi mieć
# tu wskazane jedno miejsce docelowe. Bez tego wypada z wydania po cichu:
# tokeny.css i tokeny.json zniknęły w ten sposób, a dokument, który się do nich
# odwoływał, wyświetlał się u odbiorcy bez barw.
MIEJSCE_WSPOLDZIELONYCH = {
    "tokeny/tokeny.css":  ("VIII", "pliki", "tokeny.css"),
    "tokeny/tokeny.json": ("VIII", "pliki", "tokeny.json"),
    # jeden arkusz do wdrożenia, złożony z siedmiu rozdziałów
    "wdrozenie/e-kancelaria.css": ("VIII", "pliki", "e-kancelaria.css"),
    "wdrozenie/sklad.json":       ("VIII", "zrodla", "sklad-arkusza.json"),
}

KORZEN = {
    "znak-bez-kafla-jasne.svg":       ("I", "pliki", "01-znak-jasne.svg"),
    "znak-bez-kafla-ciemne.svg":      ("I", "pliki", "01-znak-ciemne.svg"),
    "znak-bez-kafla-mono-czarny.svg": ("I", "pliki", "01-znak-mono-czarny.svg"),
    "znak-bez-kafla-mono-bialy.svg":  ("I", "pliki", "01-znak-mono-bialy.svg"),
    "znak.py":                        ("I", "zrodla", "znak.py"),
    "kontrast.py":                    ("II", "zrodla", "kontrast.py"),
    "wspolne.py":                     ("VIII", "zrodla", "wspolne.py"),
    "wydanie.py":                     ("VIII", "zrodla", "wydanie.py"),
}


def numer_rozdzialu(katalog, tom):
    """Numer rozdziału z księgi, szukany w obrębie tomu.

    Bez ograniczenia do tomu katalog przypisany do dwóch rozdziałów (np. stany
    występują w 2.3 i 4.2) dostawał numer pierwszego znalezionego i dwa pliki
    w jednym tomie zaczynały się tak samo."""
    for t in SPIS["tomy"]:
        if t["nr"] != tom:
            continue
        for r in t["rozdzialy"]:
            if r.get("katalog") == katalog:
                return r["nr"].split(".")[-1].zfill(2)
    return "00"


def bezpieczna(nazwa: str) -> str:
    """Nazwa produkcyjna: bez polskich znaków, małe litery, łączniki."""
    baza = unicodedata.normalize("NFKD", nazwa)
    baza = baza.encode("ascii", "ignore").decode("ascii")
    baza = baza.lower().replace("_", "-").replace(" ", "-")
    baza = re.sub(r"[^a-z0-9.\-]", "", baza)
    return re.sub(r"-{2,}", "-", baza).strip("-")


def dzial(sufiks: str) -> str:
    for nazwa, zbior in ROZSZERZENIA.items():
        if sufiks in zbior:
            return nazwa
    return "pliki"


def plan():
    wpisy = []
    for kat, (tom, nazwa) in sorted(PRZYPISANIE.items(), key=lambda x: (x[1][0], x[1][1])):
        zrodlo = ROB / kat
        if not zrodlo.is_dir():
            continue
        nr, tnazwa = TOMY[tom]
        for plik in sorted(zrodlo.rglob("*")):
            if not plik.is_file() or POMIN & set(plik.parts):
                continue
            if plik.name in WSPOLDZIELONE:
                continue
            if str(plik.relative_to(ROB)).replace("\\", "/") in TYLKO_KONTROLA:
                continue
            d = dzial(plik.suffix)
            # katalog podglądu to źródło, nawet jeśli leży w nim dokument HTML
            if "podglad" in plik.parts or "out" in plik.parts:
                d = "zrodla" if plik.suffix not in {".png", ".jpg", ".svg"} else "pliki"
            # główny dokument rozdziału dostaje nazwę rozdziału, reszta zachowuje własną
            # nazwę rozdziału dostaje jeden dokument główny; drugi plik HTML w tym
            # samym katalogu (podgląd, wariant) zachowuje własną nazwę, inaczej
            # dwa pliki zapisałyby się pod jedną nazwą
            glowny = (d == "dokumentacja" and plik.parent == zrodlo
                      and plik.stem in (kat, nazwa, nazwa.replace("-", "_"))) or (
                      d == "dokumentacja" and plik.parent == zrodlo
                      and sum(1 for f in zrodlo.glob(f"*{plik.suffix}")) == 1)
            if glowny:
                docelowa = f"{nr}-{numer_rozdzialu(kat, tom)}-{nazwa}{plik.suffix}"
            else:
                wzgledna = plik.relative_to(zrodlo)
                czesci = [bezpieczna(cz) for cz in wzgledna.parts]
                # katalog roboczy o nazwie działu nie ma się powtarzać w ścieżce docelowej
                if len(czesci) > 1 and czesci[0] == d:
                    czesci = czesci[1:]
                # numer tomu i rozdziału także na plikach źródłowych: bez tego
                # dwa rozdziały jednego tomu nadpisują sobie plik buduj.py
                czesci[-1] = f"{nr}-{numer_rozdzialu(kat, tom)}-{czesci[-1]}"
                docelowa = "/".join(czesci)
            wpisy.append((plik, f"{nr}-{tnazwa}/{d}/{docelowa}"))
    for kat, (katalog_celu, mapa) in POZA_TOMAMI.items():
        zrodlo = ROB / kat
        for nazwa_pliku, docelowa in mapa.items():
            plik = zrodlo / nazwa_pliku
            if plik.is_file():
                wpisy.append((plik, f"{katalog_celu}/{docelowa}"))

    for wzgledna, (tom, d, docelowa) in MIEJSCE_WSPOLDZIELONYCH.items():
        zrodlo = ROB / wzgledna
        if zrodlo.is_file():
            nr, tnazwa = TOMY[tom]
            wpisy.append((zrodlo, f"{nr}-{tnazwa}/{d}/{docelowa}"))

    for nazwa_pliku, docelowa in POZA_KATALOGIEM.items():
        plik = ROB.parent / nazwa_pliku
        if plik.is_file():
            wpisy.append((plik, docelowa))

    for nazwa_pliku, (tom, d, docelowa) in KORZEN.items():
        zrodlo = ROB / nazwa_pliku
        if zrodlo.is_file():
            nr, tnazwa = TOMY[tom]
            wpisy.append((zrodlo, f"{nr}-{tnazwa}/{d}/{docelowa}"))
    return wpisy


def _kopiuj_dokument(zrodlo, cel, sciezka, mapa=None):
    """Kopiuje dokument, prostując odwołania względne.

    Składanie zmienia nazwy plików (przedrostek tomu i rozdziału) i ich miejsce
    w drzewie, więc każde odwołanie względne w dokumencie przestaje trafiać.
    W pierwszej wersji prostowane były tylko pliki współdzielone i w wydaniu
    zostało osiem martwych odwołań — obrazek podglądu, trzy biblioteki podglądu
    prymitywów i grafiki podpisu. Teraz przeliczane jest każde odwołanie, dla
    którego wiadomo, dokąd trafił wskazywany plik.
    """
    tresc = zrodlo.read_text(encoding="utf-8")

    # 1. pliki współdzielone, które mają jedno miejsce w wydaniu
    for wzgledna, (tom, d, nazwa) in MIEJSCE_WSPOLDZIELONYCH.items():
        plik = pathlib.PurePosixPath(wzgledna).name
        if f'"{plik}"' not in tresc:
            continue
        nr, tnazwa = TOMY[tom]
        docelowy = pathlib.PurePosixPath(f"{nr}-{tnazwa}/{d}/{nazwa}")
        katalog = pathlib.PurePosixPath(sciezka).parent
        skok = "../" * len(katalog.parts)
        tresc = tresc.replace(f'"{plik}"', f'"{skok}{docelowy}"')

    # 2. wszystkie pozostałe odwołania — po mapie „skąd → dokąd”
    if mapa:
        tresc = _przelicz_odnosniki(tresc, zrodlo, sciezka, mapa)

    cel.write_text(tresc, encoding="utf-8")


ZEWNETRZNE = ("http:", "https:", "data:", "mailto:", "tel:", "//", "#", "javascript:")


def _przelicz_odnosniki(tresc, zrodlo, sciezka_celu, mapa):
    """Zamienia każdy względny odnośnik na ścieżkę do pliku w jego nowym miejscu."""
    katalog_celu = pathlib.PurePosixPath(sciezka_celu).parent

    def zamien(m):
        atrybut, url = m.group(1), m.group(2)
        if url.startswith(ZEWNETRZNE) or not url.strip():
            return m.group(0)
        czysty = url.split("#")[0].split("?")[0]
        ogon = url[len(czysty):]
        wskazany = (zrodlo.parent / unquote(czysty)).resolve()
        nowa = mapa.get(wskazany)
        if not nowa:
            return m.group(0)
        wzgl = os.path.relpath(nowa, str(katalog_celu)).replace(os.sep, "/")
        return f'{atrybut}="{wzgl}{ogon}"'

    return re.sub(r'\b(href|src)="([^"]*)"', zamien, tresc)


def sprawdz_odnosniki():
    """Kontrola po złożeniu: żaden odnośnik względny nie może wskazywać w próżnię."""
    zle = []
    for f in sorted(CEL.rglob("*.html")):
        tresc = f.read_text(encoding="utf-8", errors="ignore")
        for m in re.finditer(r'\b(?:href|src)="([^"]*)"', tresc):
            url = m.group(1)
            if url.startswith(ZEWNETRZNE) or not url.strip():
                continue
            czysty = unquote(url.split("#")[0].split("?")[0])
            if not (f.parent / czysty).exists():
                zle.append((str(f.relative_to(CEL)), url))
    return zle


def buduj(sprawdz=False):
    wpisy = plan()
    # kolizja nazw docelowych oznaczałaby cichą utratę pliku — przerywamy
    licznik = {}
    for _, sciezka in wpisy:
        licznik[sciezka] = licznik.get(sciezka, 0) + 1
    kolizje = [s for s, n in licznik.items() if n > 1]
    if kolizje:
        raise SystemExit("kolizja nazw w wydaniu:\n  " + "\n  ".join(kolizje[:10]))
    # mapa „plik źródłowy → jego miejsce w wydaniu”, potrzebna do prostowania odwołań
    mapa = {pathlib.Path(z).resolve(): s for z, s in wpisy}
    if not sprawdz:
        if CEL.exists():
            shutil.rmtree(CEL)
        CEL.mkdir(parents=True)
    for zrodlo, sciezka in wpisy:
        if sprawdz:
            continue
        cel = CEL / sciezka
        cel.parent.mkdir(parents=True, exist_ok=True)
        if cel.suffix == ".html":
            _kopiuj_dokument(zrodlo, cel, sciezka, mapa)
        else:
            shutil.copy2(zrodlo, cel)
    if not sprawdz:
        _pisz_indeks(wpisy)
    # kontrola pakietu wchodzi do 99
    if not sprawdz:
        k = CEL / "99-kontrola"
        k.mkdir(parents=True, exist_ok=True)
        for nazwa in ("kontrola-pakietu.cjs", "sprawdz-render.cjs", "spojnosc.py",
                      "wspolne.py", "znak.py"):
            if (ROB / nazwa).exists():
                shutil.copy2(ROB / nazwa, k / nazwa)
        # kontrola rytmu mieszka przy rozdziale, ale należy do zestawu kontroli scalenia
        if (ROB / "siatka" / "zmierz.cjs").exists():
            shutil.copy2(ROB / "siatka" / "zmierz.cjs", k / "rytm-pionowy.cjs")
        # kontrola geometrii ikon czyta arkusz z tomu IV, więc zostaje przy rozdziale;
        # w 99 leży kopia, żeby kontrola scalenia miała komplet w jednym miejscu
        if (ROB / "ikony" / "zmierz.py").exists():
            shutil.copy2(ROB / "ikony" / "zmierz.py", k / "geometria-ikon.py")
        if (ROB / "tokeny" / "kopie.py").exists():
            shutil.copy2(ROB / "tokeny" / "kopie.py", k / "kopie-tokenow.py")
        if (ROB / "kontrola-scalenia.py").exists():
            shutil.copy2(ROB / "kontrola-scalenia.py", k / "kontrola-scalenia.py")
        if (ROB / "wdrozenie" / "zloz.py").exists():
            shutil.copy2(ROB / "wdrozenie" / "zloz.py", k / "arkusz-wdrozeniowy.py")
        if (ROB / "pochodzenie.py").exists():
            shutil.copy2(ROB / "pochodzenie.py", k / "pochodzenie.py")
        if (ROB / "kreacje" / "sprawdz-format.py").exists():
            shutil.copy2(ROB / "kreacje" / "sprawdz-format.py", k / "format-kreacji.py")
        for nazwa in ("duplikaty.py", "duplikaty-dopuszczone.json", "odnosniki.py", "poprawnosc-znacznikow.py", "zgodnosc-tokenow.py", "warianty-znaku.py"):
            if (ROB / nazwa).exists():
                shutil.copy2(ROB / nazwa, k / nazwa)
    return wpisy


README = """# Księga marki e-kancelaria.app

Pakiet wydawniczy. Każdy tom ma trzy podkatalogi:

* `dokumentacja/` — rozdziały do czytania (HTML, PDF). To jest to, co się otwiera.
* `zrodla/` — skrypty i pliki danych, z których dokumentacja powstaje.
* `pliki/` — wyniki do użycia w produkcji (CSS, SVG, obrazy).

## Nazewnictwo

Katalogi i pliki: małe litery, bez polskich znaków, bez spacji, wyrazy łączone
łącznikiem. Każdy plik zaczyna się od numeru tomu i rozdziału, więc kolejność
alfabetyczna jest kolejnością księgi.

    06-dokumenty-i-identyfikacja/dokumentacja/06-04-wizytowka-koperta-teczka.html
    └── tom 06          └── dział          └── tom 06, rozdział 04

## Pliki współdzielone

Znak (`znak.py`), powłoka tablic (`wspolne.py`) i tokeny leżą w jednym miejscu,
nie w kopii przy każdym rozdziale. Rozdział, który ich używa, sięga do tomu,
w którym mieszkają:

* znak — `01-znak/zrodla/znak.py`
* tokeny — `08-utrzymanie/pliki/`
* powłoka i kontrola — `99-kontrola/`

## Jak otwierać

Wszystkie dokumenty otwierają się dwuklikiem w przeglądarce, bez serwera i bez
instalowania czegokolwiek. Jeden wyjątek: podgląd prymitywów
(`04-interfejs/zrodla/podglad/`) ładuje moduły ES, których przeglądarka nie wczyta
z adresu `file://` — ta strona sama o tym mówi po otwarciu i podaje polecenie.
Gotowa, samodzielna wersja tego samego podglądu leży obok, w
`04-interfejs/dokumentacja/`, i otwiera się normalnie.

## Kontrola przed wydaniem

    python3 99-kontrola/kontrola-scalenia.py

Jedno polecenie uruchamia komplet trzynastu kontroli i zwraca jeden kod wyjścia.
Kontrola uruchamiana ręcznie działa dopóty, dopóki ktoś o niej pamięta; kontrola
wpięta w proces scalenia działa wtedy, gdy nikt o niej nie pamięta — a to jedyny stan,
który utrzymuje się przez lata.

Osobno, gdy trzeba zobaczyć szczegóły:

    node 99-kontrola/kontrola-pakietu.cjs     układ, kontrast, pola dotykowe
    python3 99-kontrola/spojnosc.py           te same liczby w różnych rozdziałach
    node 99-kontrola/rytm-pionowy.cjs         wiersz i marginesy na module 4 px
    python3 99-kontrola/geometria-ikon.py     siatka, kąty i promienie w ikonach
    python3 99-kontrola/kopie-tokenow.py      czy paleta ma nadal jedno źródło
    python3 99-kontrola/arkusz-wdrozeniowy.py składa arkusz i sprawdza pokrycie odwołań
    python3 99-kontrola/pochodzenie.py        czy każda liczba o serwisie ma datę pomiaru
    python3 99-kontrola/format-kreacji.py     wymiar i waga plików reklamowych
    python3 99-kontrola/duplikaty.py          ten sam plik pod dwiema nazwami
    python3 99-kontrola/odnosniki.py          każdy odnośnik trafia w istniejący plik
    python3 99-kontrola/poprawnosc-znacznikow.py  parsowalność HTML/SVG i zbilansowanie CSS
    python3 99-kontrola/zgodnosc-tokenow.py    JSON i CSS tokenów mówią to samo
    python3 99-kontrola/warianty-znaku.py     warianty znaku mają tę samą geometrię

## Kreacje do wysyłki

Każda kreacja istnieje w dwóch postaciach. Plik bez sufiksu ma dokładny format
sieci reklamowej i to on idzie do wysyłki; plik z sufiksem `@2x` jest tym samym
kadrem w podwójnej gęstości, do podglądu i prezentacji. Sieć displayowa sprawdza
piksele i wagę, nie intencję — plik nazwany `300x250`, który ma 600 x 500 px,
zostaje odrzucony bez komentarza.

## Co wdrożyć

    08-utrzymanie/pliki/e-kancelaria.css

Jeden arkusz złożony z siedmiu rozdziałów — tokeny, skala typograficzna, odstępy,
warstwy, ognisko klawiatury, ruch i warstwa ciemna. Nagłówek każdej części mówi,
z którego rozdziału pochodzi, więc poprawkę wnosi się tam, a nie w arkuszu.
Składanie sprawdza przy okazji, czy każde `var(--x)` ma gdzie sięgnąć: odwołanie
w próżnię nie wywala strony, tylko cicho zostawia element bez barwy.

Pierwsza mierzy każdy dokument na czterech szerokościach rzutni. Druga czyta
cytowane stosunki kontrastu razem z parą barw, którą zdanie nazywa, i przelicza
je z palety. Trzecia liczy, ile bloków tekstu ląduje na module — to ona wykryła,
że tablice nie stosowały własnej skali. Czwarta rozkłada ścieżki ikon na odcinki
i łuki. Piąta pilnuje, żeby nie powstała druga kopia pliku tokenów; jedna taka
kopia cofnęła już poprawkę w dokumencie wzorcowym.

Wyjątki muszą być zadeklarowane w dokumencie — atrybutem `data-kontrola`
przy elemencie albo `meta name="wycofane"` w nagłówku — nigdy w samej kontroli.

## Przebudowa

Dokumentacja powstaje ze skryptów w `zrodla/`. Zmiana liczby w pliku danych
i ponowne uruchomienie skryptu przebudowuje rozdział — nie poprawia się HTML ręcznie.
"""


def _pisz_indeks(wpisy):
    """Spis całości: README i klikalny indeks rozdziałów."""
    kat = CEL / "00-czytaj-to-najpierw"
    kat.mkdir(parents=True, exist_ok=True)
    (kat / "README.md").write_text(README, encoding="utf-8")

    wiersze = []
    for t in SPIS["tomy"]:
        nr, tnazwa = TOMY[t["nr"]]
        poz = []
        for r in t["rozdzialy"]:
            k = r.get("katalog")
            sciezka = None
            if k:
                szukane = f"{nr}-{tnazwa}/dokumentacja/{nr}-{r['nr'].split('.')[-1].zfill(2)}-"
                for _, s2 in wpisy:
                    if s2.startswith(szukane) and s2.endswith(".html"):
                        sciezka = s2
                        break
            odn = (f'<a href="../{sciezka}">{r["tytul"]}</a>' if sciezka
                   else f'<span class="brak">{r["tytul"]}</span>')
            poz.append(f'<li><code>{r["nr"]}</code> {odn}</li>')
        wiersze.append(f'<section><h2>Tom {t["nr"]} · {t["tytul"]}</h2>'
                       f'<p class="op">{t["opis"]}</p><ol>{"".join(poz)}</ol></section>')

    (kat / "00-indeks.html").write_text(
        "<!doctype html><html lang=\"pl\"><head><meta charset=\"utf-8\">"
        "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
        "<title>Księga marki e-kancelaria.app — indeks</title><style>"
        "body{background:#F3F1EB;color:#0C1F14;font:15px/1.55 system-ui,sans-serif;margin:0}"
        ".owij{max-width:920px;margin:0 auto;padding:48px 28px 96px}"
        "h1{font-family:Georgia,serif;font-size:40px;font-weight:600;margin:0 0 8px}"
        "h2{font-family:Georgia,serif;font-size:22px;font-weight:600;margin:0}"
        "section{margin-top:34px;border-top:1px solid #E8E5DD;padding-top:20px}"
        ".op{color:#4A5C52;margin:6px 0 0;font-size:13.5px}"
        "ol{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:2px}"
        "li{display:flex;gap:12px;align-items:center;min-height:44px;padding:4px 0;"
        "border-bottom:1px solid #F0EEE8}"
        "code{font-family:ui-monospace,monospace;font-size:11.5px;color:#6E5724;min-width:38px}"
        "a{color:#1A4D2E;display:flex;align-items:center;min-height:44px;flex:1}"".brak{color:#5F7168}"
        "</style></head><body><div class=\"owij\">"
        "<h1>Księga marki e-kancelaria.app</h1>"
        "<p class=\"op\">Rozdziały bez odnośnika nie mają jeszcze dokumentu.</p>"
        + "".join(wiersze) + "</div></body></html>", encoding="utf-8")




def uzupelnij_stan_wydania():
    """Dopisuje do wydanej kopii stan.json faktyczne liczby pakietu wydania.

    stan.json liczony jest z katalogu roboczego (inwentarz do utrzymania) i te
    liczby zostają. Ale plik jedzie w wydaniu, więc czytelnik pakietu powinien
    zobaczyć też liczby tego, co realnie trzyma w ręku — dopisujemy je pod
    kluczem 'wydanie', nie ruszając reszty.
    """
    import json
    stan = CEL / "00-czytaj-to-najpierw" / "zrodla" / "stan.json"
    if not stan.exists():
        return
    d = json.loads(stan.read_text(encoding="utf-8"))
    pliki = [f for f in CEL.rglob("*") if f.is_file() and "__pycache__" not in f.parts]
    def ile(*r): return sum(1 for f in pliki if f.suffix in r)
    bajty = sum(f.stat().st_size for f in pliki)
    tomy = sorted({str(f.relative_to(CEL)).split("/")[0] for f in pliki
                   if "/" in str(f.relative_to(CEL))})
    d["wydanie"] = {
        "opis": "Liczby faktycznego pakietu wydania (nie katalogu roboczego).",
        "tomow": len([x for x in tomy if x[:2].isdigit() and x[:2] != "99"]),
        "plikow_lacznie": len(pliki),
        "megabajtow": round(bajty / 1024 / 1024, 1),
        "dokumentow_html": ile(".html"),
        "grafik": ile(".svg", ".png"),
        "wydrukow_pdf": ile(".pdf"),
        "arkuszy_css": ile(".css"),
        "danych_json": ile(".json"),
        "kontroli_maszynowych": sum(1 for _ in KONTROLE_SCALENIA()),
    }
    stan.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    return d["wydanie"]["plikow_lacznie"]


def KONTROLE_SCALENIA():
    import re
    b = (CEL / "99-kontrola" / "kontrola-scalenia.py")
    if not b.exists():
        return []
    return re.findall(r'"99-kontrola/[^"]+"', b.read_text(encoding="utf-8"))


def zapisz_manifest():
    """Manifest sum kontrolnych całego pakietu: SPRAWDZ.txt w 00-czytaj-to-najpierw.

    Odbiorca może niezależnie sprawdzić, że pakiet dotarł w całości i nienaruszony
    (na Windows: `certutil -hashfile <plik> SHA256`, na Linux/macOS: `sha256sum -c`).
    Sam manifest jest z niego wyłączony — nie może zawierać sumy samego siebie.
    """
    import hashlib
    manifest = CEL / "00-czytaj-to-najpierw" / "SPRAWDZ.txt"
    wiersze = []
    for plik in sorted(CEL.rglob("*")):
        if not plik.is_file() or "__pycache__" in plik.parts:
            continue
        if plik == manifest:
            continue
        suma = hashlib.sha256(plik.read_bytes()).hexdigest()
        wzgl = str(plik.relative_to(CEL)).replace("\\", "/")
        wiersze.append(f"{suma}  {wzgl}")
    naglowek = (
        "# Manifest sum kontrolnych — Księga marki e-kancelaria.app\n"
        f"# plików: {len(wiersze)} · algorytm: SHA-256\n"
        "# Weryfikacja całości pakietu:\n"
        "#   Windows:      certutil -hashfile <plik> SHA256\n"
        "#   Linux/macOS:  sha256sum -c SPRAWDZ.txt   (z katalogu głównego pakietu)\n"
        "# Manifest nie zawiera sumy samego siebie.\n\n")
    manifest.write_text(naglowek + "\n".join(wiersze) + "\n", encoding="utf-8")
    # kontrola zwrotna: żaden plik pakietu (poza manifestem) nie może zostać poza manifestem
    w_drzewie = sum(1 for f in CEL.rglob("*")
                    if f.is_file() and "__pycache__" not in f.parts and f != manifest)
    if w_drzewie != len(wiersze):
        raise SystemExit(f"manifest niekompletny: w drzewie {w_drzewie}, w manifeście {len(wiersze)}")
    return len(wiersze)

if __name__ == "__main__":
    sprawdz = "--sprawdz" in sys.argv
    wpisy = buduj(sprawdz)
    katalogi = sorted({w[1].split("/")[0] for w in wpisy})
    print(f"{'PLAN' if sprawdz else 'ZBUDOWANO'} · {len(wpisy)} plików w {len(katalogi)} tomach")
    for k in katalogi:
        ile = sum(1 for w in wpisy if w[1].startswith(k + "/"))
        print(f"  {k:36} {ile:>4} plików")
    if not sprawdz:
        martwe = sprawdz_odnosniki()
        print(f"odnośniki względne: {'wszystkie trafiają' if not martwe else str(len(martwe)) + ' martwych'}")
        for f, u in martwe[:12]:
            print(f"  ✗ {f} → {u}")
        if martwe:
            sys.exit(1)
        w = uzupelnij_stan_wydania()
        if w:
            print(f"stan.json uzupełniony o liczby wydania ({w} plików)")
        ile = zapisz_manifest()
        print(f"manifest sum kontrolnych: SPRAWDZ.txt ({ile} plików)")
