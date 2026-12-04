#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro v8.2.1 — Persistence Manager

Zarządza strukturą folderów na dysku operatora, zapisem/odczytem stanu sprawy,
logami sesji i generowaniem dashboard.html / historia.html.

Konwencja nazewnictwa:
    Danaco_LexAI_Pro_[SYGNATURA]/
    ├── dashboard.html
    ├── historia.html
    ├── mapa-sprawy.docx
    ├── karta-argumentow.docx
    ├── stan/
    │   ├── stan-sprawy.json
    │   ├── matryca.json
    │   └── rejestr-orzecznictwa.json
    ├── sesje/
    │   ├── sesja-001.json
    │   └── sesja-002.json
    ├── pisma/
    └── eksport/

Usage:
    python persystencja.py init    --root /ścieżka/do/folderu --sygnatura "II K 1329/24"
    python persystencja.py save    --root /ścieżka --sygnatura "II K 1329/24" --component stan --data '{...}'
    python persystencja.py load    --root /ścieżka --sygnatura "II K 1329/24" --component stan
    python persystencja.py session --root /ścieżka --sygnatura "II K 1329/24" --action start
    python persystencja.py session --root /ścieżka --sygnatura "II K 1329/24" --action save --data '{...}'
    python persystencja.py status  --root /ścieżka --sygnatura "II K 1329/24"
    python persystencja.py list    --root /ścieżka
