#!/usr/bin/env python3
"""
Danaco LexAI Pro v8.2.1 — generowanie_docx.py
Generator dokumentów DOCX (mapa sprawy, karta kontrolna, pismo procesowe).
Wymaga: pip install python-docx

Użycie:
    python skrypty/generowanie_docx.py mapa   --input dane.json --output mapa.docx
    python skrypty/generowanie_docx.py karta   --input dane.json --output karta.docx
    python skrypty/generowanie_docx.py pismo   --input pismo.md  --output pismo.docx
"""

import argparse
import json
import re
import sys
from datetime import datetime
from pathlib import Path

try:
    from docx import Document
    from docx.shared import Pt, Cm, RGBColor, Inches
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.enum.table import WD_TABLE_ALIGNMENT
    from docx.oxml.ns import qn
except ImportError:
    print("❌ Brak biblioteki python-docx. Zainstaluj: pip install python-docx --break-system-packages")
    sys.exit(1)


# ─── PROFILE FORMATOWANIA ────────────────────────────────────────────────────

PROFIL_MAPA = {
    "czcionka": "Calibri",
    "rozmiar": Pt(9),
    "rozmiar_naglowek1": Pt(14),
    "rozmiar_naglowek2": Pt(11),
    "kolor_naglowek": RGBColor(0x1B, 0x36, 0x5D),
    "kolor_tabela_naglowek": RGBColor(0xD5, 0xE8, 0xF0),
    "kolor_tabela_wiersz": RGBColor(0xF2, 0xF7, 0xFA),
    "margines": Cm(1.5),
}

PROFIL_KARTA = {
    "czcionka": "Calibri",
    "rozmiar": Pt(9),
    "rozmiar_naglowek1": Pt(14),
    "rozmiar_naglowek2": Pt(11),
    "kolor_naglowek": RGBColor(0x1B, 0x36, 0x5D),
    "margines": Cm(1.5),
}

PROFIL_PISMO = {
    "czcionka": "Cambria",
    "rozmiar": Pt(11),
    "rozmiar_naglowek1": Pt(14),
    "rozmiar_naglowek2": Pt(12),
    "interlinia": Pt(15),  # 1.3 × 11pt
    "wciecie": Cm(1.25),
    "margines_gora": Cm(2.5),
    "margines_dol": Cm(2.0),
    "margines_lewy": Cm(3.0),
    "margines_prawy": Cm(2.0),
}


def ustaw_marginesy(doc, profil):
    """Ustawia marginesy dokumentu."""
    for section in doc.sections:
        m = profil.get("margines", Cm(2))
        section.top_margin = profil.get("margines_gora", m)
        section.bottom_margin = profil.get("margines_dol", m)
        section.left_margin = profil.get("margines_lewy", m)
        section.right_margin = profil.get("margines_prawy", m)


def dodaj_stopke(doc, tekst_stopki):
    """Dodaje stopkę z tekstem i numeracją stron."""
    for section in doc.sections:
        footer = section.footer
        p = footer.paragraphs[0] if footer.paragraphs else footer.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(tekst_stopki)
        run.font.size = Pt(7)
        run.font.color.rgb = RGBColor(0x99, 0x99, 0x99)


def dodaj_naglowek(doc, tekst, profil, poziom=1):
    """Dodaje nagłówek z formatowaniem."""
    p = doc.add_paragraph()
    run = p.add_run(tekst)
    run.font.name = profil["czcionka"]
    run.font.size = profil[f"rozmiar_naglowek{poziom}"]
    run.font.bold = True
    if "kolor_naglowek" in profil:
        run.font.color.rgb = profil["kolor_naglowek"]
    p.space_before = Pt(12)
    p.space_after = Pt(6)
    return p


def dodaj_akapit(doc, tekst, profil, wciecie=False):
    """Dodaje akapit z formatowaniem."""
    p = doc.add_paragraph()
    run = p.add_run(tekst)
    run.font.name = profil["czcionka"]
    run.font.size = profil["rozmiar"]
    if wciecie and "wciecie" in profil:
        p.paragraph_format.first_line_indent = profil["wciecie"]
    if "interlinia" in profil:
        p.paragraph_format.line_spacing = profil["interlinia"]
    return p


