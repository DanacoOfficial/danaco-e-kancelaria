#!/usr/bin/env python3
"""
Danaco LexAI Pro v8.2.1 — Dashboard HTML Generator

Generuje dashboard.html — wizualną mapę sprawy z pełną substancją prawną.
Dashboard jest plikiem HTML otwieranym w przeglądarce. Zawiera:

1.  Nagłówek sprawy
2.  Status i postęp pracy
3.  Arsenał argumentów (z pełną subsumpcją)
4.  Dekonstrukcja stanowiska przeciwnika
5.  Rejestr orzecznictwa (z tezą)
6.  Oś chronologiczna
7.  Rejestr niespójności
8.  Fakty i dowody
9.  Ścieżki wygrywające i strategia
10. Diagnostyka siedmiowarstwowa

Usage:
    python generator_dashboard.py --root PATH --sygnatura "II K 1329/24"
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

# Import persystencji
sys.path.insert(0, str(Path(__file__).parent))
from persystencja import resolve_danaco_path, load_component, load_all, _read_json, VERSION


# ─── CSS ──────────────────────────────────────────────────────────────

CSS = """
:root {
    --navy: #1B3A5C;
    --blue: #2E5984;
    --light-blue: #3A6F9E;
    --bg: #F5F7FA;
    --card-bg: #FFFFFF;
    --border: #E2E8F0;
    --text: #1A202C;
    --text-light: #718096;
    --green: #38A169;
    --red: #E53E3E;
    --orange: #DD6B20;
    --yellow: #D69E2E;
}

* { margin: 0; padding: 0; box-sizing: border-box; }

body {
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.6;
}

.header {
    background: linear-gradient(135deg, var(--navy), var(--blue));
    color: white;
    padding: 32px 40px;
    margin-bottom: 24px;
}
.header h1 { font-size: 28px; font-weight: 700; margin-bottom: 4px; }
.header .subtitle { font-size: 14px; opacity: 0.8; }
.header .meta {
    display: flex; gap: 32px; margin-top: 16px;
    font-size: 13px; opacity: 0.9;
}
.header .meta span { display: flex; align-items: center; gap: 6px; }

.container { max-width: 1200px; margin: 0 auto; padding: 0 24px 48px; }

.status-bar {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 16px; margin-bottom: 32px;
}
.stat-card {
    background: var(--card-bg); border-radius: 8px; padding: 20px;
    border: 1px solid var(--border); text-align: center;
}
.stat-card .value { font-size: 32px; font-weight: 700; color: var(--navy); }
.stat-card .label { font-size: 12px; color: var(--text-light); text-transform: uppercase; letter-spacing: 0.5px; }