"""

import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional


# ─── Konwencja nazewnictwa ────────────────────────────────────────────

FOLDER_PREFIX = "Danaco_LexAI_Pro_"

SUBFOLDERS = [
    "stan",
    "sesje",
    "pisma",
    "eksport",
]

COMPONENT_FILES = {
    "stan":        "stan/stan-sprawy.json",
    "matryca":     "stan/matryca.json",
    "orzecznictwo":"stan/rejestr-orzecznictwa.json",
}

VERSION = "8.2.1"


# ─── Normalizacja sygnatury ──────────────────────────────────────────

def normalize_sygnatura(sygnatura: str) -> str:
    """
    Normalizuje sygnaturę akt do formy bezpiecznej dla nazwy folderu.
    'II K 1329/24'  → 'II-K-1329-24'
    'II Ka 47/26'   → 'II-Ka-47-26'
    'I C 123/25'    → 'I-C-123-25'
    'III CZP 2/24'  → 'III-CZP-2-24'
    """
    s = sygnatura.strip()
    # Zamiana ukośników na myślniki
    s = s.replace("/", "-")
    # Zamiana spacji na myślniki
    s = re.sub(r"\s+", "-", s)
    # Usunięcie niedozwolonych znaków (zostawiamy litery, cyfry, myślniki)
    s = re.sub(r"[^a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ0-9\-]", "", s)
    # Usunięcie podwójnych myślników
    s = re.sub(r"-{2,}", "-", s)
    return s


def build_folder_name(sygnatura: str) -> str:
    """Buduje nazwę folderu DANACO z sygnatury."""
    return f"{FOLDER_PREFIX}{normalize_sygnatura(sygnatura)}"


def resolve_danaco_path(root: str, sygnatura: str) -> Path:
    """Zwraca pełną ścieżkę do folderu DANACO w folderze sprawy."""
    folder_name = build_folder_name(sygnatura)
    return Path(root) / folder_name


# ─── Inicjalizacja struktury ─────────────────────────────────────────

def init_structure(root: str, sygnatura: str) -> dict:
    """
    Tworzy pełną strukturę folderów DANACO wewnątrz folderu sprawy.
    Zwraca dict z informacjami o utworzonych elementach.
    Idempotentna — nie nadpisuje istniejących plików.
    """
    danaco_path = resolve_danaco_path(root, sygnatura)
    created = {"folders": [], "files": [], "existed": []}

    # Folder główny
    if not danaco_path.exists():
        danaco_path.mkdir(parents=True)
        created["folders"].append(str(danaco_path))
    else:
        created["existed"].append(str(danaco_path))

    # Podfoldery
    for sub in SUBFOLDERS:
        sub_path = danaco_path / sub
        if not sub_path.exists():
            sub_path.mkdir(parents=True)
            created["folders"].append(str(sub_path))
        else:
            created["existed"].append(str(sub_path))

    # Inicjalizacja plików stanu (puste szablony)
    initial_state = _build_empty_state(sygnatura)
    state_file = danaco_path / "stan" / "stan-sprawy.json"
    if not state_file.exists():
        _write_json(state_file, initial_state)
        created["files"].append(str(state_file))
    else:
        created["existed"].append(str(state_file))

    initial_matryca = {"version": VERSION, "issues": [], "created": _now_iso()}
    matryca_file = danaco_path / "stan" / "matryca.json"
    if not matryca_file.exists():
        _write_json(matryca_file, initial_matryca)
        created["files"].append(str(matryca_file))
    else:
        created["existed"].append(str(matryca_file))

    initial_orz = {"version": VERSION, "entries": [], "created": _now_iso()}
    orz_file = danaco_path / "stan" / "rejestr-orzecznictwa.json"
    if not orz_file.exists():
        _write_json(orz_file, initial_orz)
        created["files"].append(str(orz_file))
    else:
        created["existed"].append(str(orz_file))

    # Plik metadanych projektu
    meta_file = danaco_path / "stan" / "meta.json"
    if not meta_file.exists():
        meta = {
            "version": VERSION,
            "sygnatura": sygnatura,
            "sygnatura_normalized": normalize_sygnatura(sygnatura),
            "folder_name": build_folder_name(sygnatura),
            "created": _now_iso(),
            "last_session": None,
            "session_count": 0,
        }
        _write_json(meta_file, meta)
        created["files"].append(str(meta_file))
    else:
        created["existed"].append(str(meta_file))

    created["danaco_path"] = str(danaco_path)
    return created


def _build_empty_state(sygnatura: str) -> dict:
    """Buduje pusty stan sprawy zgodny ze schematem."""
    return {
        "wersja": VERSION,
        "znacznik_czasu": _now_iso(),
        "numer_punktu_kontrolnego": 0,
        "etap": "rozpoznanie",
        "rezim": "",
        "profil": "standardowy",
        "tryb_autonomiczny": True,
        "blokady_aktywne": 12,
        "naglowek_sprawy": {
            "sygnatura": sygnatura,
            "rezim": "",
            "etap_postepowania": "",
            "rola_strony": "",
            "cel_procesowy": "",
            "przedmiot": "",
            "sad": "",
            "daty_krytyczne": [],
            "dokumenty_centralne": [],
        },
        "dokumenty": [],
        "macierz_twardych_danych": [],
        "os_chronologiczna": [],
        "rejestr_niespojnosci": [],
        "dekonstrukcja_przeciwnika": [],
        "fakty": [],
        "rejestr_argumentow": [],
        "diagnostyka_warstwy": {
            "1_formalna": {"wykonana": False, "wynik": ""},
            "2_proceduralna": {"wykonana": False, "wynik": ""},
            "3_ustrojowa": {"wykonana": False, "wynik": ""},
            "4_niewaznosc": {"wykonana": False, "wynik": ""},
            "5_bezwzgledne": {"wykonana": False, "wynik": ""},
            "6_nieoczywiste": {"wykonana": False, "wynik": ""},
            "7_publiczne": {"wykonana": False, "wynik": ""},
        },
        "sciezki_wygrywajace": [],
        "rekomendacja_strategiczna": None,
        "strategia_zatwierdzona": False,
        "lista_kontrolna": {},
        "konsolidacja_pass": False,
        "material_do_pisma": [],
        "metryki": {
            "argumenty_total": 0,
            "dokumenty_total": 0,
            "subsumpcje_kompletne": 0,
            "zakazane_wzorce": 0,
            "blokady_naruszone": 0,
        },
        "nastepny_krok": "",
        "ustalenia_kluczowe": [],
    }


# ─── Zapis / Odczyt komponentów ──────────────────────────────────────

def save_component(root: str, sygnatura: str, component: str, data: dict) -> str:
    """
    Zapisuje komponent stanu na dysk.
    component: 'stan' | 'matryca' | 'orzecznictwo'
    Tworzy backup poprzedniej wersji przed nadpisaniem.
    """
    danaco_path = resolve_danaco_path(root, sygnatura)
    if not danaco_path.exists():
        raise FileNotFoundError(
            f"Folder DANACO nie istnieje: {danaco_path}. "
            f"Najpierw uruchom: persystencja.py init"
        )

    rel_path = COMPONENT_FILES.get(component)
    if not rel_path:
        raise ValueError(f"Nieznany komponent: {component}. Dostępne: {list(COMPONENT_FILES.keys())}")

    file_path = danaco_path / rel_path

    # Backup jeśli plik istnieje
    if file_path.exists():
        backup_path = file_path.with_suffix(f".backup-{_now_compact()}.json")
        file_path.rename(backup_path)

    # Znacznik czasu aktualizacji
    data["_last_updated"] = _now_iso()
    data["_version"] = VERSION

    _write_json(file_path, data)
    return str(file_path)


def load_component(root: str, sygnatura: str, component: str) -> dict:
    """Wczytuje komponent stanu z dysku."""
    danaco_path = resolve_danaco_path(root, sygnatura)
    rel_path = COMPONENT_FILES.get(component)
    if not rel_path:
        raise ValueError(f"Nieznany komponent: {component}")

    file_path = danaco_path / rel_path
    if not file_path.exists():
        raise FileNotFoundError(f"Plik nie istnieje: {file_path}")

    return _read_json(file_path)


def load_all(root: str, sygnatura: str) -> dict:
    """Wczytuje wszystkie komponenty stanu. Zwraca dict z kluczami komponentów."""
    result = {}
    for comp_name in COMPONENT_FILES:
        try:
            result[comp_name] = load_component(root, sygnatura, comp_name)
        except FileNotFoundError:
            result[comp_name] = None
    return result


# ─── Zarządzanie sesjami ─────────────────────────────────────────────

def start_session(root: str, sygnatura: str) -> dict:
    """
    Rozpoczyna nową sesję pracy. Zwraca numer sesji i ścieżkę pliku.
    """
    danaco_path = resolve_danaco_path(root, sygnatura)
    sesje_dir = danaco_path / "sesje"
    if not sesje_dir.exists():
        raise FileNotFoundError(f"Folder sesji nie istnieje: {sesje_dir}")

    # Znajdź następny numer sesji
    existing = sorted(sesje_dir.glob("sesja-*.json"))
    if existing:
        last_num = int(existing[-1].stem.split("-")[1])
        next_num = last_num + 1
    else:
        next_num = 1

    session_id = f"sesja-{next_num:03d}"
    session_file = sesje_dir / f"{session_id}.json"

    session_data = {
        "session_id": session_id,
        "session_number": next_num,
        "version": VERSION,
        "started": _now_iso(),
        "ended": None,
        "etap_start": "",
        "etap_end": "",
        "ustalenia": [],
        "argumenty_dodane": [],
        "argumenty_zmienione": [],
        "dokumenty_analizowane": [],
        "orzecznictwo_dodane": [],
        "decyzje_strategiczne": [],
        "otwarte_kwestie": [],
        "notatki": [],
        "podsumowanie": "",
    }

    _write_json(session_file, session_data)

    # Aktualizuj meta
    meta_file = danaco_path / "stan" / "meta.json"
    if meta_file.exists():
        meta = _read_json(meta_file)
        meta["last_session"] = session_id
        meta["session_count"] = next_num
        meta["last_session_start"] = _now_iso()
        _write_json(meta_file, meta)

    return {
        "session_id": session_id,
        "session_number": next_num,
        "file": str(session_file),
    }


def save_session(root: str, sygnatura: str, session_data: dict) -> str:
    """
    Zapisuje dane sesji (update istniejącego pliku sesji).
    session_data musi zawierać pole 'session_id'.
    """
    danaco_path = resolve_danaco_path(root, sygnatura)
    session_id = session_data.get("session_id")
    if not session_id:
        raise ValueError("session_data musi zawierać pole 'session_id'")

    session_file = danaco_path / "sesje" / f"{session_id}.json"

    # Jeśli istnieje, merguj z istniejącymi danymi
    if session_file.exists():
        existing = _read_json(session_file)
        existing.update(session_data)
        session_data = existing

    session_data["_last_updated"] = _now_iso()
    _write_json(session_file, session_data)
    return str(session_file)


def end_session(root: str, sygnatura: str, session_id: str,
                podsumowanie: str = "", otwarte_kwestie: list = None) -> str:
    """Zamyka sesję — ustawia datę zakończenia i podsumowanie."""
    danaco_path = resolve_danaco_path(root, sygnatura)
    session_file = danaco_path / "sesje" / f"{session_id}.json"

    if not session_file.exists():
        raise FileNotFoundError(f"Plik sesji nie istnieje: {session_file}")

    data = _read_json(session_file)
    data["ended"] = _now_iso()
    if podsumowanie:
        data["podsumowanie"] = podsumowanie
    if otwarte_kwestie:
        data["otwarte_kwestie"] = otwarte_kwestie

    _write_json(session_file, data)
    return str(session_file)


def get_session_history(root: str, sygnatura: str) -> list[dict]:
    """Zwraca listę wszystkich sesji z podstawowymi metadanymi."""
    danaco_path = resolve_danaco_path(root, sygnatura)
    sesje_dir = danaco_path / "sesje"
    if not sesje_dir.exists():
        return []

    sessions = []
    for f in sorted(sesje_dir.glob("sesja-*.json")):
        try:
            data = _read_json(f)
            sessions.append({
                "session_id": data.get("session_id"),
                "started": data.get("started"),
                "ended": data.get("ended"),
                "etap_start": data.get("etap_start"),
                "etap_end": data.get("etap_end"),
                "ustalenia_count": len(data.get("ustalenia", [])),
                "argumenty_count": len(data.get("argumenty_dodane", [])),
                "podsumowanie": data.get("podsumowanie", ""),
            })
        except (json.JSONDecodeError, KeyError):
            continue
    return sessions


# ─── Status / diagnostyka ────────────────────────────────────────────

def get_status(root: str, sygnatura: str) -> dict:
    """Zwraca pełny status projektu DANACO — do wyświetlenia operatorowi."""
    danaco_path = resolve_danaco_path(root, sygnatura)
    if not danaco_path.exists():
        return {"exists": False, "path": str(danaco_path)}

    status = {
        "exists": True,
        "path": str(danaco_path),
        "sygnatura": sygnatura,
        "folder_name": build_folder_name(sygnatura),
    }

    # Meta
    meta_file = danaco_path / "stan" / "meta.json"
    if meta_file.exists():
        meta = _read_json(meta_file)
        status["created"] = meta.get("created")
        status["last_session"] = meta.get("last_session")
        status["session_count"] = meta.get("session_count", 0)

    # Stan sprawy
    stan_file = danaco_path / "stan" / "stan-sprawy.json"
    if stan_file.exists():
        stan = _read_json(stan_file)
        status["etap"] = stan.get("etap")
        status["rezim"] = stan.get("rezim")
        status["argumenty"] = len(stan.get("rejestr_argumentow", []))
        status["dokumenty"] = len(stan.get("dokumenty", []))
        status["nastepny_krok"] = stan.get("nastepny_krok")
    else:
        status["etap"] = None

    # Matryca
    matryca_file = danaco_path / "stan" / "matryca.json"
    if matryca_file.exists():
        matryca = _read_json(matryca_file)
        status["issues_count"] = len(matryca.get("issues", []))

    # Orzecznictwo
    orz_file = danaco_path / "stan" / "rejestr-orzecznictwa.json"
    if orz_file.exists():
        orz = _read_json(orz_file)
        status["orzecznictwo_count"] = len(orz.get("entries", []))

    # Sesje
    status["sessions"] = get_session_history(root, sygnatura)

    # Pisma
    pisma_dir = danaco_path / "pisma"
    if pisma_dir.exists():
        status["pisma"] = [f.name for f in sorted(pisma_dir.glob("*.docx"))]
    else:
        status["pisma"] = []

    # Dashboard / historia
    status["has_dashboard"] = (danaco_path / "dashboard.html").exists()
    status["has_historia"] = (danaco_path / "historia.html").exists()

    return status


def list_projects(root: str) -> list[dict]:
    """
    Listuje wszystkie projekty DANACO w podanym katalogu root.
    Skanuje rekurencyjnie jeden poziom w głąb.
    """
    root_path = Path(root)
    projects = []

    # Brak katalogu vault (np. pierwsza sesja) — zwróć pustą listę
    if not root_path.exists() or not root_path.is_dir():
        return []

    # Szukaj bezpośrednio w root
    for item in root_path.iterdir():
        if item.is_dir() and item.name.startswith(FOLDER_PREFIX):
            meta_file = item / "stan" / "meta.json"
            if meta_file.exists():
                meta = _read_json(meta_file)
                projects.append({
                    "folder": item.name,
                    "path": str(item),
                    "sygnatura": meta.get("sygnatura"),
                    "created": meta.get("created"),
                    "session_count": meta.get("session_count", 0),
                })

    # Szukaj w podfolderach (folder sprawy → DANACO wewnątrz)
    for subdir in root_path.iterdir():
        if subdir.is_dir() and not subdir.name.startswith(FOLDER_PREFIX):
            for item in subdir.iterdir():
                if item.is_dir() and item.name.startswith(FOLDER_PREFIX):
                    meta_file = item / "stan" / "meta.json"
                    if meta_file.exists():
                        meta = _read_json(meta_file)
                        projects.append({
                            "folder": item.name,
                            "path": str(item),
                            "parent_folder": subdir.name,
                            "sygnatura": meta.get("sygnatura"),
                            "created": meta.get("created"),
                            "session_count": meta.get("session_count", 0),
                        })

    return projects


# ─── Orkiestrator: auto-save ─────────────────────────────────────────

def auto_save_finding(root: str, sygnatura: str, finding: dict) -> str:
    """
    Automatycznie zapisuje ustalenie do bieżącej sesji i aktualizuje stan.

    finding = {
        "type": "argument" | "fact" | "inconsistency" | "jurisprudence" |
                "deconstruction" | "strategy" | "timeline" | "document" | "note",
        "data": { ... },               # dane ustalenia
        "context": "opis kontekstu",    # opcjonalnie
    }
    """
    danaco_path = resolve_danaco_path(root, sygnatura)

    # Znajdź aktywną sesję (ostatnia niezakończona)
    sesje_dir = danaco_path / "sesje"
    active_session = _find_active_session(sesje_dir)
    if not active_session:
        # Brak aktywnej sesji — utwórz nową
        result = start_session(root, sygnatura)
        active_session = sesje_dir / f"{result['session_id']}.json"

    # Dodaj do sesji
    session_data = _read_json(active_session)
    finding["timestamp"] = _now_iso()

    finding_type = finding.get("type", "note")

    if finding_type == "argument":
        session_data.setdefault("argumenty_dodane", []).append(finding["data"])
    elif finding_type in ("fact", "inconsistency", "timeline", "deconstruction"):
        session_data.setdefault("ustalenia", []).append(finding)
    elif finding_type == "jurisprudence":
        session_data.setdefault("orzecznictwo_dodane", []).append(finding["data"])
    elif finding_type == "strategy":
        session_data.setdefault("decyzje_strategiczne", []).append(finding["data"])
    elif finding_type == "document":
        session_data.setdefault("dokumenty_analizowane", []).append(finding["data"])
    else:
        session_data.setdefault("notatki", []).append(finding)

    _write_json(active_session, session_data)

    # Aktualizuj stan sprawy (merge finding into state)
    _merge_finding_to_state(danaco_path, finding)

    return str(active_session)


def _find_active_session(sesje_dir: Path) -> Optional[Path]:
    """Znajduje ostatnią niezakończoną sesję."""
    if not sesje_dir.exists():
        return None
    for f in sorted(sesje_dir.glob("sesja-*.json"), reverse=True):
        try:
            data = _read_json(f)
            if data.get("ended") is None:
                return f
        except (json.JSONDecodeError, KeyError):
            continue
    return None


def _merge_finding_to_state(danaco_path: Path, finding: dict) -> None:
    """Merguje ustalenie do głównego pliku stanu sprawy."""
    state_file = danaco_path / "stan" / "stan-sprawy.json"
    if not state_file.exists():
        return

    state = _read_json(state_file)
    finding_type = finding.get("type", "note")
    data = finding.get("data", {})

    if finding_type == "argument" and isinstance(data, dict):
        args = state.setdefault("rejestr_argumentow", [])
        # Sprawdź czy argument o tym ID już istnieje
        arg_id = data.get("id", "")
        existing_ids = {a.get("id") for a in args}
        if arg_id and arg_id in existing_ids:
            # Update istniejącego
            for i, a in enumerate(args):
                if a.get("id") == arg_id:
                    args[i].update(data)
                    break
        else:
            args.append(data)
        state["metryki"]["argumenty_total"] = len(args)

    elif finding_type == "fact" and isinstance(data, dict):
        state.setdefault("fakty", []).append(data)

    elif finding_type == "inconsistency" and isinstance(data, dict):
        state.setdefault("rejestr_niespojnosci", []).append(data)

    elif finding_type == "timeline" and isinstance(data, dict):
        state.setdefault("os_chronologiczna", []).append(data)
        # Sortuj po dacie
        state["os_chronologiczna"].sort(key=lambda x: x.get("data", ""))

    elif finding_type == "deconstruction" and isinstance(data, dict):
        state.setdefault("dekonstrukcja_przeciwnika", []).append(data)

    elif finding_type == "document" and isinstance(data, dict):
        docs = state.setdefault("dokumenty", [])
        doc_name = data.get("nazwa", "")
        existing_names = {d.get("nazwa") for d in docs}
        if doc_name and doc_name not in existing_names:
            docs.append(data)
        state["metryki"]["dokumenty_total"] = len(docs)

    elif finding_type == "jurisprudence" and isinstance(data, dict):
        # Zapisz też do rejestru orzecznictwa
        orz_file = danaco_path / "stan" / "rejestr-orzecznictwa.json"
        if orz_file.exists():
            orz = _read_json(orz_file)
            orz.setdefault("entries", []).append(data)
            _write_json(orz_file, orz)

    # Aktualizuj timestamp
    state["znacznik_czasu"] = _now_iso()
    _write_json(state_file, state)


# ─── Narzędzia ────────────────────────────────────────────────────────

def _write_json(path: Path, data: dict) -> None:
    """Zapisuje JSON z prawidłowym formatowaniem."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def _read_json(path: Path) -> dict:
    """Wczytuje JSON z pliku."""
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def _now_iso() -> str:
    """Zwraca bieżący czas w formacie ISO-8601."""
    return datetime.now(timezone.utc).isoformat()


