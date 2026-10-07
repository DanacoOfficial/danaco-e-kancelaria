"""
Danaco Docx MCP — silnik generujący pismo procesowe wg szablonu.

Podejście: template-based. Otwieramy szablon `szablony/pismo_procesowe.docx`,
wypełniamy placeholdery `[xxx]`, dynamicznie dodajemy/usuwamy sekcje
(np. rozdziały uzasadnienia, załączniki), zapisujemy nowy DOCX.

Zachowuje pełne formatowanie Worda (Cambria, interlinia, justowanie, kapitaliki).
"""
from __future__ import annotations
import re
import shutil
from datetime import datetime
from pathlib import Path
from typing import Optional

from docx import Document
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

from . import config
from .operator_config import load_operator


# ═══ POLSKIE NAZWY MIESIĘCY ══════════════════════════════════════════════
MIESIACE_PL = [
    "stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca",
    "lipca", "sierpnia", "września", "października", "listopada", "grudnia",
]


def format_data_polska(data_iso: str) -> str:
    """2026-04-24 → '24 kwietnia 2026'"""
    try:
        dt = datetime.fromisoformat(data_iso)
        return f"{dt.day} {MIESIACE_PL[dt.month-1]} {dt.year}"
    except Exception:
        return data_iso


# ═══ PODMIANA TEKSTU W AKAPICIE (zachowanie formatowania) ═════════════════

def _replace_in_paragraph(para, mapping: dict[str, str]):
    """
    Wstawia wartości z mapping w miejsce placeholderów [xxx] w akapicie.
    Zachowuje formatowanie, bo operuje na tekście runs w całości łączonym.

    Gdy placeholder jest podzielony między runs (częste w Wordzie), łączymy
    tekst całego akapitu, podmieniamy, a potem zastępujemy zawartość
    pierwszego runa i czyścimy pozostałe (zachowując jego formatowanie).
    """
    if not para.runs:
        return

    # Sprawdź czy jakikolwiek placeholder występuje
    full_text = "".join(r.text for r in para.runs)
    if not any(f"[{k}]" in full_text for k in mapping):
        return

    new_text = full_text
    for placeholder, value in mapping.items():
        new_text = new_text.replace(f"[{placeholder}]", str(value))

    # Zastąp tekst pierwszego runa, wyczyść pozostałe (zachowaj ich formatowanie)
    para.runs[0].text = new_text
    for r in para.runs[1:]:
        r.text = ""


def _replace_in_document(doc: Document, mapping: dict[str, str]):
    """Podmiana placeholderów w całym dokumencie (akapity + tabele)."""
    for p in doc.paragraphs:
        _replace_in_paragraph(p, mapping)
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    _replace_in_paragraph(p, mapping)


# ═══ MANIPULACJA SEKCJAMI ═════════════════════════════════════════════════

def _znajdz_akapit_po_tekscie(doc: Document, wzorzec: str) -> Optional[int]:
    """Zwraca indeks akapitu zawierającego wzorzec (lub None)."""
    for i, p in enumerate(doc.paragraphs):
        if wzorzec in p.text:
            return i
    return None


def _usun_akapit(para):
    """Usuwa akapit z dokumentu (przez manipulację XML)."""
    elem = para._element
    elem.getparent().remove(elem)


def _wstaw_akapit_po(doc: Document, ref_idx: int, tekst: str,
                    bold: bool = False, align=None, size_pt: float = None) -> None:
    """Wstawia nowy akapit po podanym indeksie z podanym formatowaniem."""
    ref_para = doc.paragraphs[ref_idx]
    new_p = OxmlElement("w:p")
    ref_para._element.addnext(new_p)

    # Utwórz run z tekstem
    r = OxmlElement("w:r")
    new_p.append(r)
    t = OxmlElement("w:t")
    t.text = tekst
    t.set(qn("xml:space"), "preserve")
    r.append(t)

    # Formatowanie
    pPr = OxmlElement("w:pPr")
    new_p.insert(0, pPr)

    if align:
        jc = OxmlElement("w:jc")
        jc.set(qn("w:val"), align)
        pPr.append(jc)

    rPr = OxmlElement("w:rPr")
    r.insert(0, rPr)

    rFonts = OxmlElement("w:rFonts")
    rFonts.set(qn("w:ascii"), config.FONT_MAIN)
    rFonts.set(qn("w:hAnsi"), config.FONT_MAIN)
    rPr.append(rFonts)

    if size_pt:
        sz = OxmlElement("w:sz")
        sz.set(qn("w:val"), str(int(size_pt * 2)))  # half-points
        rPr.append(sz)

    if bold:
        b = OxmlElement("w:b")
        rPr.append(b)


