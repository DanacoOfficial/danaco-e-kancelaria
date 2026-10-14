# -*- coding: utf-8 -*-
"""Wytwarza podpis poczty elektronicznej: postać HTML i postać tekstową.

Jedyne miejsce w pakiecie, w którym styl wpisany wprost jest poprawny — programy
pocztowe usuwają arkusze zewnętrzne i znacznik style. Układ buduje tabela, bo
Outlook na Windows składa wiadomość silnikiem Worda, który nie zna siatki.
"""
import html, pathlib, json

K = pathlib.Path(__file__).parent
e = html.escape

BARWY = {"atrament": "#0C1F14", "tekst2": "#4A5C52", "tekst3": "#5F7168",
         "zielen700": "#1A4D2E", "zloto700": "#8C6F2D", "linia": "#E8E5DD"}
KROJ = "'Plus Jakarta Sans', -apple-system, 'Segoe UI', Arial, sans-serif"

OSOBA = {
    "imie": "Anna Zielińska",
    "funkcja": "Zespół komunikacji",
    "poczta": "support@e-kancelaria.app",
    "telefon": "+48 22 000 00 00",
    "serwis": "e-kancelaria.app",
}
KLAUZULA = ("Wiadomość może zawierać informacje poufne. Jeśli nie jesteś jej adresatem, "
            "poinformuj nadawcę i usuń wiadomość.")
ZNAK_SZER, ZNAK_WYS = 148, 26


def wiersz(tresc, stopien, waga, barwa, gora=0):
    return (f'<tr><td style="padding:{gora}px 0 0 0;font-family:{KROJ};'
            f'font-size:{stopien}px;line-height:{round(stopien * 1.45)}px;'
            f'font-weight:{waga};color:{BARWY[barwa]};">{tresc}</td></tr>')


def html_podpisu(osoba=OSOBA, obraz="ek-podpis-jasne-2x.png"):
    poczta = (f'<a href="mailto:{e(osoba["poczta"])}" style="color:{BARWY["zielen700"]};'
              f'text-decoration:none;">{e(osoba["poczta"])}</a>')
    telefon = (f'<a href="tel:{osoba["telefon"].replace(" ", "")}" '
               f'style="color:{BARWY["tekst2"]};text-decoration:none;">{e(osoba["telefon"])}</a>')
    serwis = (f'<a href="https://{e(osoba["serwis"])}" style="color:{BARWY["zloto700"]};'
              f'text-decoration:none;font-weight:500;">{e(osoba["serwis"])}</a>')
    return f"""<table role="presentation" cellpadding="0" cellspacing="0" border="0"
  style="border-collapse:collapse;">
  <tr><td style="padding:0 0 12px 0;">
    <!-- znak na białym polu z marginesem: przetrwa odwracanie barw w trybie ciemnym -->
    <img src="{obraz}" width="{ZNAK_SZER}" height="{ZNAK_WYS}"
      alt="e-kancelaria.app"
      style="display:block;width:{ZNAK_SZER}px;height:{ZNAK_WYS}px;border:0;
             background:#FFFFFF;padding:6px 8px;">
  </td></tr>
  <tr><td style="padding:0 0 10px 0;border-top:1px solid {BARWY['linia']};"></td></tr>
  <tr><td>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"
      style="border-collapse:collapse;">
      {wiersz(e(osoba["imie"]), 15, 600, "atrament")}
      {wiersz(e(osoba["funkcja"]), 13, 400, "tekst2", 2)}
      {wiersz(poczta, 13, 400, "zielen700", 8)}
      {wiersz(telefon, 13, 400, "tekst2", 2)}
      {wiersz(serwis, 13, 500, "zloto700", 8)}
    </table>
  </td></tr>
  <tr><td style="padding:14px 0 0 0;font-family:{KROJ};font-size:11px;line-height:16px;
    color:{BARWY['tekst3']};max-width:420px;">{e(KLAUZULA)}</td></tr>
</table>"""


def tekst_podpisu(osoba=OSOBA):
    return "\n".join([
        "--",
        osoba["imie"],
        osoba["funkcja"],
        osoba["poczta"],
        osoba["telefon"],
        osoba["serwis"],
        "",
        KLAUZULA,
    ])


if __name__ == "__main__":
    (K / "pliki").mkdir(exist_ok=True)
    (K / "pliki" / "podpis-poczty.html").write_text(html_podpisu(), encoding="utf-8")
    (K / "pliki" / "podpis-poczty.txt").write_text(tekst_podpisu() + "\n", encoding="utf-8")
    h = html_podpisu()
    print(f"podpis HTML {len(h)} znaków · wierszy tabeli {h.count('<tr>')} · "
          f"deklaracji stylu {h.count('style=')}")
