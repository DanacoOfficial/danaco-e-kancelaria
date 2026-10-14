# -*- coding: utf-8 -*-
"""Wielkości minimalne i pole ochronne wyliczone z geometrii znaku, nie przyjęte z góry."""
import json, pathlib
K = pathlib.Path(__file__).parent
G = json.loads((K / "geometria.json").read_text(encoding="utf-8"))
rama = next(e for e in G["elementy"] if e["co"] == "rama")
lit_e = next(e for e in G["elementy"] if e["co"] == "litera-e")
lit_k = next(e for e in G["elementy"] if e["co"] == "litera-k")

obrys = rama["obrys"]
# krawędź zewnętrzna obrysu
zew_x0 = rama["x"] - obrys / 2
zew_x1 = rama["x"] + rama["w"] + obrys / 2
SZER = zew_x1 - zew_x0                      # szerokość znaku liczona po obrysie

# margines wewnętrzny: od krawędzi zewnętrznej do skrajnej litery
marg_lewy = lit_e["x"] - zew_x0
marg_prawy = zew_x1 - (lit_k["x"] + lit_k["w"])

# oś pionowa i pozioma liter
lit_x0, lit_x1 = lit_e["x"], lit_k["x"] + lit_k["w"]
lit_y0 = min(lit_e["y"], lit_k["y"])
lit_y1 = max(lit_e["y"] + lit_e["h"], lit_k["y"] + lit_k["h"])
srodek_liter = ((lit_x0 + lit_x1) / 2, (lit_y0 + lit_y1) / 2)
srodek_ramy = (rama["x"] + rama["w"] / 2, rama["y"] + rama["h"] / 2)

# przewyższenie litery „e" nad linią podstawową „k"
podstawa_k = lit_k["y"] + lit_k["h"]
przewyzszenie = (lit_e["y"] + lit_e["h"]) - podstawa_k

udzial = lambda v: v / SZER          # udział wymiaru w szerokości znaku

def wielkosc_z_obrysu(min_obrys):
    return min_obrys / udzial(obrys)

def wielkosc_z_litery_e(min_e):
    return min_e / udzial(lit_e["h"])

W = {
 "szerokosc_znaku_w_jednostkach": round(SZER, 2),
 "obrys": obrys,
 "udzial_obrysu": round(udzial(obrys) * 100, 2),
 "udzial_litery_e": round(udzial(lit_e["h"]) * 100, 2),
 "udzial_litery_k": round(udzial(lit_k["h"]) * 100, 2),
 "margines_wewnetrzny": {"lewy": round(marg_lewy, 2), "prawy": round(marg_prawy, 2),
   "udzial": round(udzial(marg_lewy) * 100, 1)},
 "wysrodkowanie": {
   "srodek_liter": [round(srodek_liter[0], 2), round(srodek_liter[1], 2)],
   "srodek_ramy": [round(srodek_ramy[0], 2), round(srodek_ramy[1], 2)],
   "odchylka_x": round(abs(srodek_liter[0] - srodek_ramy[0]), 3),
   "odchylka_y": round(abs(srodek_liter[1] - srodek_ramy[1]), 3)},
 "przewyzszenie_litery_e": round(przewyzszenie, 2),
 "pole_ochronne": {
   "regula": "Pole ochronne równa się marginesowi wewnętrznemu znaku.",
   "jednostek": round(marg_lewy, 2),
   "udzial_szerokosci": round(udzial(marg_lewy) * 100, 1)},
}

def wiersz(nazwa, jedn, wielkosc, uwaga):
    return {"zastosowanie": nazwa, "jednostka": jedn, "wielkosc": round(wielkosc, 2),
            "obrys": round(wielkosc * udzial(obrys), 2),
            "litera_e": round(wielkosc * udzial(lit_e["h"]), 2), "uwaga": uwaga}

W["minima"] = [
 wiersz("Ekran — minimum bezwzględne", "px", wielkosc_z_obrysu(1.0),
        "Obrys schodzi do 1 px. Poniżej rama zanika przy zaokrągleniu do piksela."),
 wiersz("Ekran — minimum zalecane", "px", 32,
        "Obrys 1,4 px, litera „e” powyżej 9 px. Wielkość dla paska nawigacji."),
 wiersz("Ekran — ikona aplikacji", "px", 48, "Znak w polu dotykowym 48 px, bez kafla pod spodem."),
 wiersz("Druk offsetowy — minimum", "mm", wielkosc_z_litery_e(1.2),
        "Litera „e” schodzi do 1,2 mm — dolna granica czytelności w druku."),
 wiersz("Druk offsetowy — zalecane", "mm", 8, "Obrys 0,35 mm, bezpieczny przy każdym podłożu."),
 wiersz("Tłoczenie i grawer", "mm", 12, "Obrys 0,53 mm — minimum dla matrycy tłoczącej."),
 wiersz("Haft", "mm", 20, "Obrys 0,88 mm — poniżej tego ścieg zlewa ramę z literą."),
]

(K / "wymiary.json").write_text(json.dumps(W, ensure_ascii=False, indent=1), encoding="utf-8")
for k in ("szerokosc_znaku_w_jednostkach", "udzial_obrysu", "udzial_litery_e"):
    print(k, "=", W[k])
print("margines wewnętrzny:", W["margines_wewnetrzny"])
print("wyśrodkowanie:", W["wysrodkowanie"])
print("przewyższenie e:", W["przewyzszenie_litery_e"])
for m in W["minima"]:
    print(f'  {m["zastosowanie"]:34} {m["wielkosc"]:>6} {m["jednostka"]}  obrys {m["obrys"]}  e {m["litera_e"]}')
