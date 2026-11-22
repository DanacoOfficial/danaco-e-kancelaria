#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Danaco LexAI Pro v8.2.1 — Historia HTML Generator

Generuje historia.html — pełną historię sesji pracy nad sprawą.
Każda sesja prezentowana jako karta z substancją: co ustalono, jakie argumenty
dodano, jakie decyzje strategiczne podjęto, co jest do zrobienia.

Usage:
    python generator_historia.py --root PATH --sygnatura "II K 1329/24"
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).parent))
from persystencja import resolve_danaco_path, get_session_history, _read_json, VERSION


# ─── CSS ──────────────────────────────────────────────────────────────

CSS = """
:root {
    --navy: #1B3A5C;
    --blue: #2E5984;
    --bg: #F5F7FA;
    --card-bg: #FFFFFF;
    --border: #E2E8F0;
    --text: #1A202C;
    --text-light: #718096;
    --green: #38A169;
    --red: #E53E3E;
    --orange: #DD6B20;
}

* { margin: 0; padding: 0; box-sizing: border-box; }

body {
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    background: var(--bg); color: var(--text); line-height: 1.6;
}

.header {
    background: linear-gradient(135deg, var(--navy), var(--blue));
    color: white; padding: 32px 40px; margin-bottom: 24px;
}
.header h1 { font-size: 28px; font-weight: 700; margin-bottom: 4px; }
.header .subtitle { font-size: 14px; opacity: 0.8; }

.container { max-width: 900px; margin: 0 auto; padding: 0 24px 48px; }

.session-card {
    background: var(--card-bg); border-radius: 8px; border: 1px solid var(--border);
    margin-bottom: 24px; overflow: hidden;
}
.session-header {
    background: var(--navy); color: white; padding: 14px 20px;
    display: flex; justify-content: space-between; align-items: center;
    cursor: pointer;
}
.session-header:hover { background: var(--blue); }
.session-number { font-size: 18px; font-weight: 700; }
.session-date { font-size: 13px; opacity: 0.8; }
.session-body { padding: 20px; }

.session-summary {
    background: #F7FAFC; border-radius: 6px; padding: 16px;
    margin-bottom: 16px; border-left: 4px solid var(--navy);
    font-size: 14px;
}

.session-section { margin-bottom: 16px; }
.session-section-title {
    font-weight: 700; font-size: 13px; color: var(--navy);
    text-transform: uppercase; letter-spacing: 0.5px;
    margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1px solid var(--border);
}

.finding-item {
    padding: 8px 12px; border-left: 3px solid var(--border);
    margin-bottom: 8px; font-size: 13px; background: #FAFAFA;
    border-radius: 0 4px 4px 0;
}
.finding-item.argument { border-left-color: var(--blue); }
.finding-item.orzecznictwo { border-left-color: var(--green); }
.finding-item.strategia { border-left-color: var(--orange); }
.finding-item.dokument { border-left-color: var(--navy); }
.finding-item.kwestia { border-left-color: var(--red); }

.finding-label {
    font-weight: 600; font-size: 11px; text-transform: uppercase;
    margin-bottom: 2px; color: var(--text-light);
}

.empty-state {
    text-align: center; padding: 48px; color: var(--text-light); font-style: italic;
}

.footer {
    text-align: center; padding: 24px; font-size: 12px; color: var(--text-light);
    border-top: 1px solid var(--border); margin-top: 32px;
}

@media print {
    .header, .session-header { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
"""


JS = """
document.querySelectorAll('.session-header').forEach(h => {
    h.addEventListener('click', () => {
        const body = h.nextElementSibling;
        body.style.display = body.style.display === 'none' ? 'block' : 'none';
    });
});
"""