def _now_compact() -> str:
    """Zwraca bieżący czas w formacie kompaktowym (do nazw plików)."""
    return datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")


# ─── CLI ──────────────────────────────────────────────────────────────

def _parse_args(args: list[str]) -> dict:
    """Prosty parser argumentów CLI."""
    parsed = {}
    i = 0
    while i < len(args):
        if args[i].startswith("--"):
            key = args[i][2:]
            if i + 1 < len(args) and not args[i + 1].startswith("--"):
                parsed[key] = args[i + 1]
                i += 2
            else:
                parsed[key] = True
                i += 1
        else:
            i += 1
    return parsed


def main():
    if len(sys.argv) < 2:
        print("Usage: persystencja.py <init|save|load|session|status|list> [options]")
        print("  init    --root PATH --sygnatura SYG     Tworzy strukturę folderów")
        print("  save    --root PATH --sygnatura SYG --component COMP --data JSON")
        print("  load    --root PATH --sygnatura SYG --component COMP")
        print("  session --root PATH --sygnatura SYG --action start|save|end")
        print("  status  --root PATH --sygnatura SYG     Status projektu")
        print("  list    --root PATH                     Lista projektów")
        sys.exit(1)

    command = sys.argv[1]
    opts = _parse_args(sys.argv[2:])

    if command == "init":
        root = opts.get("root")
        syg = opts.get("sygnatura")
        if not root or not syg:
            print("BŁĄD: Wymagane: --root, --sygnatura", file=sys.stderr)
            sys.exit(1)
        result = init_structure(root, syg)
        print(json.dumps(result, ensure_ascii=False, indent=2))

    elif command == "save":
        root = opts.get("root")
        syg = opts.get("sygnatura")
        comp = opts.get("component")
        data_str = opts.get("data")
        if not all([root, syg, comp, data_str]):
            print("BŁĄD: Wymagane: --root, --sygnatura, --component, --data", file=sys.stderr)
            sys.exit(1)
        data = json.loads(data_str)
        path = save_component(root, syg, comp, data)
        print(f"✅ Zapisano: {path}")

    elif command == "load":
        root = opts.get("root")
        syg = opts.get("sygnatura")
        comp = opts.get("component")
        if not all([root, syg, comp]):
            print("BŁĄD: Wymagane: --root, --sygnatura, --component", file=sys.stderr)
            sys.exit(1)
        data = load_component(root, syg, comp)
        print(json.dumps(data, ensure_ascii=False, indent=2))

    elif command == "session":
        root = opts.get("root")
        syg = opts.get("sygnatura")
        action = opts.get("action")
        if not all([root, syg, action]):
            print("BŁĄD: Wymagane: --root, --sygnatura, --action", file=sys.stderr)
            sys.exit(1)

        if action == "start":
            result = start_session(root, syg)
            print(json.dumps(result, ensure_ascii=False, indent=2))
        elif action == "save":
            data_str = opts.get("data")
            if not data_str:
                print("BŁĄD: --action save wymaga --data", file=sys.stderr)
                sys.exit(1)
            data = json.loads(data_str)
            path = save_session(root, syg, data)
            print(f"✅ Sesja zapisana: {path}")
        elif action == "end":
            sid = opts.get("session-id")
            summary = opts.get("summary", "")
            if not sid:
                print("BŁĄD: --action end wymaga --session-id", file=sys.stderr)
                sys.exit(1)
            path = end_session(root, syg, sid, summary)
            print(f"✅ Sesja zakończona: {path}")
        elif action == "history":
            sessions = get_session_history(root, syg)
            print(json.dumps(sessions, ensure_ascii=False, indent=2))
        else:
            print(f"BŁĄD: Nieznana akcja sesji: {action}", file=sys.stderr)
            sys.exit(1)

    elif command == "status":
        root = opts.get("root")
        syg = opts.get("sygnatura")
        if not all([root, syg]):
            print("BŁĄD: Wymagane: --root, --sygnatura", file=sys.stderr)
            sys.exit(1)
        status = get_status(root, syg)
        print(json.dumps(status, ensure_ascii=False, indent=2))

    elif command == "list":
        root = opts.get("root")
        if not root:
            print("BŁĄD: Wymagane: --root", file=sys.stderr)
            sys.exit(1)
        projects = list_projects(root)
        print(json.dumps(projects, ensure_ascii=False, indent=2))

    else:
        print(f"BŁĄD: Nieznana komenda: {command}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