def dodaj_tabele(doc, naglowki, wiersze, profil):
    """Dodaje tabelę z formatowaniem."""
    table = doc.add_table(rows=1 + len(wiersze), cols=len(naglowki))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    # Nagłówki
    for i, nag in enumerate(naglowki):
        cell = table.rows[0].cells[i]
        cell.text = nag
        for p in cell.paragraphs:
            for run in p.runs:
                run.font.name = profil["czcionka"]
                run.font.size = profil["rozmiar"]
                run.font.bold = True

    # Wiersze
    for r, wiersz in enumerate(wiersze):
        for c, wartosc in enumerate(wiersz):
            cell = table.rows[r + 1].cells[c]
            cell.text = str(wartosc) if wartosc else ""
            for p in cell.paragraphs:
                for run in p.runs:
                    run.font.name = profil["czcionka"]
                    run.font.size = profil["rozmiar"]

    return table


# ─── GENEROWANIE MAPY SPRAWY ─────────────────────────────────────────────────

def generuj_mape(dane: dict, sciezka_wyjscia: str):
    """Generuje mapę sprawy jako DOCX."""
    doc = Document()
    profil = PROFIL_MAPA
    ustaw_marginesy(doc, profil)
    dodaj_stopke(doc, f"Danaco LexAI Pro v8.2.1 | {datetime.now().strftime('%Y-%m-%d')}")

    # Tytuł
    dodaj_naglowek(doc, "MAPA SPRAWY", profil, 1)
    nag = dane.get("naglowek_sprawy", {})
    dodaj_akapit(doc, f"Sygnatura: {nag.get('sygnatura', 'NIEUSTALONE')}", profil)
    dodaj_akapit(doc, f"Reżim: {dane.get('rezim', 'NIEUSTALONE')}", profil)
    dodaj_akapit(doc, f"Wersja mapy: v{dane.get('mapa_sprawy_wersja', 0)}", profil)
    dodaj_akapit(doc, f"Data: {datetime.now().strftime('%Y-%m-%d %H:%M')}", profil)

    # Dokumenty
    docs = dane.get("dokumenty", [])
    if docs:
        dodaj_naglowek(doc, "Wykaz dokumentów i tabela pokrycia", profil, 2)
        naglowki = ["Nazwa", "Rodzaj", "Data", "Status", "Odczyt"]
        wiersze = [[d.get("nazwa", ""), d.get("rodzaj", ""), d.get("data", ""),
                     d.get("status", ""), d.get("tryb_odczytu", "")] for d in docs]
        dodaj_tabele(doc, naglowki, wiersze, profil)

    # Fakty
    fakty = dane.get("fakty", [])
    if fakty:
        dodaj_naglowek(doc, "Fakty i okoliczności", profil, 2)
        naglowki = ["Fakt", "Status", "Dowód pro", "Dowód contra", "Waga"]
        wiersze = [[f.get("fakt", ""), f.get("status", ""), f.get("dowod_pro", ""),
                     f.get("dowod_contra", ""), f.get("waga", "")] for f in fakty]
        dodaj_tabele(doc, naglowki, wiersze, profil)

    # Argumenty
    args = dane.get("rejestr_argumentow", [])
    if args:
        dodaj_naglowek(doc, "Rejestr argumentów", profil, 2)
        naglowki = ["ID", "Treść", "Siła", "Funkcja", "Do pisma"]
        wiersze = [[a.get("id", ""), a.get("tresc", "")[:80], a.get("sila", ""),
                     a.get("funkcja", ""), a.get("do_pisma", "")] for a in args]
        dodaj_tabele(doc, naglowki, wiersze, profil)

    # Strategia
    rek = dane.get("rekomendacja_strategiczna")
    if rek:
        dodaj_naglowek(doc, "Strategia rekomendowana", profil, 2)
        dodaj_akapit(doc, rek, profil)

    doc.save(sciezka_wyjscia)
    print(f"✅ Mapa sprawy: {sciezka_wyjscia}")


# ─── GENEROWANIE KARTY KONTROLNEJ ────────────────────────────────────────────

