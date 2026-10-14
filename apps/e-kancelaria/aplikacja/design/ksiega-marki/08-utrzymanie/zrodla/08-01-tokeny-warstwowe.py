# Szkic roboczy (nie do wdrozenia przed akceptacja): trzy warstwy tokenow
# wyprowadzone z wartosci produkcyjnych pobranych z globals.css witryny.
import json, pathlib, textwrap, unicodedata


def _krzywe_ruchu():
    """Krzywe czasowe czytane z rozdziału o ruchu — jedno źródło, jeden zapis."""
    plik = pathlib.Path(__file__).parent.parent / "ruch" / "skala.json"
    if not plik.is_file():
        raise SystemExit("brak ruch/skala.json — krzywe ruchu nie mają źródła")
    dane = json.loads(plik.read_text(encoding="utf-8"))["krzywe"]

    def klucz(n):
        baza = unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode()
        return baza.lower()

    # zapis bez spacji: różnica w białych znakach udawała rozbieżność wartości
    return {klucz(k["nazwa"]): k["zapis"].replace(" ", "") for k in dane}

prymityw = {
 "zielen":{"50":"#F0F7F3","100":"#D9EDDF","200":"#B3DBBF","300":"#7CC29A","400":"#4FA87D",
           "500":"#3D8B66","600":"#2D6B48","700":"#1A4D2E","800":"#133A22","900":"#0C1F14"},
 "zloto":{"200":"#EAD79B","400":"#C49E4A","500":"#AE8A38","700":"#8C6F2D","800":"#6E5724"},
 "neutral":{"0":"#FFFFFF","50":"#F8F7F3","100":"#F3F1EB","200":"#E8E5DD","300":"#D9D6CC","400":"#B5B0A5",
            "600":"#5F7168","700":"#4A5C52","900":"#0C1F14"},
 "sygnal":{"blad":"#C4392A","blad-ciemny":"#B33324"},   # 4,74 : 1 na apli błędu
 # Kroje pisma były jedyną częścią systemu bez tokenu: skala typograficzna
 # odwoływała się do --kroj-ui, --kroj-display i --kroj-mono, których nikt nie
 # definiował. Odwołanie w próżnię nie wywala strony — element po prostu dostaje
 # krój systemowy i nikt tego nie zauważa poza czytelnikiem.
 "kroj":{"ui":'"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif',
         "display":'"Cormorant Garamond", Georgia, "Times New Roman", serif',
         "mono":'"JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace'},
 "przestrzen":{"1":"0.25rem","2":"0.5rem","3":"0.75rem","4":"1rem","6":"1.5rem","8":"2rem","12":"3rem","16":"4rem","24":"6rem"},
 "promien":{"1":"0.5rem","2":"0.75rem","3":"1rem","4":"1.5rem"},
 "czas":{"1":"100ms","2":"200ms","3":"300ms","4":"500ms"},
 # Krzywe ruchu mają jedno źródło i jest nim rozdział 5.4, nie ta lista.
 # Wcześniej były tu wpisane osobno i „wejścia” znaczyło co innego niż w rozdziale
 # o ruchu: tu odbicie ze sprężyną, tam miękkie dojście. Ta sama nazwa, dwa ruchy.
 "krzywa": _krzywe_ruchu(),
 "apla":{"marka":"#2D6B4814","akcent":"#AE8A3824","blad":"#C4392A1A","informacja":"#3D8B6614"},
}
semantyka = {
 "tlo-strony":"neutral.100","tlo-powierzchni":"neutral.0","tlo-powierzchni-2":"neutral.50","tlo-hero":"zielen.900",
 "tekst-podstawowy":"neutral.900","tekst-uzupelniajacy":"neutral.700","tekst-etykiety":"neutral.600","tekst-na-ciemnym":"neutral.100",
 "akcent-dzialanie":"zloto.500","akcent-dzialanie-hover":"zloto.400","akcent-dzialanie-tekst":"zloto.700",
 "akcent-tekst-na-jasnym":"zloto.800","akcent-tekst-na-ciemnym":"zloto.500",
 "marka":"zielen.600","marka-hover":"zielen.500","marka-mocna":"zielen.700",
 # najechanie na tekst musi ciemnieć, nie jaśnieć: zieleń 500 na kremie daje 3,66 : 1
 "marka-hover-tekst":"zielen.700",
 # sygnał błędu jako TEKST na własnej apli — czerwień 500 daje tam 4,08 : 1
 "stan-blad-tekst":"sygnal.blad-ciemny",
 "obramowanie-subtelne":"neutral.200","obramowanie-pola":"neutral.300","obramowanie-mocne":"neutral.400",
 "stan-powodzenie":"zielen.600","stan-blad":"sygnal.blad","stan-ostrzezenie":"zloto.500","stan-informacja":"zielen.500",
 "promien-pola":"promien.1","promien-przycisku":"promien.2","promien-karty":"promien.3","promien-okna":"promien.4",
 "tlo-marka-subtelne":"apla.marka","tlo-akcent-subtelne":"apla.akcent",
 "tlo-blad-subtelne":"apla.blad","tlo-informacja-subtelne":"apla.informacja",
}
komponent = {
 "przycisk-glowny-tlo":"akcent-dzialanie-tekst",      # #8C6F2D — biel na nim daje 4,74:1
   # najechanie ciemnieje: złoto 500 pod bielą dawało 3,23 : 1, złoto 800 daje 6,88 : 1
 "przycisk-glowny-tlo-hover":"akcent-tekst-na-jasnym",
 "przycisk-glowny-etykieta":"tlo-powierzchni",
 "przycisk-drugorzedny-obramowanie":"marka",
 "przycisk-drugorzedny-etykieta":"marka-mocna",
 "karta-tlo":"tlo-powierzchni","karta-obramowanie":"obramowanie-subtelne",
 "pole-obramowanie":"obramowanie-pola","pole-obramowanie-fokus":"marka-hover",
 "plakietka-tlo":"tlo-powierzchni-2","plakietka-etykieta":"tekst-podstawowy",
 "nadtytul-sekcji":"akcent-tekst-na-jasnym",          # naprawa poz. 5 rejestru
 "przycisk-ghost-etykieta-hover":"marka-hover-tekst",
 "plakietka-blad-etykieta":"stan-blad-tekst",
 "tabela-linia":"obramowanie-subtelne","modal-promien":"promien-okna",
}

