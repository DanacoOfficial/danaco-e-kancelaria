---
name: assets-overview
description: Omówienie katalogu assets/ — trzy szablony fizyczne (szablon_pism.docx, szablon_pism_krotkich.docx, danaco_logo.png) dla dwóch strumieni brandingu: pismo procesowe operatora i artefakty analityczne Danaco Core CRS. Wskazuje właściwą specyfikację (references/szablony-i-papeteria.md) i dokumentuje rozbieżność ze ścieżką faktycznie wczytywaną przez silnik w engine/danaco-lexai-pro/danaco_draft/assets/, wymagającą decyzji właściciela o synchronizacji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# assets/ — Szablony dokumentów pluginu Danaco Core CRS

> Warstwa: zasoby fizyczne (binarne). Odpowiednik metodyczny: [`../references/szablony-i-papeteria.md`](../references/szablony-i-papeteria.md).
> Pozycja w architekturze: master doc "danaco-core-crs 1.0 — projekt nowej architektury pluginu", §12 ASSETS/.

## Co tu jest

| Plik | Rola | Branding |
|---|---|---|
| `szablon_pism.docx` | Fizyczny szablon pisma procesowego **PEŁNEGO** (sekcje A–G) — papier operatora, z komentarzami redakcyjnymi w miejscach sekcji | OPERATORA (STRUMIEŃ B) |
| `szablon_pism_krotkich.docx` | Fizyczny szablon pisma procesowego **SKRÓCONEGO** (sekcje A–D) — papier operatora | OPERATORA (STRUMIEŃ B) |
| `danaco_logo.png` | Logo marki Danaco Core, używane w nagłówku artefaktów analitycznych (Karta sprawy, Mapa sprawy, Analiza prawna, Memorandum) | DANACO CORE CRS (STRUMIEŃ A) |

## Dwa strumienie brandingu (kontekst obowiązkowy przed użyciem)

System generuje dwie rozłączne klasy dokumentów o różnym brandingu (pełna specyfikacja: [`../references/szablony-i-papeteria.md`](../references/szablony-i-papeteria.md) §1–§1a):

- **STRUMIEŃ A — artefakty Danaco (TYPE 1–5)**: Karta sprawy, Mapa sprawy, Analiza prawna, Memorandum/dossier, Draft pisma (roboczy, z watermarkiem „DRAFT — do zatwierdzenia"). Generowane programowo przez `generatory_artefaktow.py` (branding hardcoded, logo z tego katalogu) — **NIE wypełniają** plików `szablon_pism*.docx`.
- **STRUMIEŃ B — pismo procesowe finalne (TYPE 6)**: dokument składany w sądzie pod firmą i odpowiedzialnością operatora, POZA rdzeniem brandingu Danaco. To właśnie ten strumień fizycznie wypełnia `szablon_pism.docx` / `szablon_pism_krotkich.docx`.

Rozstrzygnięcie właściciela z 29.06.2026 (`szablony-i-papeteria.md` §1): Draft pisma (TYPE 5) NIGDY nie używa szablonu operatora — zostaje w torze Danaco aż do akceptu, dopiero potem jest pisany na nowo (nie 1:1) na papierze operatora jako TYPE 6.

## ⚠ Rozbieżność katalog pluginu ↔ ścieżka wczytywana przez silnik

Ten katalog (`assets/`, w katalogu głównym wtyczki) jest fizyczną lokalizacją opisaną przez `references/szablony-i-papeteria.md` §5 jako źródło szablonów operatora. **W praktyce silnik (`engine/danaco-lexai-pro/danaco_draft/generator_pism.py:33-36`) nie czyta z tego katalogu** — wczytuje własną kopię z `engine/danaco-lexai-pro/danaco_draft/assets/szablon_pism_obszerne.docx` i `szablon_pism_krotkie.docx` (ścieżka: `Path(__file__).resolve().parent / "assets"`, czyli katalog wewnątrz `danaco_draft/`, nie ten).

Zweryfikowane rozmiary plików (stan na 01.07.2026) — pliki NIE są bajtowo identyczne, więc to nie jest zwykłe zdublowanie:

| Lokalizacja | pełne (A–G) | skrócone (A–D) |
|---|---|---|
| `assets/` (ten katalog) | `szablon_pism.docx` — 40 114 B | `szablon_pism_krotkich.docx` — 39 272 B |
| `engine/danaco-lexai-pro/danaco_draft/assets/` (faktycznie wczytywane) | `szablon_pism_obszerne.docx` — 39 561 B | `szablon_pism_krotkie.docx` — 38 403 B |
| `engine/danaco-tools/docxgen/szablony/` (referowane wyłącznie przez `engine/danaco-lexai-pro/testy/test_narzedzia.py:7`) | `szablon_pism_obszerne.docx` — 35 338 B | `szablon_pism_krotkie.docx` — 34 731 B |

Dodatkowo w `engine/danaco-lexai-pro/danaco_studio/szablony_docx/` leżą jeszcze dwie kopie z nazwami zawierającymi spacje (`szablon pism.docx` — 40 114 B, `szablon pism krótkich.docx` — 39 272 B) — te są **bajtowo identyczne** z plikami w tym katalogu (`assets/`), ale nie są odczytywane przez żaden kod poza sąsiadującym `danaco_logo.png` (który generatory_artefaktow.py:26 faktycznie wczytuje). Te dwie kopie DOCX w `danaco_studio/szablony_docx/` są zatem martwe — nie ma do nich żadnego odwołania w kodzie.

**Do rozstrzygnięcia przez właściciela** (nie rozstrzygnięte jednostronnie w tej edycji — wykracza poza zakres `assets/`, dotyka `engine/danaco-lexai-pro/danaco_draft/`):
1. Czy `danaco_draft/assets/*.docx` ma zostać zsynchronizowany z (lub zastąpiony przez) ten katalog, żeby był jeden fizyczny plik prawdy zamiast trzech dryfujących kopii?
2. Czy dwie martwe kopie DOCX w `danaco_studio/szablony_docx/` (nazwy ze spacjami) można usunąć?
3. Czy `engine/danaco-tools/docxgen/szablony/` to osobna, świadomie utrzymywana ścieżka testowa, czy kolejny martwy relikt do usunięcia razem z `engine/danaco-lexai-pro/testy/test_narzedzia.py`?

## Powiązania

- Metodyka i pełna specyfikacja papeterii: [`../references/szablony-i-papeteria.md`](../references/szablony-i-papeteria.md)
- Wzorce treściowe (co ma się znaleźć w sekcjach A–G/A–D): [`../references/wzor-pisma-pelnego.md`](../references/wzor-pisma-pelnego.md), [`../references/wzor-pisma-krotkiego.md`](../references/wzor-pisma-krotkiego.md)
- Moduł generujący pismo finalne: [`../stages/redakcja/modules/danaco-mod-pismo.md`](../stages/redakcja/modules/danaco-mod-pismo.md) (M5)
- Kod faktycznie wczytujący szablony operatora: `engine/danaco-lexai-pro/danaco_draft/generator_pism.py`, `docx_bridge.py`
- Kod wczytujący logo Danaco (artefakty TYPE 1–4): `engine/danaco-lexai-pro/danaco_studio/generatory_artefaktow.py:26`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
