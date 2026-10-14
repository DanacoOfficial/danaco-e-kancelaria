# -*- coding: utf-8 -*-
"""Generator kreacji display. Jedno zrodlo danych -> komplet formatow w dwoch wariantach barwnych.
   Kompozycja jest jedna; zmienia sie kadr i stopnie pisma, nie projekt."""
import json, math, pathlib

D = json.load(open('dane.json', encoding='utf-8'))
OUT = pathlib.Path('out'); OUT.mkdir(exist_ok=True)

from znak import sygnet as _sygnet

def SYGNET_(rozmiar_px, ciemne):
    """Znak bez kafla — decyzja właściciela marki z 3 września 2026."""
    return _sygnet(None, "ciemne" if ciemne else "jasne",
                   styl=f"width:calc(var(--s) * {rozmiar_px}px);height:calc(var(--s) * {rozmiar_px}px);flex:none")

def paleta(ciemny):
    if ciemny:
        return dict(tlo="#0C1F14", tekst="#F3F1EB", akcent="#AE8A38", uzup="rgba(243,241,235,.72)",
                    btn="#AE8A38", btn_tekst="#FFFFFF", ramka="rgba(174,138,56,.45)")
    return dict(tlo="#F3F1EB", tekst="#0C1F14", akcent="#6E5724", uzup="#4A5C52",
                btn="#8C6F2D", btn_tekst="#FFFFFF", ramka="#AE8A38")

def uklad(w, h):
    """Cztery warianty kadru wyprowadzone z proporcji — nie z listy wyjatkow."""
    r = w / h
    if r >= 6:      return "pasek"        # 728x90, 970x90, 320x50
    if r >= 2.2:    return "billboard"    # 970x250, 320x100
    if r >= 0.85:   return "prostokat"    # 300x250, 336x280, 250x250, 1080x1080
    return "pion"                          # 300x600, 160x600

def skala(w, h, u):
    """Stopien pisma wyprowadzony z wymiaru, ktory w danym kadrze ogranicza kompozycje."""
    if u == "pasek":     s = h / 38          # o wysokosci paska decyduje wysokosc
    elif u == "billboard": s = h / 78
    elif u == "pion":    s = w / 132         # o kolumnie decyduje szerokosc
    else:                s = min(w, h) / 150
    return max(0.6, min(3.4, s))

def kreacja(f, k, ciemny):
    w, h, p, u = f["w"], f["h"], paleta(ciemny), uklad(f["w"], f["h"])
    s = skala(w, h, u)
    marg = max(10, round(min(w, h) * 0.062))
    naglowek = "<br>".join(k["naglowek"]) if u in ("prostokat", "pion") else " ".join(k["krotki"])
    st_nag = f"calc(var(--s) * {round(21 * s, 2)}px)"
    st_pod = f"calc(var(--s) * {round(9.4 * s, 2)}px)"
    st_btn = f"calc(var(--s) * {round(9.4 * s, 2)}px)"
    syg = round(max(16, 26 * s))
    pokaz_pod = u == "pion" or (u == "prostokat" and h >= 200) or (u == "billboard" and h >= 200)
    pokaz_desk = u == "pion" or (u == "prostokat" and h >= 250)
    # licznik: liczba dni jest w tej kampanii obrazem, nie ozdoba — wypelnia kadry wysokie
    licznik = ""
    if u == "pion" or (u == "prostokat" and h >= 500) or (u == "billboard" and h >= 200):
        licznik = (f'<div class="licznik" style="font-size:calc(var(--s) * {round(72*s,2)}px);color:{p["akcent"]}">'
                   f'{k["liczba"]}<i style="font-size:calc(var(--s) * {round(15*s,2)}px);color:{p["uzup"]}">{k["jednostka"]}</i></div>')
    kier = "row" if u in ("pasek", "billboard") else "column"
    wyr = "center" if u in ("pasek", "billboard") else "flex-start"
    return f"""<div class="k {u}" style="width:{w}px;height:{h}px;background:{p['tlo']};color:{p['tekst']};
padding:{marg}px;flex-direction:{kier};align-items:{wyr};--s:1;--akcent:{p['akcent']};--uzup:{p['uzup']}">
  <div class="tresc">
    <div class="nag" style="font-size:{st_nag}">{naglowek}</div>
    {f'<div class="pod" style="font-size:{st_pod}">{k["podtytul"]}</div>' if pokaz_pod else ''}
  </div>
  {licznik}
  <div class="dol">
    <div class="btn" style="background:{p['btn']};color:{p['btn_tekst']};font-size:{st_btn}">{k['wezwanie']}</div>
    <div class="znak" style="font-size:calc(var(--s) * {round(9.6*s,2)}px)">
      {SYGNET_(syg, ciemny)}
      <span>{D['marka']['nazwa']}<b style="color:{p['akcent']}">{D['marka']['koncowka']}</b>
      {f'<i style="font-size:calc(var(--s) * {round(5.6*s,2)}px);color:{p["uzup"]}">{D["marka"]["deskryptor"]}</i>' if pokaz_desk else ''}</span>
    </div>
  </div>
</div>"""