def generate_historia(root: str, sygnatura: str) -> str:
    """Generuje historia.html i zwraca ścieżkę do pliku."""
    danaco_path = resolve_danaco_path(root, sygnatura)
    sesje_dir = danaco_path / "sesje"

    # Wczytaj metadane
    meta_file = danaco_path / "stan" / "meta.json"
    meta = _read_json(meta_file) if meta_file.exists() else {}

    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M")

    html_parts = []
    html_parts.append(f"""<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Historia sesji — {_esc(sygnatura)}</title>
<style>{CSS}</style>
</head>
<body>
<div class="header">
    <h1>DANACO LexAI Pro — Historia sesji</h1>
    <div class="subtitle">{_esc(sygnatura)} — pełna historia pracy nad sprawą</div>
</div>
<div class="container">
""")

    # Wczytaj wszystkie sesje (pełne dane, nie tylko metadane)
    session_files = sorted(sesje_dir.glob("sesja-*.json")) if sesje_dir.exists() else []

    if not session_files:
        html_parts.append('<div class="empty-state">Brak zarejestrowanych sesji pracy.</div>')
    else:
        for sf in reversed(session_files):  # Najnowsza na górze
            try:
                data = _read_json(sf)
            except (json.JSONDecodeError, KeyError):
                continue

            session_id = data.get("session_id", sf.stem)
            session_num = data.get("session_number", "?")
            started = _format_datetime(data.get("started"))
            ended = _format_datetime(data.get("ended"))
            is_active = data.get("ended") is None

            html_parts.append(f"""
<div class="session-card">
    <div class="session-header">
        <div>
            <span class="session-number">Sesja #{session_num}</span>
            {'<span style="background:#38A169;padding:2px 8px;border-radius:4px;font-size:11px;margin-left:8px">AKTYWNA</span>' if is_active else ''}
        </div>
        <span class="session-date">{started}{' → ' + ended if ended else ''}</span>
    </div>
    <div class="session-body">
""")

            # Podsumowanie sesji
            summary = data.get("podsumowanie", "")
            if summary:
                html_parts.append(f'<div class="session-summary">{_esc(summary)}</div>')

            # Etap pracy
            etap_start = data.get("etap_start", "")
            etap_end = data.get("etap_end", "")
            if etap_start or etap_end:
                html_parts.append(f"""
<div class="session-section">
    <div class="session-section-title">Etap pracy</div>
    <div style="font-size:14px">{_esc(etap_start)}{' → ' + _esc(etap_end) if etap_end and etap_end != etap_start else ''}</div>
</div>""")

            # Argumenty dodane
            args = data.get("argumenty_dodane", [])
            if args:
                html_parts.append('<div class="session-section"><div class="session-section-title">Argumenty dodane / zmienione</div>')
                for a in args:
                    if isinstance(a, dict):
                        html_parts.append(f"""
<div class="finding-item argument">
    <div class="finding-label">{_esc(a.get('id', ''))}</div>
    <div>{_esc(a.get('tresc', ''))}</div>
    {f'<div style="color:var(--text-light);font-size:12px;margin-top:4px">Subsumpcja: {_esc(a.get("subsumpcja", {}).get("norma", ""))}</div>' if a.get('subsumpcja') else ''}
</div>""")
                    else:
                        html_parts.append(f'<div class="finding-item argument">{_esc(str(a))}</div>')
                html_parts.append("</div>")

            # Ustalenia
            ustalenia = data.get("ustalenia", [])
            if ustalenia:
                html_parts.append('<div class="session-section"><div class="session-section-title">Ustalenia</div>')
                for u in ustalenia:
                    if isinstance(u, dict):
                        u_type = u.get("type", "note")
                        u_data = u.get("data", {})
                        label = u_type.upper()
                        content = ""
                        if isinstance(u_data, dict):
                            content = u_data.get("element", u_data.get("fakt", u_data.get("zdarzenie", str(u_data))))
                        else:
                            content = str(u_data)
                        html_parts.append(f"""
<div class="finding-item">
    <div class="finding-label">{_esc(label)}</div>
    <div>{_esc(content)}</div>
</div>""")
                    else:
                        html_parts.append(f'<div class="finding-item">{_esc(str(u))}</div>')
                html_parts.append("</div>")

            # Orzecznictwo dodane
            orz = data.get("orzecznictwo_dodane", [])
            if orz:
                html_parts.append('<div class="session-section"><div class="session-section-title">Orzecznictwo dodane</div>')
                for o in orz:
                    if isinstance(o, dict):
                        html_parts.append(f"""
<div class="finding-item orzecznictwo">
    <div class="finding-label">{_esc(o.get('sygnatura', ''))}</div>
    <div>{_esc(o.get('teza', ''))}</div>
</div>""")
                html_parts.append("</div>")

            # Decyzje strategiczne
            decyzje = data.get("decyzje_strategiczne", [])
            if decyzje:
                html_parts.append('<div class="session-section"><div class="session-section-title">Decyzje strategiczne</div>')
                for d in decyzje:
                    content = d if isinstance(d, str) else str(d)
                    html_parts.append(f'<div class="finding-item strategia">{_esc(content)}</div>')
                html_parts.append("</div>")

            # Dokumenty analizowane
            docs = data.get("dokumenty_analizowane", [])
            if docs:
                html_parts.append('<div class="session-section"><div class="session-section-title">Dokumenty analizowane</div>')
                for d in docs:
                    if isinstance(d, dict):
                        html_parts.append(f"""
<div class="finding-item dokument">
    <div class="finding-label">{_esc(d.get('nazwa', d.get('rodzaj', '')))}</div>
    <div>{_esc(d.get('kluczowe_wydobycie', ''))}</div>
</div>""")
                    else:
                        html_parts.append(f'<div class="finding-item dokument">{_esc(str(d))}</div>')
                html_parts.append("</div>")

            # Otwarte kwestie
            kwestie = data.get("otwarte_kwestie", [])
            if kwestie:
                html_parts.append('<div class="session-section"><div class="session-section-title">Otwarte kwestie</div>')
                for k in kwestie:
                    html_parts.append(f'<div class="finding-item kwestia">{_esc(str(k))}</div>')
                html_parts.append("</div>")

            # Notatki
            notatki = data.get("notatki", [])
            if notatki:
                html_parts.append('<div class="session-section"><div class="session-section-title">Notatki</div>')
                for n in notatki:
                    content = n if isinstance(n, str) else str(n.get("data", n) if isinstance(n, dict) else n)
                    html_parts.append(f'<div class="finding-item">{_esc(content)}</div>')
                html_parts.append("</div>")

            html_parts.append("</div></div>")  # session-body, session-card

    html_parts.append(f"""
</div>
<div class="footer">
    DANACO LexAI Pro v{VERSION} — Historia wygenerowana {now} UTC<br>
    Łącznie sesji: {len(session_files)}
</div>
<script>{JS}</script>
</body>
</html>""")

    html_content = "\n".join(html_parts)
    output_path = danaco_path / "historia.html"
    output_path.write_text(html_content, encoding="utf-8")

    return str(output_path)


def _esc(text: Any) -> str:
    if text is None:
        return ""
    s = str(text)
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def _format_datetime(iso_str: str) -> str:
    if not iso_str:
        return ""
    try:
        dt = datetime.fromisoformat(iso_str)
        return dt.strftime("%Y-%m-%d %H:%M")
    except (ValueError, TypeError):
        return str(iso_str)[:16]


def main():
    opts = {}
    i = 1
    while i < len(sys.argv):
        if sys.argv[i].startswith("--") and i + 1 < len(sys.argv):
            opts[sys.argv[i][2:]] = sys.argv[i + 1]
            i += 2
        else:
            i += 1

    root = opts.get("root")
    syg = opts.get("sygnatura")
    if not root or not syg:
        print("Usage: generator_historia.py --root PATH --sygnatura SYG")
        sys.exit(1)

    path = generate_historia(root, syg)
    print(f"✅ Historia wygenerowana: {path}")


if __name__ == "__main__":
    main()
