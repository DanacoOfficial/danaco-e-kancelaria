#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — pack_check.py
Walidator struktury paczki przed pakowaniem do archiwum.

Sprawdza:
  - obecność wszystkich wymaganych plików (z version.json)
  - brak plików śmieciowych (__pycache__, .pyc) — BLOKUJE gotowość
  - spójność wersji między SKILL.md (brak version=OK), version.json, agents/openai.yaml
  - spójność pól między schematami JSON a skryptami
  - zgodność README z wersją i liczbą testów
  - brak starych assetów

Logika gotowości:
  READY  = brak błędów BLOCK + brak śmieci
  WARN   = są ostrzeżenia ale brak blokerów
  BLOCKED = jakikolwiek błąd BLOCK lub śmieci nieusunięte

Użycie:
    python skrypty/pack_check.py
    python skrypty/pack_check.py --fix        (usuń śmieci automatycznie)
    python skrypty/pack_check.py --root /ścieżka
"""
from __future__ import annotations
import argparse, json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).parent.parent


def check_required_files(root: Path, manifest: dict) -> list[str]:
    errors = []
    for f in manifest.get("required_files", []):
        if not (root / f).exists():
            errors.append(f"BRAK: {f}")
    return errors


def check_junk_files(root: Path) -> list[Path]:
    junk = []
    for pat in ["**/__pycache__", "**/__pycache__/**", "**/.pytest_cache",
                "**/.pytest_cache/**", "**/*.pyc", "**/*.pyo", "**/*.bak",
                "**/*backup*", "**/*.tmp"]:
        for p in root.glob(pat):
            if p.is_file() or (p.is_dir() and '__pycache__' in p.name):
                junk.append(p)
    # Deduplicate
    seen, unique = set(), []
    for p in junk:
        if str(p) not in seen:
            seen.add(str(p))
            unique.append(p)
    return unique


def check_version_consistency(root: Path) -> list[str]:
    errors = []
    vpath = root / "version.json"
    if not vpath.exists():
        return ["BRAK: version.json"]
    v   = json.loads(vpath.read_text())
    ver = v.get("version", "")

    # ENGINE.md — frontmatter musi NIE zawierać pola 'version' (BŁĄD jeśli ma)
    skill_text = (root / "ENGINE.md").read_text() if (root / "ENGINE.md").exists() else ""
    fm_match   = re.search(r'^---\n(.*?)^---', skill_text, re.DOTALL | re.MULTILINE)
    if fm_match:
        fm_block = fm_match.group(1)
        if re.search(r'^\s*version\s*:', fm_block, re.MULTILINE):
            errors.append("ENGINE.md zawiera niedozwolone pole 'version' w frontmatter")
        if re.search(r'^\s*triggers\s*:', fm_block, re.MULTILINE):
            errors.append("ENGINE.md zawiera niedozwolone pole 'triggers' w frontmatter")
        allowed = re.findall(r'^(\w+)\s*:', fm_block, re.MULTILINE)
        bad = [f for f in allowed if f not in ('name', 'description')]
        if bad:
            errors.append(f"SKILL.md niedozwolone pola frontmatter: {bad}")

    # agents/openai.yaml
    agent = (root / "agents/openai.yaml").read_text() if (root / "agents/openai.yaml").exists() else ""
    agent_ver = re.search(r'version:\s*["\']?(\S+?)["\']?\s*$', agent, re.MULTILINE)
    if agent_ver and agent_ver.group(1) != ver:
        errors.append(f"agents/openai.yaml ({agent_ver.group(1)}) ≠ version.json ({ver})")

    return errors


def check_readme_sync(root: Path, manifest: dict) -> list[str]:
    """Sprawdź że README jest zsynchronizowany z wersją i rzeczywistością."""
    warnings = []
    readme_path = root / "README.md"
    if not readme_path.exists():
        return ["BRAK: README.md"]

    readme   = readme_path.read_text()
    ver      = manifest.get("version", "")
    ver_base = ver.rsplit('.', 1)[0] if ver else ""  # np. "3.2" z "3.2.0"

    # Sprawdź wersję
    if ver and ver not in readme and ver_base not in readme:
        warnings.append(f"README nie zawiera wersji {ver} — zaktualizuj")

    # Sprawdź liczbę testów
    test_files = list((root / "tests").glob("test_*.py")) if (root / "tests").exists() else []
    if test_files:
        # Policz rzeczywiste testy
        try:
            result = subprocess.run(
                [sys.executable, "-m", "pytest", str(root / "tests"), "--collect-only", "-q"],
                capture_output=True, text=True, cwd=str(root)
            )
            total_line = re.search(r'(\d+) test', result.stdout)
            if total_line:
                actual_tests = int(total_line.group(1))
                # Szukaj liczby testów w README
                readme_counts = re.findall(r'(\d+)\s+test', readme, re.IGNORECASE)
                if readme_counts:
                    readme_max = max(int(c) for c in readme_counts)
                    if abs(readme_max - actual_tests) > 5:
                        warnings.append(
                            f"README podaje ~{readme_max} testów, "
                            f"faktycznie jest {actual_tests} — zaktualizuj"
                        )
        except Exception:
            pass

    # Sprawdź liczbę skryptów
    actual_scripts = len(list((root / "skrypty").glob("*.py"))) if (root / "skrypty").exists() else 0
    script_counts = re.findall(r'(\d+)\s+skrypt', readme, re.IGNORECASE)
    if script_counts:
        readme_scripts = int(script_counts[0])
        if abs(readme_scripts - actual_scripts) > 2:
            warnings.append(
                f"README podaje {readme_scripts} skryptów, faktycznie jest {actual_scripts}"
            )

    return warnings


def check_schema_script_consistency(root: Path) -> list[str]:
    errors = []
    inv_schema = root / "schematy/inwentaryzacja.schema.json"
    inv_script = root / "skrypty/build_inventory.py"
    if inv_schema.exists() and inv_script.exists():
        schema = json.loads(inv_schema.read_text())
        script = inv_script.read_text()
        required = (schema.get("properties", {}).get("documents", {})
                    .get("items", {}).get("required", []))
        for field in required:
            if f"'{field}'" not in script and f'"{field}"' not in script:
                errors.append(f"Schema '{field}' nie walidowane w build_inventory.py")
    return errors


def check_no_old_assets(root: Path) -> list[str]:
    warnings = []
    old_names = ["danaco_core_v3", "DANACO_CORE_v3", "pvp_v1", "_deprecated", "_old"]
    for f in root.rglob("*"):
        if any(n in f.name.lower() for n in old_names):
            warnings.append(f"Możliwy stary asset: {f.relative_to(root)}")
    return warnings


def fix_junk(junk: list[Path]) -> int:
    import shutil
    removed = 0
    for p in sorted(set(junk), key=lambda x: len(str(x)), reverse=True):
        try:
            if p.exists():
                if p.is_dir():
                    shutil.rmtree(p, ignore_errors=True)
                else:
                    p.unlink(missing_ok=True)
                removed += 1
        except Exception:
            pass
    return removed


def run_checks(root: Path, fix: bool = False) -> bool:
    manifest_path = root / "version.json"
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}

    errors:   list[str] = []   # BLOCK — uniemożliwiają publikację
    warnings: list[str] = []   # WARN — nie blokują, ale wymagają uwagi
    has_junk = False

    print(f"\n{'='*58}")
    print(f"  DANACO PACK_CHECK v{manifest.get('version','?')}")
    print(f"  Root: {root}")
    print(f"{'='*58}\n")

    # 1. Wymagane pliki
    missing = check_required_files(root, manifest)
    if missing:
        print(f"❌ Brakujące pliki ({len(missing)}):")
        for m in missing:
            print(f"   {m}")
        errors.extend(missing)
    else:
        print(f"✅ Wymagane pliki: {len(manifest.get('required_files', []))} obecnych")

    # 2. Śmieci — BLOKUJĄ gotowość
    junk = check_junk_files(root)
    if junk:
        has_junk = True
        print(f"\n❌ Pliki śmieciowe ({len(junk)}) — BLOKUJĄ gotowość:")
        for j in junk[:8]:
            print(f"   {j.relative_to(root)}")
        if len(junk) > 8:
            print(f"   ... i {len(junk)-8} więcej")
        if fix:
            removed = fix_junk(junk)
            # Sprawdź ponownie
            junk_after = check_junk_files(root)
            has_junk = bool(junk_after)
            print(f"   → Usunięto {removed} elementów | Pozostało: {len(junk_after)}")
            if not junk_after:
                has_junk = False
                print(f"   ✅ Śmieci wyczyszczone")
        else:
            print(f"   → Uruchom z --fix żeby usunąć automatycznie")
    else:
        print(f"✅ Brak plików śmieciowych")

    # 3. Spójność wersji
    ver_errors = check_version_consistency(root)
    if ver_errors:
        print(f"\n❌ Spójność wersji ({len(ver_errors)}):")
        for e in ver_errors:
            print(f"   {e}")
        errors.extend(ver_errors)
    else:
        print(f"✅ Wersje spójne ({manifest.get('version','?')})")

    # 4. Synchronizacja README
    readme_warns = check_readme_sync(root, manifest)
    if readme_warns:
        print(f"\n⚠️  README ({len(readme_warns)}):")
        for w in readme_warns:
            print(f"   {w}")
        warnings.extend(readme_warns)
    else:
        print(f"✅ README zsynchronizowany")

    # 5. Spójność schematów
    schema_errors = check_schema_script_consistency(root)
    if schema_errors:
        print(f"\n⚠️  Schematy ({len(schema_errors)}):")
        for e in schema_errors[:3]:
            print(f"   {e}")
        warnings.extend(schema_errors)
    else:
        print(f"✅ Schematy spójne ze skryptami")

    # 6. Stare assety
    old_warns = check_no_old_assets(root)
    if old_warns:
        print(f"\n⚠️  Możliwe stare assety: {len(old_warns)}")
        warnings.extend(old_warns)

    # ── Wynik końcowy ──────────────────────────────────────────────────────────
    print(f"\n{'='*58}")
    all_ok = not errors and not has_junk
    if all_ok and not warnings:
        print(f"  ✅ PACZKA GOTOWA DO PUBLIKACJI")
    elif all_ok and warnings:
        print(f"  ⚠️  GOTOWA Z OSTRZEŻENIAMI ({len(warnings)} uwag)")
    else:
        reasons = []
        if errors:   reasons.append(f"{len(errors)} błędów")
        if has_junk: reasons.append("śmieci nieusunięte")
        print(f"  ❌ ZABLOKOWANA — {', '.join(reasons)}")
        print(f"     Uruchom: python skrypty/pack_check.py --fix")
    print(f"{'='*58}\n")

    return all_ok


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="DANACO — walidator struktury paczki")
    p.add_argument("--root", default=str(ROOT))
    p.add_argument("--fix",  action="store_true", help="Usuń śmieci automatycznie")
    args = p.parse_args()
    ok = run_checks(Path(args.root), fix=args.fix)
    sys.exit(0 if ok else 1)
