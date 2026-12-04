<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Instalacja Danaco Core CRS v0.6.5

**Wersja:** 0.6.5 (silnik Danaco LexAI Pro 8.3.15)  
**Data release:** 3 maja 2026 r.  
**Liczba modułów:** 14  
**Testy:** 894 PASS

## Architektura paczki

Od v0.6.5 ekosystem dystrybuowany jest w **trzech wariantach**:

| Format | Rozmiar | Plików | Przeznaczenie |
|---|---|---|---|
| `*.skill.zip` | 16 MB | 12 | Skill ZIP do Claude.ai (rekomendowane) |
| `*.tar.gz` | 16 MB | 2544 | Linux/macOS — pełna paczka manualna |
| `*.zip` | 18 MB | 2544 | Windows — pełna paczka manualna |

**Skill ZIP** zawiera dwa archiwa wewnętrzne, które rozpakowują się automatycznie przy pierwszym uruchomieniu:
- `silnik.tar.gz` (426 KB) → `danaco-lexai-pro/` — 14 modułów silnika, 894 testy
- `bazy.tar.gz` (15.9 MB) → `danaco-tools/` — 53 ustawy, 2163 tezy SN/SA, 21 linii orzeczniczych, 34 komentarze, 34 wzory pism, mapa forum sądowego

Architektura auto-unpack pozwala spakować ekosystem w 12 plikach (zamiast 2544) — wymóg formatu skill w Claude.ai.

## Wariant A: Skill ZIP do Claude.ai (rekomendowane)

### 1. Włącz Skills i Code Execution

- **Pro/Max:** `Settings → Capabilities → Skills + Code execution and file creation` → ON
- **Team:** domyślnie włączone na poziomie organizacji
- **Enterprise:** właściciel włącza w `Organization settings → Skills`

### 2. Upload paczki

`Customize → Skills → "+" → "+ Create skill"` → wybierz `danaco-core-crs-v0.6.5.skill.zip`.

Skill pojawi się w liście jako `danaco-core-crs` — toggle ON.

### 3. Pierwsze użycie

W chacie napisz na przykład: *„Mam sprawę cywilną — pomóż mi przygotować pozew o zapłatę 50 000 zł"*. Claude automatycznie:

1. Aktywuje skill na podstawie pola `description` w SKILL.md
2. Wczyta SKILL.md
3. Zobaczy sekcję „Pierwsze uruchomienie"
4. Wywoła `bootstrap.py` rozpakowujący archiwa wewnętrzne (~5 s)
5. Poprowadzi przez pipeline Brief → Proc → Compas → Ratio → Draft → Audit

### Manualny bootstrap (gdy auto-unpack nie zadziałał)

```bash
cd /mnt/skills/user/danaco-core-crs/
python3 bootstrap.py
```

Output:
```
✓ Rozpakowane:
  - silnik.tar.gz → danaco-lexai-pro/
  - bazy.tar.gz → danaco-tools/
✓ Bootstrap zakończony pomyślnie.
```

## Wariant B: Pełna paczka tar.gz (Linux/macOS)

```bash
# 1. Rozpakuj
cd /mnt/skills/user/
tar -xzf /sciezka/do/danaco-core-crs-v0.6.5.tar.gz

# 2. Weryfikacja integralności (opcjonalna)
cd danaco-core-crs/
python3 verify_manifest.py

# 3. Smoke test silnika
cd danaco-lexai-pro/
python3 -m pytest testy/ -q --tb=no
# Oczekiwany wynik: 894 passed, 1 skipped
```

## Wariant C: Pełna paczka ZIP (Windows)

```powershell
Expand-Archive -Path danaco-core-crs-v0.6.5.zip -DestinationPath C:\skills\user\
cd C:\skills\user\danaco-core-crs
python verify_manifest.py
```

## Zależności Python

```bash
pip install -r requirements.txt
```

Główne pakiety: `pyyaml`, `python-docx`, `pytest` (do testów). Python 3.10+ (testowane na 3.12).

DanacoDraft nie tworzy pliku pisma: plik pisma (PDF) tworzy wyłącznie generator PDF e-kancelaria.app (`services/e-kancelaria/pdf-generator`), wywoływany przez witrynę i Workera (decyzja właściciela z 08.10.2026).

## Pierwsza komenda po instalacji

Każda sesja robocza zaczyna się od:

```bash
python3 /mnt/skills/user/danaco-core-crs/danaco-lexai-pro/workflow.py status --sygnatura "<sygnatura>"
```

Workflow zwraca aktualny etap pipeline'u, następny moduł i ścieżkę do jego instrukcji.

Dla nowej sprawy bez sygnatury:

```bash
python3 workflow.py dashboard         # zbiorczy widok wszystkich spraw
python3 workflow.py list-projects     # lista spraw w vault
```

## Aktywacja skill w Claude.ai

Skill aktywuje się automatycznie na podstawie pola `description` w SKILL.md. Wystarczy napisać dowolne z:

- *„Mam sprawę cywilną o zapłatę 87 500 zł"*
- *„Pomóż mi napisać apelację od wyroku SR"*
- *„Analiza akt sprawy II K 100/26"*
- *„Strategia procesowa dla sprawy administracyjnej"*
- *„Wniosek egzekucyjny dla wyroku I C 200/25"*
- *„Plan przesłuchań świadka"*
- *„Mowa końcowa w sprawie karnej"*

Pełna lista wyzwalaczy w polu `description` SKILL.md (≈800 znaków, 30+ słów-kluczy).

## Lokalizacja po instalacji

```
/mnt/skills/user/danaco-core-crs/
```

Vault danych operatora (poza skill):

```
/mnt/user-data/dane/<znormalizowana-sygnatura>/
├── stan_sprawy.json
├── _checkpoint_po-{brief,proc,compas,ratio,draft,audit}.json
└── pisma/v{1,2,...}/draft.json
```

## Test po instalacji

```bash
cd /mnt/skills/user/danaco-core-crs/danaco-lexai-pro/
python3 -m pytest testy/ -q --tb=no
```

Oczekiwany wynik: `894 passed, 1 skipped` w ~17–20 s.

## Rollback

```bash
cd /mnt/skills/user/danaco-core-crs
git reset --hard 2db6948  # baseline 8.3.1, 739 testów (v0.5.1)
```

Albo w Claude.ai UI: `Customize → Skills → danaco-core-crs → Delete`, potem upload starszej wersji `*.skill.zip`. Tag `v0.6.5` w repozytorium pozwala wrócić do tej wersji w dowolnym momencie.

## Wsparcie

**Operator:** adw. Dariusz Naharnowicz.

W razie problemów: `git log --oneline` w katalogu po instalacji pokaże historię commitów release v0.6.5.