DOPASUJ = """<script>
// Dopasowanie maszynowe: mnoznik --s schodzi, dopoki tresc nie zmiesci sie w kadrze.
// Zastepuje reczne dobieranie stopni dla kazdego formatu z osobna.
function dopasuj(){
  document.querySelectorAll('.k').forEach(function(k){
    var s = 1;
    k.style.setProperty('--s', s);
    // przepelnienie kafla ORAZ obciecie pojedynczego wiersza (nowrap chowa nadmiar bez zmiany scrollWidth kafla)
    function nieMiesciSie(){
      if (k.scrollHeight > k.clientHeight + 1 || k.scrollWidth > k.clientWidth + 1) return true;
      var el = k.querySelectorAll('.nag, .pod, .btn, .licznik');
      for (var j = 0; j < el.length; j++) if (el[j].scrollWidth > el[j].clientWidth + 1) return true;
      return false;
    }
    for (var i = 0; i < 90 && nieMiesciSie(); i++) {
      s *= 0.96; k.style.setProperty('--s', s.toFixed(4));
    }
    k.dataset.mnoznik = s.toFixed(2);
  });
}
if (document.fonts && document.fonts.ready) { document.fonts.ready.then(dopasuj); } else { window.addEventListener('load', dopasuj); }
</script>"""

STYL = """
*{box-sizing:border-box;margin:0}
body{background:#DEDACE;font-family:"Plus Jakarta Sans",system-ui,sans-serif;padding:24px;
     display:flex;flex-wrap:wrap;gap:22px;align-items:flex-start}
.owij{display:flex;flex-direction:column;gap:6px}
.etyk{font-family:"JetBrains Mono",monospace;font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:#5F7168}
.k{display:flex;justify-content:space-between;overflow:hidden;position:relative}
.k .tresc{min-width:0}
.k .nag{font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;line-height:1.02;letter-spacing:-.015em;text-wrap:balance}
.k .pod{margin-top:.55em;line-height:1.35;color:var(--uzup);max-width:34ch}
.k .dol{display:flex;flex-direction:column;gap:.7em;align-items:flex-start;flex-shrink:0}
.k.pasek .dol,.k.billboard .dol{flex-direction:row;align-items:center;gap:1.1em}
.k .btn{padding:.62em 1.05em;font-weight:600;line-height:1;white-space:nowrap;border-radius:4px}
.k .znak{display:flex;align-items:center;gap:.6em;font-family:"Cormorant Garamond",Georgia,serif;line-height:1.1}
.k .znak span{display:flex;flex-direction:column}
.k .znak i{font-style:normal;font-family:"Plus Jakarta Sans",sans-serif;letter-spacing:.1em;text-transform:uppercase;margin-top:.35em}
.k.pasek .nag,.k.billboard .nag{white-space:nowrap}
.k.pion .licznik{margin-top:auto;margin-bottom:auto}
.k.pion{justify-content:space-between}
.k.prostokat{justify-content:space-between}
.k .licznik{font-family:"Cormorant Garamond",Georgia,serif;font-weight:300;line-height:.9;
  letter-spacing:-.04em;display:flex;align-items:baseline;gap:.18em;margin:.1em 0}
.k .licznik i{font-style:normal;font-family:"Plus Jakarta Sans",sans-serif;font-weight:600;
  letter-spacing:.12em;text-transform:uppercase}
.k.billboard .licznik{margin:0 auto}
"""

def arkusz(klucz, ciemny):
    k = next(x for x in D["kampania"] if x["klucz"] == klucz)
    kafle = "\n".join(
        f'<div class="owij"><div class="etyk">{f["n"]}</div>{kreacja(f,k,ciemny)}</div>'
        for f in D["formaty"] if f["w"] <= 1000)
    return ('<!doctype html><html lang="pl"><head><meta charset="utf-8">'
            '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
            'family=Cormorant+Garamond:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;600;700'
            '&family=JetBrains+Mono:wght@400;500&display=swap">'
            f'<style>{STYL}</style></head><body>{kafle}{DOPASUJ}</body></html>')

liczba = 0
for k in D["kampania"]:
    for ciemny, nazwa in ((True, "ciemne"), (False, "jasne")):
        p = OUT / f'arkusz-{k["klucz"]}-{nazwa}.html'
        p.write_text(arkusz(k["klucz"], ciemny), encoding="utf-8")
        liczba += 1
formaty = len([f for f in D["formaty"] if f["w"] <= 1000])
print(f'arkuszy: {liczba} · formatow na arkusz: {formaty} · kreacji lacznie: {liczba*formaty}')
print('warianty kadru:', sorted({uklad(f["w"], f["h"]) for f in D["formaty"]}))
