# -*- coding: utf-8 -*-
"""Pomiar najwęższych prześwitów w znaku.

Po co: w druku jednobarwnym i w tłoczeniu o czytelności decyduje nie grubość kreski,
tylko najwęższy prześwit między kreskami. Farba rozlewa się, a matryca tłocząca ma
promień krawędzi — oba zjawiska zamykają wąskie prześwity, zanim zniknie kreska.
Mierzymy je na rastrze o wysokiej rozdzielczości, żeby nie zgadywać.
"""
import subprocess, sys, pathlib, json
from PIL import Image
import numpy as np

K = pathlib.Path(__file__).parent
ROZ = 2000                      # rozdzielczość pomiaru
JEDN = 56                       # bok pola rysunku znaku w jednostkach (viewBox 4 4 56 56)


def rasteruj(sciezka_svg, wyjscie, rozmiar=ROZ):
    """Rasteryzacja przeglądarką — tym samym silnikiem, który rysuje znak na ekranie."""
    skrypt = K / "_raster.cjs"
    skrypt.write_text(f"""
const {{ chromium }} = require('playwright');
const fs = require('fs');
(async () => {{
  const svg = fs.readFileSync({json.dumps(str(sciezka_svg))}, 'utf8')
    .replace(/\\swidth="\\d+"\\sheight="\\d+"/, '');
  const b = await chromium.launch();
  const c = await b.newContext({{ viewport: {{ width: {rozmiar}, height: {rozmiar} }} }});
  const p = await c.newPage();
  await p.setContent(`<style>html,body{{margin:0;background:#fff}}
    svg{{display:block;width:{rozmiar}px;height:{rozmiar}px}}</style>` + svg);
  await p.screenshot({{ path: {json.dumps(str(wyjscie))} }});
  await b.close();
}})();
""", encoding="utf-8")
    subprocess.run([ "node", str(skrypt) ], check=True, cwd=K)
    skrypt.unlink()


def przeswity(plik):
    """Najwęższy prześwit między kreskami — mierzony transformatą odległości.

    Metoda: dla każdego piksela niezadrukowanego liczymy odległość do najbliższej
    farby. Największa taka odległość w danym kanale to jego połowa szerokości.
    Bierzemy najmniejszy z lokalnych szczytów wewnątrz obrysu — to jest prześwit,
    który zamknie się pierwszy przy rozlaniu farby.

    Wcześniejsza wersja liczyła serie białych pikseli w wierszach i dawała 1 piksel,
    bo łapała pojedyncze jaśniejsze piksele wygładzonej krawędzi. Transformata
    odległości jest na to odporna."""
    from scipy import ndimage
    a = np.asarray(Image.open(plik).convert("L"))
    farba = a < 96                      # próg z zapasem na wygładzanie krawędzi
    if not farba.any():
        return None
    ys, xs = np.where(farba)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    wycinek = farba[y0:y1 + 1, x0:x1 + 1]
    px_na_jednostke = (x1 - x0 + 1) / 50.2

    # odległość od farby wewnątrz pola znaku
    odl = ndimage.distance_transform_edt(~wycinek)
    # grzbiety kanałów: piksele będące lokalnym maksimum odległości
    maks = ndimage.maximum_filter(odl, size=3)
    grzbiet = (odl == maks) & (odl > 1.5)
    wartosci = odl[grzbiet]
    if not len(wartosci):
        return None
    # kanał wewnętrzny: pomijamy tło poza znakiem, biorąc tylko piksele otoczone farbą
    wypelnione = ndimage.binary_fill_holes(wycinek)
    wewnatrz = grzbiet & wypelnione
    wew = odl[wewnatrz]
    najwezszy = float(wew.min()) * 2 if len(wew) else None
    # położenie najwęższego kanału — do zaznaczenia na rysunku w rozdziale
    if len(wew):
        maska = wewnatrz & (odl <= wew.min() + 0.01)
        yy, xx = np.where(maska)
        polozenie = {"x_j": round(float(xx.mean()) / px_na_jednostke + 6.9, 2),
                     "y_j": round(float(yy.mean()) / px_na_jednostke + 6.9, 2)}
    else:
        polozenie = None
    return {
        "polozenie_najwezszego": polozenie,
        "obraz_px": int(max(y1 - y0, x1 - x0) + 1),
        "px_na_jednostke": round(px_na_jednostke, 2),
        "kanalow_wewnetrznych": int(wewnatrz.sum()),
        "najwezszy_przeswit_px": round(najwezszy, 1) if najwezszy else None,
        "najwezszy_przeswit_j": round(najwezszy / px_na_jednostke, 3) if najwezszy else None,
        "mediana_przeswitu_j": round(float(np.median(wew)) * 2 / px_na_jednostke, 3) if len(wew) else None,
        "udzial_farby": round(float(wycinek.mean()) * 100, 1),
        "grubosc_obrysu_j": 2.2,
    }


if __name__ == "__main__":
    zrodlo = K.parent / "znak-bez-kafla-mono-czarny.svg"
    raster = K / "_pomiar.png"
    rasteruj(zrodlo, raster)
    w = przeswity(raster)
    raster.unlink()
    # przeliczenie na milimetry dla wielkości druku
    w["w_milimetrach"] = {}
    for mm in (4.19, 8, 12, 20):
        w["w_milimetrach"][f"{mm} mm"] = {
            "najwezszy_przeswit_mm": round(w["najwezszy_przeswit_j"] / 50.2 * mm, 3),
            "obrys_mm": round(w["grubosc_obrysu_j"] / 50.2 * mm, 3),
        }
    (K / "przeswity.json").write_text(json.dumps(w, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(w, ensure_ascii=False, indent=1))