# ═══ PUBLICZNE API GENERATORA ═════════════════════════════════════════════

def buduj_mapping(dane: dict) -> dict[str, str]:
    """
    Mapuje dane wejściowe sprawy na placeholdery w szablonie.

    Oczekiwana struktura `dane`:
    {
        "typ_pisma": "pozew" | "apelacja" | ...,
        "data": "2026-04-24",
        "sad": {
            "nazwa": "SĄD OKRĘGOWY W BIELSKU-BIAŁEJ",
            "wydzial": "WYDZIAŁ I CYWILNY",
            "adres_ulica": "Cieszyńska 10",
            "adres_miasto": "43-300 Bielsko-Biała"
        },
        "sygnatura": "I C 1059/25",
        "powod": {  # lub wnioskodawca/skarżący — rola z typu pisma
            "imie_nazwisko": "..." (opcjonalne, domyślnie operator),
            ...
        },
        "pozwany": {
            "imie_nazwisko": "JAN KOWALSKI",
            "adres": "ul. Główna 1",
            "kod_miasto": "00-001 Warszawa",
            "dane_identyfikacyjne": "PESEL 80010112345"
        },
        "tytul_pisma": "POZEW" (opcjonalnie — domyślnie z typu_pisma),
        "podtytul_pisma": "o zapłatę" (opcjonalnie),
        "wstep": "...",
        "podstawa_prawna": "...",
        "podstawa_faktyczna": "...",
        "petitum": "...",
        "wniosek_zabezpieczenie": "..." (opcjonalnie),
        "uzasadnienie": [
            {"tytul": "Okoliczności zawarcia umowy", "tresc": "..."},
            {"tytul": "Naruszenie art. 471 KC", "tresc": "..."},
            ...
        ],
        "konkluzja": "...",
        "zalaczniki": ["potwierdzenie opłaty", "pełnomocnictwo", ...]
    }
    """
    load_operator()  # walidacja dostępności konfiguracji operatora
    typ = dane.get("typ_pisma", "pozew")
    typ_def = config.TYPY_PISM.get(typ, config.TYPY_PISM["pozew"])

    data_iso = dane.get("data") or datetime.now().date().isoformat()
    data_pl = format_data_polska(data_iso)

    pozwana = dane.get("pozwany") or dane.get("pozwana", {})

    # ── R1: Role per reżim ──
    # docx_bridge.py przekazuje pole `role` = {'aktywna': 'OSKARŻYCIEL', 'pasywna': 'OSKARŻONY'}.
    # Jeśli go nie ma, fallback do typ_def['role'] (zachowanie przed-R1) lub
    # cywilnych domyślnych — chronimy zgodność wsteczną.
    role_per_rezim = dane.get("role") or {}
    typ_role = typ_def.get("role", {})
    naglowek_aktywnej = (role_per_rezim.get("aktywna")
                         or typ_role.get("wnoszący")
                         or "POWÓD")
    naglowek_pasywnej = (role_per_rezim.get("pasywna")
                         or typ_role.get("przeciwna")
                         or "POZWANY")

    # Uzasadnienie: lista rozdziałów
    uzasad = dane.get("uzasadnienie", [])
    rozdzialy = []
    for i, r in enumerate(uzasad, 1):
        tytul = r.get("tytul", f"Rozdział {i}")
        tresc = r.get("tresc", "")
        rozdzialy.append((i, tytul, tresc))

    mapping = {
        # Data i sygnatura
        "DD miesiąc RRRR": data_pl,
        "sygnatura": dane.get("sygnatura", "___"),

        # ── R1: Nagłówki stron per reżim (apelacja karna → OSKARŻONY:, nie POZWANA:) ──
        "POWÓD:": f"{naglowek_aktywnej}:",
        "POZWANA:": f"{naglowek_pasywnej}:",

        # Pozwana/pozwany
        "IMIĘ I NAZWISKO": pozwana.get("imie_nazwisko", "___"),
        "adres korespondencyjny": pozwana.get("adres", "___"),
        "kod pocztowy i miasto": pozwana.get("kod_miasto", "___"),
        "nr pesel lub inne dane identyfikacyjne": pozwana.get("dane_identyfikacyjne", "___"),

        # Tytuł pisma
        "TYTUŁ - RODZAJ PISMA PROCESOWEGO": dane.get("tytul_pisma", typ_def["tytul_domyslny"]),
        "PODTYTUŁ I ZAKRES PROCESOWY PISMA": dane.get("podtytul_pisma", typ_def["podtytul"]),

        # Konkluzja
        "treść konkluzji": dane.get("konkluzja", ""),

        # Ilość załączników
        "ilość załączników": str(len(dane.get("zalaczniki", []))),
    }

    # Załączniki — placeholder numerowane 1-5
    zalaczniki = dane.get("zalaczniki", [])
    for i in range(5):
        key = f"rodzaj dokumentu - załącznik nr {i+1}"
        mapping[key] = zalaczniki[i] if i < len(zalaczniki) else ""

    return mapping


