# -*- coding: utf-8 -*-
"""Stan rozdziałów liczony z dysku, nie deklarowany w tabeli.
Dla każdego rozdziału sprawdzamy, co realnie istnieje w katalogu roboczym."""
import json, pathlib

K = pathlib.Path(__file__).parent
ROB = K.parent
S = json.loads((K / "spis.json").read_text(encoding="utf-8"))

def zbadaj(kat):
    if not kat:
        return {"istnieje": False}
    p = ROB / kat
    if not p.is_dir():
        return {"istnieje": False}
    pliki = [f for f in p.rglob("*") if f.is_file() and "__pycache__" not in f.parts]
    def ile(*rozsz):
        return sum(1 for f in pliki if f.suffix in rozsz)
    bajty = sum(f.stat().st_size for f in pliki)
    return {
        "istnieje": True,
        "plikow": len(pliki),
        "kilobajtow": round(bajty / 1024),
        "dokumentow": ile(".html"),
        "danych": ile(".json"),
        "skryptow": ile(".py", ".cjs", ".js"),
        "grafik": ile(".svg", ".png"),
        "wydrukow": ile(".pdf"),
        "komponentow": ile(".tsx", ".ts"),
        # Rozdział jest objęty kontrolą, jeśli ma dokument (bierze go kontrola pakietu)
        # albo własny skrypt pomiarowy. Kopie sprawdz.cjs w każdym katalogu zostały
        # usunięte — jedna kontrola dla całego pakietu zastąpiła jedenaście kopii.
        "ma_kontrole": ile(".html") > 0 or any(
            f.name.startswith(("walidator", "kontrola", "audyt", "zmierz", "sprawdz"))
            for f in pliki),
        "ma_zrodlo_danych": ile(".json") > 0,
        "ma_skrypt": ile(".py", ".cjs", ".js") > 0,
    }

kat_zbadane = {}
for t in S["tomy"]:
    for r in t["rozdzialy"]:
        k = r["katalog"]
        if k and k not in kat_zbadane:
            kat_zbadane[k] = zbadaj(k)
        r["dowod"] = kat_zbadane.get(k, {"istnieje": False})

# podsumowanie
wsz = [r for t in S["tomy"] for r in t["rozdzialy"]]
S["podsumowanie"] = {
    "tomow": len(S["tomy"]),
    "rozdzialow": len(wsz),
    "ze_szkicem": sum(1 for r in wsz if r["dowod"]["istnieje"]),
    "bez_szkicu": sum(1 for r in wsz if not r["dowod"]["istnieje"]),
    "z_kontrola": sum(1 for r in wsz if r["dowod"].get("ma_kontrole")),
    "ze_zrodlem_danych": sum(1 for r in wsz if r["dowod"].get("ma_zrodlo_danych")),
    "decyzji_wlasciciela": sum(1 for r in wsz if r["stan"] == "decyzja właściciela"),
    "katalogow": len(kat_zbadane),
    "plikow_lacznie": sum(v["plikow"] for v in kat_zbadane.values() if v["istnieje"]),
    "megabajtow": round(sum(v["kilobajtow"] for v in kat_zbadane.values() if v["istnieje"]) / 1024, 1),
}
(K / "stan.json").write_text(json.dumps(S, ensure_ascii=False, indent=1), encoding="utf-8")
print(json.dumps(S["podsumowanie"], ensure_ascii=False, indent=1))