def generuj_karte(dane: dict, sciezka_wyjscia: str):
    """Generuje kartę kontrolną jako DOCX."""
    doc = Document()
    profil = PROFIL_KARTA
    ustaw_marginesy(doc, profil)
    dodaj_stopke(doc, f"Danaco LexAI Pro v8.2.1 | {datetime.now().strftime('%Y-%m-%d')}")

    dodaj_naglowek(doc, "KARTA KONTROLNA TECZKI", profil, 1)
    nag = dane.get("naglowek_sprawy", {})
    dodaj_akapit(doc, f"Sygnatura: {nag.get('sygnatura', '')}", profil)
    dodaj_akapit(doc, f"Sąd: {nag.get('sad', '')}", profil)

    # Wykaz dokumentów
    docs = dane.get("dokumenty", [])
    if docs:
        dodaj_naglowek(doc, "Wykaz dokumentów teczki", profil, 2)
        naglowki = ["L.p.", "Nazwa dokumentu", "Nadawca", "Data pisma", "Data wpływu", "Uwagi"]
        wiersze = []
        for i, d in enumerate(docs, 1):
            wiersze.append([str(i), d.get("nazwa", ""), d.get("strona", ""),
                            d.get("data", ""), "", ""])
        dodaj_tabele(doc, naglowki, wiersze, profil)

    # Zarządzenie
    dodaj_naglowek(doc, "Zarządzenie wewnętrzne", profil, 2)
    dodaj_akapit(doc, f"Data zarządzenia: {datetime.now().strftime('%Y-%m-%d')}", profil)
    dodaj_akapit(doc, f"Następny krok: {dane.get('nastepny_krok', '[DO UZUPEŁNIENIA]')}", profil)

    doc.save(sciezka_wyjscia)
    print(f"✅ Karta kontrolna: {sciezka_wyjscia}")


# ─── GENEROWANIE PISMA ───────────────────────────────────────────────────────

def generuj_pismo(tekst: str, sciezka_wyjscia: str):
    """Generuje pismo procesowe jako DOCX z formatowaniem."""
    doc = Document()
    profil = PROFIL_PISMO
    ustaw_marginesy(doc, profil)
    dodaj_stopke(doc, f"Danaco LexAI Pro v8.2.1")

    # Parsuj tekst — dziel na akapity
    akapity = tekst.strip().split("\n\n")
    for akapit in akapity:
        akapit = akapit.strip()
        if not akapit:
            continue

        # Nagłówki (linie zaczynające się od #)
        if akapit.startswith("# "):
            dodaj_naglowek(doc, akapit.lstrip("# "), profil, 1)
        elif akapit.startswith("## "):
            dodaj_naglowek(doc, akapit.lstrip("# "), profil, 2)
        else:
            # Zwykły akapit — justify, wcięcie
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

            # Obsługa kursywy i pogrubienia
            czesci = re.split(r'(\*\*[^*]+\*\*|\*[^*]+\*)', akapit)
            for czesc in czesci:
                if czesc.startswith("**") and czesc.endswith("**"):
                    run = p.add_run(czesc[2:-2])
                    run.font.bold = True
                elif czesc.startswith("*") and czesc.endswith("*"):
                    run = p.add_run(czesc[1:-1])
                    run.font.italic = True
                else:
                    run = p.add_run(czesc)

                run.font.name = profil["czcionka"]
                run.font.size = profil["rozmiar"]

            p.paragraph_format.first_line_indent = profil.get("wciecie")
            if "interlinia" in profil:
                p.paragraph_format.line_spacing = profil["interlinia"]

    doc.save(sciezka_wyjscia)
    print(f"✅ Pismo procesowe: {sciezka_wyjscia}")


# ─── CLI ──────────────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Danaco LexAI Pro v8.2.1 — generator DOCX")
    parser.add_argument("typ", choices=["mapa", "karta", "pismo"],
                        help="Typ dokumentu do wygenerowania")
    parser.add_argument("--input", required=True, help="Plik wejściowy (JSON lub MD)")
    parser.add_argument("--output", required=True, help="Ścieżka pliku wyjściowego DOCX")

    args = parser.parse_args()

    if args.typ in ("mapa", "karta"):
        with open(args.input, "r", encoding="utf-8") as f:
            dane = json.load(f)
        if args.typ == "mapa":
            generuj_mape(dane, args.output)
        else:
            generuj_karte(dane, args.output)
    elif args.typ == "pismo":
        tekst = Path(args.input).read_text(encoding="utf-8")
        generuj_pismo(tekst, args.output)


if __name__ == "__main__":
    main()