def generuj_pismo(dane: dict, output_path: Path) -> Path:
    """
    Generuje pismo DOCX na podstawie danych + szablonu.
    Zwraca ścieżkę do wygenerowanego pliku.
    """
    if not config.TEMPLATE_PISMO.exists():
        raise FileNotFoundError(
            "Szablon A-J (pismo_procesowe.docx) zostal WYCOFANY z pakietu. "
            "Produkcyjne szablony to szablon_pism_obszerne.docx / szablon_pism_krotkie.docx "
            "uzywane przez silnik (danaco_draft/generator_pism.py). "
            f"Brak: {config.TEMPLATE_PISMO}")

    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    # Kopiuj szablon, otwórz, modyfikuj
    shutil.copy2(str(config.TEMPLATE_PISMO), str(output_path))
    doc = Document(str(output_path))

    # 1. Podmień podstawowe placeholdery
    mapping = buduj_mapping(dane)
    _replace_in_document(doc, mapping)

    # 2. Dane sądu (akapity 7-10 w szablonie — SĄD OKRĘGOWY, WYDZIAŁ, ulica, kod)
    sad = dane.get("sad", {})
    if sad:
        # Znajdź akapit z "SĄD" (bold, right-aligned) i wypełnij 4 kolejne
        for i, p in enumerate(doc.paragraphs):
            if "SĄD" in p.text.upper() and p.runs and p.runs[0].bold:
                # Sąd
                if sad.get("nazwa"):
                    p.runs[0].text = sad["nazwa"].upper()
                # Wydział (następny bold right-aligned)
                if i+1 < len(doc.paragraphs) and sad.get("wydzial"):
                    p2 = doc.paragraphs[i+1]
                    if p2.runs and p2.runs[0].bold:
                        p2.runs[0].text = sad["wydzial"].upper()
                # Ulica (akapit 2 dalej)
                if i+2 < len(doc.paragraphs) and sad.get("adres_ulica"):
                    doc.paragraphs[i+2].runs[0].text = sad["adres_ulica"] if doc.paragraphs[i+2].runs else ""
                # Miasto
                if i+3 < len(doc.paragraphs) and sad.get("adres_miasto"):
                    doc.paragraphs[i+3].runs[0].text = sad["adres_miasto"] if doc.paragraphs[i+3].runs else ""
                break

    # 3. Wstęp, podstawa prawna/faktyczna, petitum, uzasadnienie
    # Dla uzasadnienia: dynamicznie dostosuj liczbę rozdziałów
    _wypelnij_sekcje_trescia(doc, dane)

    # 4. Zapisz
    doc.save(str(output_path))
    return output_path