/* ── rozbudowa dashboardu sprawy: Pasek Pro ── */
.pasek-pro {
    background: var(--card-bg); border-radius: 10px;
    border: 1px solid var(--border); padding: 0;
    margin-bottom: 28px; overflow: hidden;
    border-left: 6px solid var(--navy);
}
.pasek-pro.pasek-zielony  { border-left-color: var(--green); }
.pasek-pro.pasek-zolty    { border-left-color: var(--yellow); }
.pasek-pro.pasek-czerwony { border-left-color: var(--red); }
.pasek-row.pasek-glowny {
    display: grid;
    grid-template-columns: 1.5fr 1fr 1fr 2fr;
    gap: 0;
    background: linear-gradient(to right, rgba(46,89,132,0.04), transparent);
}
.pasek-cell {
    padding: 14px 18px;
    border-right: 1px solid var(--border);
}
.pasek-cell:last-child { border-right: none; }
.pasek-label {
    font-size: 11px; color: var(--text-light);
    text-transform: uppercase; letter-spacing: 0.4px;
    margin-bottom: 4px;
}
.pasek-value {
    font-size: 18px; font-weight: 600; color: var(--navy);
}
.pasek-cell.ocena .pasek-value { font-size: 20px; }
.pasek-pct {
    font-size: 13px; color: var(--text-light); font-weight: 400;
    margin-left: 6px;
}
.pasek-3col {
    display: grid;
    grid-template-columns: 40fr 35fr 25fr;
    border-top: 1px solid var(--border);
}
.pasek-col {
    padding: 12px 16px;
    border-right: 1px solid var(--border);
}
.pasek-col:last-child { border-right: none; }
.pasek-col-header {
    font-size: 12px; font-weight: 600;
    color: var(--text-light); text-transform: uppercase;
    letter-spacing: 0.3px;
    margin-bottom: 6px;
}
.pasek-col-body {
    font-size: 13px; line-height: 1.45; color: var(--text);
}
.pasek-list {
    list-style: none; padding: 0; margin: 0;
}
.pasek-list li {
    padding: 2px 0;
    font-size: 12px;
}
.pasek-list li::before {
    content: "▸ "; color: var(--blue);
}
.pasek-stopka {
    background: rgba(46,89,132,0.06);
    padding: 8px 18px;
    border-top: 1px solid var(--border);
    font-size: 13px;
}
.pasek-stopka a {
    color: var(--blue); text-decoration: none; margin-right: 16px;
}
.pasek-stopka a:hover { text-decoration: underline; }
@media (max-width: 800px) {
    .pasek-row.pasek-glowny { grid-template-columns: 1fr 1fr; }
    .pasek-3col { grid-template-columns: 1fr; }
    .pasek-cell { border-right: none; border-bottom: 1px solid var(--border); }
}

.section {
    background: var(--card-bg); border-radius: 8px; border: 1px solid var(--border);
    margin-bottom: 24px; overflow: hidden;
}
.section-header {
    background: var(--navy); color: white; padding: 14px 20px;
    font-size: 16px; font-weight: 600; cursor: pointer;
    display: flex; justify-content: space-between; align-items: center;
}
.section-header:hover { background: var(--blue); }
.section-header .count {
    background: rgba(255,255,255,0.2); padding: 2px 10px;
    border-radius: 12px; font-size: 12px;
}
.section-body { padding: 20px; }

.argument {
    border: 1px solid var(--border); border-radius: 6px;
    padding: 16px; margin-bottom: 16px; border-left: 4px solid var(--navy);
}
.argument.kluczowy { border-left-color: var(--red); }
.argument.glowny   { border-left-color: var(--orange); }
.argument.wspierajacy { border-left-color: var(--blue); }
.argument.kontrujacy  { border-left-color: var(--green); }

