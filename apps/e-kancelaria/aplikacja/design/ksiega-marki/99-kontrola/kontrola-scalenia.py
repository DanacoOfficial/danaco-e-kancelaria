# -*- coding: utf-8 -*-
"""Kontrola scalenia — jedno polecenie zamiast pięciu.

Kontrola uruchamiana ręcznie działa dopóty, dopóki ktoś o niej pamięta. Pakiet ma
pięć kontroli i pięć osobnych poleceń — czyli pięć okazji, żeby o którejś zapomnieć.
Ten skrypt uruchamia komplet, wypisuje jedną tabelę i zwraca jeden kod wyjścia.

    python3 kontrola-scalenia.py            (katalog roboczy albo gotowe wydanie)
    python3 kontrola-scalenia.py --cicho    (tylko podsumowanie)
"""
import pathlib, shutil, subprocess, sys, time

K = pathlib.Path(__file__).parent
WYDANIE = (K / "00-czytaj-to-najpierw").is_dir() or (K.parent / "00-czytaj-to-najpierw").is_dir()
KORZEN = K if (K / "00-czytaj-to-najpierw").is_dir() else K.parent if WYDANIE else K


def znajdz(*nazwy):
    """Pierwsza istniejąca ścieżka z podanych — układ roboczy i wydania różnią się nazwami."""
    for n in nazwy:
        p = KORZEN / n
        if p.is_file():
            return p
    return None


KONTROLE = [
    ("układ, kontrast, pola dotykowe", "node",
     ("kontrola-pakietu.cjs", "99-kontrola/kontrola-pakietu.cjs")),
    ("spójność liczb między rozdziałami", "python3",
     ("spojnosc.py", "99-kontrola/spojnosc.py")),
    ("rytm pionowy", "node",
     ("siatka/zmierz.cjs", "99-kontrola/rytm-pionowy.cjs")),
    ("geometria rodziny ikon", "python3",
     ("ikony/zmierz.py", "99-kontrola/geometria-ikon.py")),
    ("kopie palety tokenów", "python3",
     ("tokeny/kopie.py", "99-kontrola/kopie-tokenow.py")),
    ("arkusz wdrożeniowy — pokrycie odwołań", "python3",
     ("wdrozenie/zloz.py", "99-kontrola/arkusz-wdrozeniowy.py")),
    ("pochodzenie liczb", "python3",
     ("pochodzenie.py", "99-kontrola/pochodzenie.py")),
    ("format kreacji reklamowych", "python3",
     ("kreacje/sprawdz-format.py", "99-kontrola/format-kreacji.py")),
    ("duplikaty treści", "python3",
     ("duplikaty.py", "99-kontrola/duplikaty.py")),
    ("odwołania lokalne w dokumentach", "python3",
     ("odnosniki.py", "99-kontrola/odnosniki.py")),
    ("poprawność znaczników HTML, SVG i CSS", "python3",
     ("poprawnosc-znacznikow.py", "99-kontrola/poprawnosc-znacznikow.py")),
    ("zgodność tokenów JSON i CSS", "python3",
     ("zgodnosc-tokenow.py", "99-kontrola/zgodnosc-tokenow.py")),
    ("spójność geometrii wariantów znaku", "python3",
     ("warianty-znaku.py", "99-kontrola/warianty-znaku.py")),
]


# Kontrola uruchomiona przeciwko wydaniu nie ma prawa dopisać pliku wyniku do
# gotowego pakietu — jej JSON idzie do katalogu tymczasowego, nie między materiały.
import os, tempfile
SRODOWISKO = dict(os.environ)
if WYDANIE:
    SRODOWISKO["EK_WYNIK"] = tempfile.mkdtemp(prefix="ek-kontrola-")


def uruchom(polecenie, skrypt):
    zegar = time.perf_counter()
    wynik = subprocess.run([polecenie, str(skrypt)], cwd=KORZEN, env=SRODOWISKO,
                           capture_output=True, text=True)
    return wynik.returncode, wynik.stdout.strip(), wynik.stderr.strip(), time.perf_counter() - zegar


def brakuje_narzedzia(polecenie):
    return shutil.which(polecenie) is None


if __name__ == "__main__":
    cicho = "--cicho" in sys.argv
    print(f"kontrola scalenia · {'wydanie' if WYDANIE else 'katalog roboczy'} · {KORZEN}\n")
    wiersze, bledy = [], 0
    for opis, polecenie, nazwy in KONTROLE:
        skrypt = znajdz(*nazwy)
        if skrypt is None:
            wiersze.append(("—", opis, "brak skryptu", 0.0)); continue
        if brakuje_narzedzia(polecenie):
            wiersze.append(("—", opis, f"brak {polecenie} w systemie", 0.0)); continue
        kod, out, err, czas = uruchom(polecenie, skrypt)
        # Każda kontrola wypisuje linię „PODSUMOWANIE: …”. Bez tej umowy kontrola
        # brała ostatnią linię wyjścia, a ta bywała przypadkowym szczegółem.
        linie = [l.strip() for l in out.splitlines() if l.strip()]
        umowione = [l for l in linie if l.startswith("PODSUMOWANIE:")]
        podsumowanie = (umowione[-1][len("PODSUMOWANIE:"):].strip() if umowione
                        else linie[-1] if linie
                        else (err.splitlines()[-1] if err else ""))
        wiersze.append(("✓" if kod == 0 else "✗", opis, podsumowanie[:74], czas))
        if kod != 0:
            bledy += 1
            if not cicho:
                print(f"✗ {opis}")
                for l in (out or err).splitlines()[:14]:
                    print("   " + l)
                print()
    szer = max(len(w[1]) for w in wiersze)
    print("wynik zbiorczy")
    for znak, opis, podsumowanie, czas in wiersze:
        print(f"  {znak} {opis.ljust(szer)}  {podsumowanie}"
              + (f"   [{czas:.1f} s]" if czas else ""))
    print()
    if bledy:
        print(f"SCALENIE WSTRZYMANE — {bledy} z {len(wiersze)} kontroli zgłasza uwagi.")
    else:
        print(f"SCALENIE DOZWOLONE — {len(wiersze)} kontroli bez uwag.")
    sys.exit(1 if bledy else 0)