def _wypelnij_sekcje_trescia(doc: Document, dane: dict):
    """
    Wypełnia sekcje D-H: wstęp, petitum, uzasadnienie, konkluzja.
    W uzasadnieniu dostosowuje liczbę rozdziałów (usuwa puste, dodaje nowe).
    """
    wstep = dane.get("wstep", "")
    podstawa_prawna = dane.get("podstawa_prawna", "")
    podstawa_faktyczna = dane.get("podstawa_faktyczna", "")
    petitum = dane.get("petitum", "")
    wniosek_zab = dane.get("wniosek_zabezpieczenie", "")
    konkluzja = dane.get("konkluzja", "")
    uzasad = dane.get("uzasadnienie", [])

    # Mapowanie sekcji → treść do wstawienia tuż po nagłówku sekcji
    sekcje_treść = {
        "D. WSTĘP I WPROWADZENIE": wstep,
        "C.1. PODSTAWA PRAWA": podstawa_prawna,
        "C.2. PODSTAWA FAKTYCZNA": podstawa_faktyczna,
        "F. PETITUM": petitum,
        "H. KONKLUZJA I WNIOSKI KOŃCOWE": konkluzja,
    }
    if wniosek_zab:
        sekcje_treść["E. WNIOSEK O ZABEZPIECZENIE"] = wniosek_zab

    for naglowek, tresc in sekcje_treść.items():
        if not tresc:
            continue
        idx = _znajdz_akapit_po_tekscie(doc, naglowek)
        if idx is None:
            continue
        # Wstaw akapit(y) treści po nagłówku
        # Dziel treść po \n\n na akapity
        akapity = [a.strip() for a in tresc.split("\n\n") if a.strip()]
        for ak in reversed(akapity):  # reversed bo insertAfter
            _wstaw_akapit_po(doc, idx, ak, align="both",
                            size_pt=config.FONT_SIZE_BODY_PT)

    # Uzasadnienie — dynamiczne rozdziały
    if uzasad:
        _wypelnij_uzasadnienie(doc, uzasad)


def _wypelnij_uzasadnienie(doc: Document, uzasadnienie: list[dict]):
    """
    Szablon ma 5 placeholder-rozdziałów (1-5). Wypełniamy pierwsze N,
    resztę usuwamy (jeśli mamy < 5). Jeśli mamy > 5 — dodajemy nowe.
    """
    # Znajdź wszystkie akapity z wzorcem "[N]. [TYTUŁ ROZDZIAŁU..."
    rozdzialy_idx = []
    for i, p in enumerate(doc.paragraphs):
        if re.match(r"^\d+\.\s*\[TYTUŁ ROZDZIAŁU", p.text):
            rozdzialy_idx.append(i)

    n_placeholder = len(rozdzialy_idx)
    n_actual = len(uzasadnienie)

    # Wypełnij istniejące placeholdery
    for i, r in enumerate(uzasadnienie[:n_placeholder]):
        idx = rozdzialy_idx[i]
        tytul = r.get("tytul", f"Rozdział {i+1}")
        tresc = r.get("tresc", "")

        # Zmień tytuł rozdziału (H2)
        p_tytul = doc.paragraphs[idx]
        if p_tytul.runs:
            p_tytul.runs[0].text = f"{i+1}. {tytul.upper()}"
            # Wyczyść pozostałe runs
            for r_run in p_tytul.runs[1:]:
                r_run.text = ""

        # Zmień treść (następny akapit po tytule)
        if idx + 1 < len(doc.paragraphs):
            p_tresc = doc.paragraphs[idx + 1]
            if "[treść uzasadnienia]" in p_tresc.text and p_tresc.runs:
                p_tresc.runs[0].text = tresc
                for r_run in p_tresc.runs[1:]:
                    r_run.text = ""

        # Usuń linię "[formatowanie – Cambria 11...]"
        if idx + 2 < len(doc.paragraphs):
            p_fmt = doc.paragraphs[idx + 2]
            if "[formatowanie" in p_fmt.text:
                _usun_akapit(p_fmt)

    # Usuń niewypełnione placeholdery (od końca)
    if n_actual < n_placeholder:
        # Musimy odświeżyć listę bo usunięcia przesunęły indeksy
        # Znajdź ponownie
        for _ in range(n_placeholder - n_actual):
            for p in doc.paragraphs:
                if re.match(r"^\d+\.\s*\[TYTUŁ ROZDZIAŁU", p.text):
                    # Usuń ten + 2 następne (treść + formatowanie)
                    idx_tym = None
                    for j, pp in enumerate(doc.paragraphs):
                        if pp is p:
                            idx_tym = j
                            break
                    if idx_tym is not None:
                        # Usuń 3 akapity: tytuł, treść, formatowanie
                        for _ in range(3):
                            if idx_tym < len(doc.paragraphs):
                                _usun_akapit(doc.paragraphs[idx_tym])
                    break