.arg-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.arg-id { font-weight: 700; font-size: 14px; color: var(--navy); }
.arg-badges { display: flex; gap: 6px; }
.badge {
    padding: 2px 8px; border-radius: 4px; font-size: 11px;
    font-weight: 600; text-transform: uppercase;
}
.badge-sila { background: #EBF8FF; color: var(--blue); }
.badge-funkcja { background: #FFF5F5; color: var(--red); }
.badge-pismo { background: #F0FFF4; color: var(--green); }

.arg-tresc { font-size: 14px; margin-bottom: 12px; }

.subsumpcja {
    background: #F7FAFC; border-radius: 4px; padding: 12px;
    font-size: 13px; border: 1px solid #E2E8F0;
}
.subsumpcja-row { display: grid; grid-template-columns: 100px 1fr; gap: 8px; margin-bottom: 4px; }
.subsumpcja-label { font-weight: 600; color: var(--navy); }

.decon-item {
    border: 1px solid var(--border); border-radius: 6px;
    padding: 16px; margin-bottom: 16px; border-left: 4px solid var(--red);
}
.decon-claim { font-weight: 600; margin-bottom: 8px; }
.decon-detail { font-size: 13px; margin-bottom: 4px; }
.decon-detail strong { color: var(--navy); }

.orz-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.orz-table th {
    background: var(--navy); color: white; padding: 10px 12px;
    text-align: left; font-weight: 600;
}
.orz-table td { padding: 10px 12px; border-bottom: 1px solid var(--border); vertical-align: top; }
.orz-table tr:hover { background: #F7FAFC; }

.timeline { position: relative; padding-left: 24px; }
.timeline::before {
    content: ''; position: absolute; left: 8px; top: 0; bottom: 0;
    width: 2px; background: var(--border);
}
.timeline-item { position: relative; margin-bottom: 16px; padding-left: 24px; }
.timeline-item::before {
    content: ''; position: absolute; left: -20px; top: 6px;
    width: 12px; height: 12px; border-radius: 50%;
    background: var(--navy); border: 2px solid white;
    box-shadow: 0 0 0 2px var(--navy);
}
.timeline-date { font-weight: 700; font-size: 13px; color: var(--navy); }
.timeline-event { font-size: 14px; }
.timeline-doc { font-size: 12px; color: var(--text-light); }

.inconsistency {
    border: 1px solid #FED7D7; border-radius: 6px; padding: 16px;
    margin-bottom: 12px; background: #FFF5F5;
}
.inconsistency-element { font-weight: 700; color: var(--red); margin-bottom: 4px; }

.fact-item {
    display: grid; grid-template-columns: 1fr auto; gap: 16px;
    padding: 12px; border-bottom: 1px solid var(--border);
}
.fact-status { display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; }
.fact-status.ustalony { color: var(--green); }
.fact-status.sporny { color: var(--orange); }
.fact-status.konflikt { color: var(--red); }

.strategy-path {
    border: 1px solid var(--border); border-radius: 6px; padding: 16px;
    margin-bottom: 12px; border-left: 4px solid var(--green);
}
.strategy-path.A { border-left-color: var(--green); }
.strategy-path.B { border-left-color: var(--blue); }
.strategy-path.C { border-left-color: var(--orange); }
.strategy-path.D { border-left-color: var(--red); }

.diag-layer {
    display: grid; grid-template-columns: 200px 80px 1fr; gap: 12px;
    padding: 10px 0; border-bottom: 1px solid var(--border); font-size: 14px;
}
.diag-name { font-weight: 600; }
.diag-status { text-align: center; }
.diag-done { color: var(--green); }
.diag-pending { color: var(--text-light); }

.footer {
    text-align: center; padding: 24px; font-size: 12px; color: var(--text-light);
    border-top: 1px solid var(--border); margin-top: 32px;
}

@media print {
    .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .section-header { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-size: 11px; }
}
"""


# ─── JS (collapsible sections) ───────────────────────────────────────

JS = """
document.querySelectorAll('.section-header').forEach(h => {
    h.addEventListener('click', () => {
        const body = h.nextElementSibling;
        body.style.display = body.style.display === 'none' ? 'block' : 'none';
        h.querySelector('.toggle').textContent = body.style.display === 'none' ? '▶' : '▼';
    });
});
"""


# ─── Generator HTML ──────────────────────────────────────────────────

def generate_dashboard(root: str, sygnatura: str) -> str:
    """Generuje dashboard.html i zwraca ścieżkę do pliku."""
    danaco_path = resolve_danaco_path(root, sygnatura)
    all_data = load_all(root, sygnatura)

    stan = all_data.get("stan") or {}
    matryca = all_data.get("matryca") or {}
    orzecznictwo = all_data.get("orzecznictwo") or {}

    # ── rozbudowa dashboardu sprawy: dociąganie audit_report z DanacoIndex (osobna warstwa zapisu) ──
    # `persystencja.load_all` zna tylko 3 pliki: stan-sprawy.json, matryca.json,
    # rejestr-orzecznictwa.json. Pola zapisywane przez DanacoIndex.save() —
    # w tym audit_report (podsumowanie wykonawcze audytu) i naglowek_sprawy — siedzą w stan-sprawy.json,
    # ale czasem nie są tam jeszcze odzwierciedlone w warstwie persystencji.
    # Doczytujemy je explicit z DanacoIndex i mergujemy do `stan`.
    try:
        ENGINE_ROOT_DASH = Path(__file__).resolve().parent.parent
        if str(ENGINE_ROOT_DASH) not in sys.path:
            sys.path.insert(0, str(ENGINE_ROOT_DASH))
        from danaco_index.index import DanacoIndex as _DI
        _idx = _DI(root, sygnatura)
        for klucz in ('audit_report', 'naglowek_sprawy', 'audit_wynik',
                      'rejestr_argumentow', 'macierz_ryzyka',
                      'draft_pisma'):
            wart = _idx.load(klucz)
            if wart and not stan.get(klucz):
                stan[klucz] = wart
    except Exception:
        pass  # niekrytyczne — dashboard działa też bez podsumowania wykonawczego audytu i rozbudowy dashboardu sprawy

    naglowek = stan.get("naglowek_sprawy", {})
    argumenty = stan.get("rejestr_argumentow", [])
    dokumenty = stan.get("dokumenty", [])
    dekonstrukcja = stan.get("dekonstrukcja_przeciwnika", [])
    niespojnosci = stan.get("rejestr_niespojnosci", [])
    fakty = stan.get("fakty", [])
    os_chron = stan.get("os_chronologiczna", [])
    sciezki = stan.get("sciezki_wygrywajace", [])
    diagnostyka = stan.get("diagnostyka_warstwy", {})
    metryki = stan.get("metryki", {})
    orz_entries = orzecznictwo.get("entries", [])

    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M")

    html_parts = []
    html_parts.append(f"""<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Dashboard — {_esc(naglowek.get('sygnatura', sygnatura))}</title>
<style>{CSS}</style>
</head>
<body>
""")

    # ── HEADER ──
    html_parts.append(f"""
<div class="header">
    <h1>DANACO LexAI Pro — Dashboard sprawy</h1>
    <div class="subtitle">{_esc(naglowek.get('sygnatura', sygnatura))}{_esc(' — ' + naglowek.get('przedmiot') if naglowek.get('przedmiot') else '')}</div>
    <div class="meta">
        <span>Reżim: <strong>{_esc(stan.get('rezim', '—'))}</strong></span>
        <span>Etap: <strong>{_esc(stan.get('etap', '—'))}</strong></span>
        <span>Sąd: <strong>{_esc(naglowek.get('sad', '—'))}</strong></span>
        <span>Rola: <strong>{_esc(naglowek.get('rola_strony', '—'))}</strong></span>
        <span>Aktualizacja: <strong>{now}</strong></span>
    </div>
</div>
<div class="container">
""")

    # ── STATUS BAR ──
    args_do_pisma = sum(1 for a in argumenty if a.get("do_pisma") == "TAK")
    subsumpcje = sum(1 for a in argumenty if a.get("subsumpcja") and
                     all(a["subsumpcja"].get(k) for k in ("norma", "fakt", "dowod", "skutek")))
    diag_done = sum(1 for v in diagnostyka.values() if isinstance(v, dict) and v.get("wykonana"))

    html_parts.append(f"""
<div class="status-bar">
    <div class="stat-card"><div class="value">{len(argumenty)}</div><div class="label">Argumenty</div></div>
    <div class="stat-card"><div class="value">{args_do_pisma}</div><div class="label">Do pisma</div></div>
    <div class="stat-card"><div class="value">{subsumpcje}</div><div class="label">Subsumpcje</div></div>
    <div class="stat-card"><div class="value">{len(dokumenty)}</div><div class="label">Dokumenty</div></div>
    <div class="stat-card"><div class="value">{len(orz_entries)}</div><div class="label">Orzecznictwo</div></div>
    <div class="stat-card"><div class="value">{diag_done}/7</div><div class="label">Diagnostyka</div></div>
</div>
""")

    # ── rozbudowa dashboardu sprawy: PASEK PRO (audit_report z podsumowania wykonawczego audytu + status terminu z rozszerzonej tabeli terminów ustawowych) ──
    audit_report = stan.get("audit_report") or {}
    if audit_report:
        ocena = audit_report.get('ocena_ogolna', '?')
        pewnosc = audit_report.get('pewnosc_pct', 0)
        kolor_class = {
            'ZIELONY': 'pasek-zielony',
            'ŻÓŁTY': 'pasek-zolty',
            'CZERWONY': 'pasek-czerwony',
        }.get(ocena, '')
        emoji_kolor = {'ZIELONY': '🟢', 'ŻÓŁTY': '🟡', 'CZERWONY': '🔴'}.get(ocena, '⚪')

        # Termin z gates jeśli był
        termin_widok = '—'
        try:
            for g in audit_report.get('gates', []):
                if 'Dopuszczalność' in g.get('nazwa', '') and g.get('uwagi'):
                    termin_widok = g['uwagi'][:80]
                    break
        except Exception:
            pass

        # Kontrargument (czerwony zespół)
        kontra = audit_report.get('najprawdopodobniejszy_kontrargument_przeciwnika', {})
        kontra_text = kontra.get('tresc', '') if isinstance(kontra, dict) else ''

        # Najmocniejszy argument
        nm = audit_report.get('najmocniejszy_argument', {})
        nm_text = nm.get('tresc', '') if isinstance(nm, dict) else ''

        # Liczba blokad
        liczba_blokad = len(audit_report.get('lista_blokad', []))
        liczba_ryzyk = len(audit_report.get('ryzyka_nieblokujace', []))

        html_parts.append(f"""
<div class="pasek-pro {kolor_class}">
    <div class="pasek-row pasek-glowny">
        <div class="pasek-cell ocena">
            <div class="pasek-label">Ocena audytu</div>
            <div class="pasek-value">{emoji_kolor} {_esc(ocena)} <span class="pasek-pct">{pewnosc}%</span></div>
        </div>
        <div class="pasek-cell">
            <div class="pasek-label">Blokady</div>
            <div class="pasek-value">⛔ {liczba_blokad}</div>
        </div>
        <div class="pasek-cell">
            <div class="pasek-label">Ryzyka WYS</div>
            <div class="pasek-value">⚠ {liczba_ryzyk}</div>
        </div>
        <div class="pasek-cell">
            <div class="pasek-label">Termin</div>
            <div class="pasek-value">{_esc(termin_widok[:60])}</div>
        </div>
    </div>
""")

        # 3 kolumny: 40/35/25
        if nm_text or kontra_text or audit_report.get('co_poprawic_przed_wysylka'):
            html_parts.append('''
    <div class="pasek-3col">
''')
            # Kolumna 40: najmocniejszy argument
            html_parts.append(f'''
        <div class="pasek-col col-40">
            <div class="pasek-col-header">💪 Najmocniejszy argument</div>
            <div class="pasek-col-body">{_esc(nm_text[:240]) if nm_text else '<em>Brak danych</em>'}</div>
        </div>
''')

            # Kolumna 35: kontrargument
            html_parts.append(f'''
        <div class="pasek-col col-35">
            <div class="pasek-col-header">🛡 Kontrargument przeciwnika</div>
            <div class="pasek-col-body">{_esc(kontra_text[:200]) if kontra_text else '<em>Brak — DanacoContra (czerwony zespół) nieuruchomiona</em>'}</div>
        </div>
''')

            # Kolumna 25: co poprawić
            popr = audit_report.get('co_poprawic_przed_wysylka', [])
            if not isinstance(popr, list):
                popr = []
            html_parts.append('''
        <div class="pasek-col col-25">
            <div class="pasek-col-header">✏ Do poprawy</div>
            <div class="pasek-col-body">''')
            if popr:
                html_parts.append('<ul class="pasek-list">')
                for p in popr[:3]:
                    html_parts.append(f'<li>{_esc(str(p)[:80])}</li>')
                html_parts.append('</ul>')
            else:
                html_parts.append('<em>Bez uwag</em>')
            html_parts.append('''
            </div>
        </div>
    </div>
''')

        # Stopka z linkami do plików raportu
        md_link = ''
        html_link = ''
        try:
            audit_wynik = stan.get("audit_wynik") or {}
            if audit_wynik.get('raport_md_path'):
                md_link = f'<a href="AUDIT_REPORT.md">📄 Raport MD</a>'
            if audit_wynik.get('raport_html_path'):
                html_link = f'<a href="AUDIT_REPORT.html">🌐 Raport HTML</a>'
        except Exception:
            pass

        if md_link or html_link:
            html_parts.append(f'''
    <div class="pasek-stopka">{md_link} {html_link}</div>
''')

        html_parts.append('</div>\n')

    # ── ARSENAŁ ARGUMENTÓW ──
    html_parts.append(_section_start("Arsenał argumentów", len(argumenty)))
    if argumenty:
        for arg in argumenty:
            funkcja = arg.get("funkcja", "")
            css_class = funkcja.replace("ó", "o").replace("ą", "a")
            html_parts.append(f"""
<div class="argument {_esc(css_class)}">
    <div class="arg-header">
        <span class="arg-id">{_esc(arg.get('id', ''))}</span>
        <div class="arg-badges">
            <span class="badge badge-sila">{_esc(arg.get('sila', ''))}</span>
            <span class="badge badge-funkcja">{_esc(funkcja)}</span>
            {'<span class="badge badge-pismo">DO PISMA</span>' if arg.get('do_pisma') == 'TAK' else ''}
        </div>
    </div>
    <div class="arg-tresc">{_esc(arg.get('tresc', ''))}</div>
""")
            sub = arg.get("subsumpcja")
            if sub and any(sub.get(k) for k in ("norma", "fakt", "dowod", "skutek")):
                html_parts.append("""<div class="subsumpcja">""")
                for label, key in [("Norma", "norma"), ("Fakt", "fakt"), ("Dowód", "dowod"), ("Skutek", "skutek")]:
                    val = sub.get(key, "")
                    if val:
                        html_parts.append(f"""
        <div class="subsumpcja-row">
            <div class="subsumpcja-label">{label}:</div>
            <div>{_esc(val)}</div>
        </div>""")
                html_parts.append("</div>")

            if arg.get("autorytet"):
                html_parts.append(f'<div style="margin-top:8px;font-size:13px;color:var(--text-light)">Autorytet: {_esc(arg["autorytet"])}</div>')

            html_parts.append("</div>")
    else:
        html_parts.append('<p style="color:var(--text-light)">Brak argumentów w rejestrze.</p>')
    html_parts.append(_section_end())

    # ── DEKONSTRUKCJA PRZECIWNIKA ──
    html_parts.append(_section_start("Dekonstrukcja stanowiska przeciwnika", len(dekonstrukcja)))
    if dekonstrukcja:
        for d in dekonstrukcja:
            html_parts.append(f"""
<div class="decon-item">
    <div class="decon-claim">Twierdzenie: {_esc(d.get('twierdzenie', ''))}</div>
    <div class="decon-detail"><strong>Podstawa:</strong> {_esc(d.get('podstawa', ''))}</div>
    <div class="decon-detail"><strong>Luki:</strong> {_esc(d.get('luki', ''))}</div>
    <div class="decon-detail"><strong>Sprzeczności:</strong> {_esc(d.get('sprzecznosci', ''))}</div>
    <div class="decon-detail"><strong>Wniosek:</strong> {_esc(d.get('wniosek', ''))}</div>
</div>""")
    else:
        html_parts.append('<p style="color:var(--text-light)">Dekonstrukcja nierozpoczęta.</p>')
    html_parts.append(_section_end())

    # ── ORZECZNICTWO ──
    html_parts.append(_section_start("Rejestr orzecznictwa", len(orz_entries)))
    if orz_entries:
        html_parts.append("""<table class="orz-table">
<tr><th>Sygnatura</th><th>Sąd</th><th>Teza</th><th>Status</th><th>Powiązanie</th></tr>""")
        for o in orz_entries:
            status_color = "var(--green)" if o.get("status_walidacji") in ("ZWALIDOWANE", "ZWALIDOWANE_WEB", "DOSTARCZONE_OPERATOR") else "var(--red)"
            html_parts.append(f"""
<tr>
    <td style="white-space:nowrap;font-weight:600">{_esc(o.get('sygnatura', ''))}</td>
    <td>{_esc(o.get('sad', ''))}</td>
    <td>{_esc(o.get('teza', ''))}</td>
    <td style="color:{status_color};font-weight:600">{_esc(o.get('status_walidacji', ''))}</td>
    <td>{_esc(o.get('argument_id', o.get('issue_id', '')))}</td>
</tr>""")
        html_parts.append("</table>")
    else:
        html_parts.append('<p style="color:var(--text-light)">Brak orzecznictwa w rejestrze.</p>')
    html_parts.append(_section_end())

    # ── OŚ CHRONOLOGICZNA ──
    html_parts.append(_section_start("Oś chronologiczna", len(os_chron)))
    if os_chron:
        html_parts.append('<div class="timeline">')
        for ev in os_chron:
            html_parts.append(f"""
<div class="timeline-item">
    <div class="timeline-date">{_esc(ev.get('data', ''))}</div>
    <div class="timeline-event">{_esc(ev.get('zdarzenie', ''))}</div>
    <div class="timeline-doc">{_esc(ev.get('dokument', ''))}{' — ' + _esc(ev.get('znaczenie', '')) if ev.get('znaczenie') else ''}</div>
</div>""")
        html_parts.append("</div>")
    else:
        html_parts.append('<p style="color:var(--text-light)">Oś chronologiczna pusta.</p>')
    html_parts.append(_section_end())

    # ── NIESPÓJNOŚCI ──
    html_parts.append(_section_start("Rejestr niespójności", len(niespojnosci)))
    if niespojnosci:
        for n in niespojnosci:
            html_parts.append(f"""
<div class="inconsistency">
    <div class="inconsistency-element">{_esc(n.get('element', ''))}</div>
    <div style="font-size:13px"><strong>Wersja A:</strong> {_esc(n.get('wersja_a', ''))}</div>
    <div style="font-size:13px"><strong>Wersja B:</strong> {_esc(n.get('wersja_b', ''))}</div>
    <div style="font-size:13px;margin-top:6px"><strong>Typ:</strong> {_esc(n.get('typ', ''))}</div>
    <div style="font-size:13px"><strong>Znaczenie:</strong> {_esc(n.get('znaczenie', ''))}</div>
    <div style="font-size:13px"><strong>Zastosowanie:</strong> {_esc(n.get('zastosowanie', ''))}</div>
</div>""")
    else:
        html_parts.append('<p style="color:var(--text-light)">Brak zarejestrowanych niespójności.</p>')
    html_parts.append(_section_end())

    # ── FAKTY I DOWODY ──
    html_parts.append(_section_start("Fakty i dowody", len(fakty)))
    if fakty:
        for f in fakty:
            st = f.get("status", "")
            html_parts.append(f"""
<div class="fact-item">
    <div>
        <div style="font-weight:600">{_esc(f.get('fakt', ''))}</div>
        <div style="font-size:13px;color:var(--text-light)">Pro: {_esc(f.get('dowod_pro', ''))} | Contra: {_esc(f.get('dowod_contra', '') or '—')}</div>
    </div>
    <div class="fact-status {_esc(st)}">{_esc(st.upper())} ({_esc(f.get('waga', ''))})</div>
</div>""")
    else:
        html_parts.append('<p style="color:var(--text-light)">Brak ustalonych faktów.</p>')
    html_parts.append(_section_end())

    # ── STRATEGIA ──
    html_parts.append(_section_start("Ścieżki wygrywające i strategia", len(sciezki)))
    if sciezki:
        for i, s in enumerate(sciezki):
            letter = chr(65 + i) if i < 4 else ""
            html_parts.append(f"""
<div class="strategy-path {letter}">
    <div style="font-weight:700;margin-bottom:4px">Ścieżka {letter}: {_esc(s.get('sciezka', ''))}</div>
    <div style="font-size:14px">{_esc(s.get('opis', ''))}</div>
    <div style="font-size:13px;margin-top:6px;color:var(--text-light)">Siła: {_esc(s.get('sila', ''))} | Warunek: {_esc(s.get('warunek', ''))}</div>
</div>""")
    else:
        html_parts.append('<p style="color:var(--text-light)">Strategia nieustalona.</p>')

    rek = stan.get("rekomendacja_strategiczna")
    if rek:
        html_parts.append(f"""
<div style="background:#F0FFF4;border:1px solid #C6F6D5;border-radius:6px;padding:16px;margin-top:12px">
    <div style="font-weight:700;color:var(--green);margin-bottom:4px">Rekomendacja strategiczna</div>
    <div style="font-size:14px">{_esc(rek)}</div>
</div>""")
    html_parts.append(_section_end())

    # ── DIAGNOSTYKA ──
    html_parts.append(_section_start("Diagnostyka siedmiowarstwowa", f"{diag_done}/7"))
    layer_names = {
        "1_formalna": "1. Warstwa formalna",
        "2_proceduralna": "2. Warstwa proceduralna",
        "3_ustrojowa": "3. Warstwa ustrojowa",
        "4_niewaznosc": "4. Nieważność postępowania",
        "5_bezwzgledne": "5. Przesłanki bezwzględne",
        "6_nieoczywiste": "6. Przesłanki nieoczywiste",
        "7_publiczne": "7. Kontrola z urzędu",
    }
    for key, name in layer_names.items():
        layer = diagnostyka.get(key, {})
        done = layer.get("wykonana", False)
        wynik = layer.get("wynik", "")
        html_parts.append(f"""
<div class="diag-layer">
    <div class="diag-name">{name}</div>
    <div class="diag-status {'diag-done' if done else 'diag-pending'}">{'✅' if done else '⏳'}</div>
    <div>{_esc(wynik) if wynik else '<span style="color:var(--text-light)">Niewykonana</span>'}</div>
</div>""")
    html_parts.append(_section_end())

    # ── FOOTER ──
    html_parts.append(f"""
</div>
<div class="footer">
    DANACO LexAI Pro v{VERSION} — Dashboard wygenerowany automatycznie {now} UTC<br>
    Dane odczytane z plików stanu. Następna aktualizacja przy kolejnym zapisie.
</div>
<script>{JS}</script>
</body>
</html>""")

    html_content = "\n".join(html_parts)

    # Zapisz do folderu DANACO
    output_path = danaco_path / "dashboard.html"
    output_path.write_text(html_content, encoding="utf-8")

    return str(output_path)


# ─── Helpers ──────────────────────────────────────────────────────────

def _esc(text: Any) -> str:
    """Escape HTML entities."""
    if text is None:
        return ""
    s = str(text)
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def _section_start(title: str, count: Any) -> str:
    return f"""
<div class="section">
    <div class="section-header">
        <span><span class="toggle">▼</span> {_esc(title)}</span>
        <span class="count">{count}</span>
    </div>
    <div class="section-body">"""


def _section_end() -> str:
    return """    </div>
</div>"""


# ─── CLI ──────────────────────────────────────────────────────────────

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
        print("Usage: generator_dashboard.py --root PATH --sygnatura SYG")
        sys.exit(1)

    path = generate_dashboard(root, syg)
    print(f"✅ Dashboard wygenerowany: {path}")


if __name__ == "__main__":
    main()