def rozwiaz(sc):
    if "." in sc:
        a,b=sc.split("."); return prymityw[a][b]
    return rozwiaz(semantyka[sc]) if sc in semantyka else sc

linie=[":root{"]
linie.append("  /* warstwa 1 — prymitywy */")
for grupa,v in prymityw.items():
    for st,val in v.items():
        nazwa = f"--{grupa}-{st}" if st else f"--{grupa}"
        linie.append(f"  {nazwa}: {val};")
linie.append("")
linie.append("  /* warstwa 2 — semantyka */")
for n,src in semantyka.items():
    g,st=src.split(".")
    ref = f"--{g}-{st}" if st else f"--{g}"
    linie.append(f"  --{n}: var({ref});")
linie.append("")
linie.append("  /* warstwa 3 — komponenty */")
for n,src in komponent.items(): linie.append(f"  --{n}: var(--{src});")
linie.append("}")
css="\n".join(linie)
NAGLOWEK = ("/* PLIK WYTWORZONY — nie edytować ręcznie.\n"
            "   Źródło: tokeny/tokeny-warstwowe.py. Kopie tego pliku w innych katalogach\n"
            "   powstają tym samym przebiegiem; ręczna kopia cofnęła już raz poprawkę\n"
            "   tła przycisku po najechaniu, więc kopii się nie robi, tylko wytwarza. */\n")
open("tokeny.css","w",encoding="utf-8").write(NAGLOWEK+css+"\n")

# Miejsca, które potrzebują pliku tokenów obok siebie, bo są otwierane samodzielnie.
# Wytwarzamy je tu, żeby nie mogły się rozjechać.
import pathlib as _p
KOPIE = ["../makieta/tokeny.css", "../wynik/tokeny.css", "../prymitywy/podglad/tokeny.css"]
_here = _p.Path(__file__).parent
for _k in KOPIE:
    _cel = (_here / _k)
    if _cel.parent.is_dir():
        _cel.write_text(NAGLOWEK + css + "\n", encoding="utf-8")
json.dump({"prymityw":prymityw,"semantyka":semantyka,"komponent":komponent},
          open("tokeny.json","w",encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"tokeny.css — {len(linie)} linii, {css.count('--')} deklaracji")
print(f"warstwy: {sum(len(v) for v in prymityw.values())} prymitywow, {len(semantyka)} semantycznych, {len(komponent)} komponentowych")
print("kontrola rozwiazywania odwolan:")
for n in ["nadtytul-sekcji","przycisk-glowny-tlo","karta-obramowanie"]:
    print(f"  --{n} -> {rozwiaz(komponent[n])}")
