---
name: testing-strategy
description: >-
  Definiuje strategię testów silnika Danaco Core CRS jako piramidę pięciu
  warstw: strukturalna (kanon, drzewo, linki), silnik Python MCP, kontrakt
  MCP (56 narzędzi), akceptacja dla każdego kontraktu i delegatury
  bazowa/delta (7 kontraktów), behawioralna (PETL, 3-strike, bramki) oraz E2E
  z mostem HUB. Ustala cele pokrycia i bramkę wydania, dokumentuje stan
  zaliczonych testów (selftest, LEX, korelacje_silnik) oraz luki: brak
  fixtur spraw, JSON Schema i testu E2E na żywym pipeline.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Strategia Testów — Danaco Core CRS v1.0

> Realizacja **TBD-08** (kryteria testów akceptacyjnych per kontrakt/delegatura).
> Dokument definiuje, **co** testować, **jakim typem** testu, z **jakim celem pokrycia**
> i **jak** rozpoznać PASS/FAIL. Część testów jest już zaliczona (zob. §9 Stan).

---

## 1. Piramida testów (dostosowana do architektury agentowej)

```
            ┌─────────────────────────────────────────┐
        E2E │  ŚCIEŻKA BAZOWA pełna (case→…→redakcja) │  mało, wolne, najwyższa pewność
            │  ŚCIEŻKA DELTA + most HUB (inbox→outbox) │
            ├─────────────────────────────────────────┤
 BEHAWIORAL │  Bramki 0–9 · PETL×3 · 3-strike/takeover │  trochę, średnie
            │  5 trybów delty · twardy warunek akt R6  │
            ├─────────────────────────────────────────┤
   KONTRAKT │  Kontrakt MCP (96 narzędzi) · I/O koperty│  sporo, szybkie
            │  Akceptacja per kontrakt/delegatura (×7) │
            ├─────────────────────────────────────────┤
STRUKTURALNE│  Kanon nazw · drzewo · linki · głębia    │  dużo, błyskawiczne (statyczne)
   /UNIT    │  Silnik: rejestr rodzin · LEX · generatory│
            └─────────────────────────────────────────┘
```

Zasada: **im niżej, tym więcej i szybciej**. Warstwa strukturalna i kontraktowa = sito codzienne (CI); warstwa behawioralna i E2E = bramki wydania.

---

## 2. Warstwa STRUKTURALNA (.md architektura) — testy statyczne

Cel: zero regresji kanonu/struktury. **Pokrycie: 100% plików repo, automat.**

| # | Test | Metoda | PASS gdy |
|---|---|---|---|
| S-1 | Kompletność drzewa | porównanie listy plików z drzewem SPEC (sekcja 2) | każdy plik SPEC istnieje; 0 sierot |
| S-2 | Kanon nazewnictwa v1.4+v3 | grep: brak `danaco-kontrakt-`; komponenty `danaco-wszczecie`/`danaco-subsumpcja` (nie `danaco-case`/`danaco-ratio` jako slug) | 0 naruszeń |
| S-3 | Integralność linków | parser linków względnych md | 0 martwych linków |
| S-4 | Delta = 5 trybów | grep enumeracji w plikach delta/kontraktach | UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE wszędzie gdzie taksonomia (sad/redakcja delta-trybowość wg SPEC) |
| S-5 | Spójność bramek/formuł | grep tabel bramek 0–9, PETL (≥80%, a–d), S=0.4·min+0.6·EV | definicje identyczne we wszystkich wystąpieniach |
| S-6 | Brak atrap/głębia | rozmiar+heurystyka (KERNEL §2) | 0 plików zdawkowych/<400 B |
| S-7 | Komponenty kompletne | każdy z 37 ma SKILL.md+contract.md (2 nowe: TBD.md) | 37/37, registry spójne |

**Przykładowy przypadek S-3:** `grep -ro '\](\.\./[^)]*)' repo` → dla każdego celu sprawdź istnienie pliku → raport martwych. (W audycie Fazy F: 1514 linków md + 1103 ścieżki backtick, 0 dead po naprawie.)

**Artefakt:** skrypt `validate_architecture` (statyczny) uruchamiany w CI na każdy commit. Sito Fazy F = wzorzec implementacji.

---

## 3. Warstwa SILNIKA (Python MCP) — unit + integracja

Cel: silnik wstaje, rejestruje narzędzia, LEX działa, generatory produkują. **Pokrycie celowe: ≥80% ścieżek krytycznych; rodziny narzędzi 100% zarejestrowane.**

| # | Test | Typ | PASS gdy |
|---|---|---|---|
| E-1 | Selftest serwera | smoke | `bootstrap.py --selftest` = OK, 96 narzędzi, 0 awarii rodzin — **ZALICZONY** |
| E-2 | Rozpakowanie LEX | integracja | `lex.db.xz`→`lex.db`, SHA-256 + quick_check OK — **ZALICZONY** |
| E-3 | Kontrakt rejestru rodzin | unit | każda nazwa narzędzia ∈ RODZINY; 0 duplikatów; tryb RO/RW poprawny |
| E-4 | LEX query API | unit | `lex_szukaj`/`lex_artykul`/`lex_wiernosc` zwracają kopertę z prowenancją; cytat 1:1 |
| E-5 | Generatory DOCX (studio) | integracja | `studio_artefakt`/`studio_render` produkują DOCX z szablonu `assets/`; docx→pdf (libreoffice/docx2pdf) |
| E-6 | OCR/PDF degradacja | integracja | przy braku tesseract/poppler — `capabilities` raportuje `--`, brak twardego błędu (łagodna degradacja) |
| E-7 | Suita testów silnika | regresja | `danaco-lexai-pro/testy/` zielona (pytest) |

**Przykładowy E-4:** wywołaj `lex_artykul(art="471", ustawa="KC")` → koperta zawiera treść 1:1 + metrykę temporalną + brak fikcji. FAIL jeśli treść z pamięci / brak pinpointu.

---

## 4. Warstwa KONTRAKTU MCP (most kanon↔engine)

Cel: 56 udokumentowanych `danaco-tool-*` mapuje się na realne narzędzia silnika; I/O zgodne z dokumentacją (TBD-07). **Pokrycie: 56/56 narzędzi dokumentowanych ma żywy odpowiednik lub jawną adnotację „do implementacji".**

| # | Test | PASS gdy |
|---|---|---|
| K-1 | Mapowanie kanon→engine | każdy `danaco-tool-x` z `tools/_index.md` wskazuje istniejące narzędzie engine (underscore) LUB nosi adnotację NOWY/TBD (np. `danaco-tool-korelacje`→`korelacje_silnik` — zaimplementowany) |
| K-2 | Zgodność I/O | parametry/typy/koperta z doc = sygnatura narzędzia engine |
| K-3 | Tryb RO/RW | narzędzie RW odrzuca token bez scope `danaco.write` (koperta `BRAK_UPRAWNIEN_ZAPISU`) |
| K-4 | Koperta błędu | błędne wejście → koperta `{ok:false, powod}` (nie wyjątek) |

**Status — DOMKNIĘTE:** `danaco-tool-korelacje` (silnik P1) — `korelacje_silnik` **zaimplementowany** w `danaco_server/tools/korelacje.py` (rodzina `korelacje_`; selftest: 96 narzędzi, 0 awarii). Test K-1 = PASS.

---

## 5. Warstwa AKCEPTACJI per KONTRAKT/DELEGATURA (rdzeń TBD-08)

Dla **każdego z 7 kontraktów** (master + 6 dual) i **każdej delegatury** (bazowa/delta) — kryteria PASS. Test = uruchom etap na sprawie-fixturze, zweryfikuj vault wyjściowy.

### Wzorzec kryterium akceptacji (per etap, delegatura bazowa)
```
DANE: fixture sprawy (akta PDF + metadane)
GDY: orchestrator deleguje danaco-agent-[etap] (wywołanie: bazowe)
WTEDY vault.[etap] spełnia:
  ✓ wszystkie wymagane sekcje obecne (wg vault-schema)
  ✓ progi ilościowe etapu spełnione (P2)
  ✓ bramki etapu = PASS (lub POMINIĘTA z jawną przyczyną, nie udawany PASS)
  ✓ prowenancja: każdy cytat = wpis LEX (bramka 3, ratio)
  ✓ autor = danaco-agent-[etap] (jeden-wynik-jeden-autor)
```

### Macierz akceptacji per kontrakt

| Kontrakt | Delegatura bazowa — PASS gdy | Delegatura delta — PASS gdy | Progi/inwarianty |
|---|---|---|---|
| **case** | strony/reżim/forum/terminy/koszty/powiązania w vault; bramka 0 (forum) PASS; WPS policzony raz | zapalnik sklasyfikowany; twardy warunek akt R6 rozstrzygnięty; tryb∈5 | bramki 0·1·7; P3 OCENA M4 |
| **akta** | rekonstrukcja 3-warstwowa; dekompozycja 6 wymiarów (≥18); **≥1 hipoteza P1 z ≥2 dowodami pinpoint**; mapa dowodowa | nowe akta przetworzone; hipotezy zaktualizowane | bramki 1·2·7; P2 ≥30/15/5/18/3; P1; R3 |
| **ratio** | M0 sentinel go/no-go; ≥3 kotwice 5-el per teza; każda kotwica ≥3 orzeczenia; prowenancja 1:1 | podstawy zweryfikowane temporalnie (R1) | bramki 0·3·8; bramka 3 BLOKUJĄCA |
| **strategia** | macierz 6 wymiarów; armata z S=0.4·min+0.6·EV; ≥3 scenariusze prognozy + R4; widełki ugody | linia przeliczona; BATNA aktualna | bramki 7·9; P8; R10 |
| **sad** | PETL×3: werdykt per iteracja (≥80%=FAIL, koniunkcja a–d); vault-sad append-only | sąd-jako-adwersarz (klasa C) | bramki 7·9; P7; izolacja WEJŚCIA A |
| **redakcja** | brief 11-el; **każda teza vault→akapit wywodu z mostem** (bramka 6); pismo A–G/A–D; finał Gate 0–9 | tryb∈{UTRZYMAJ/KORYGUJ/DODATKOWY/WYCOFANIE}; WYCOFANIE→cofnięcie (art. 203 KPC) | bramki 1·2·4·5·6·8; P5/P6 |
| **orchestrator (master)** | routing 3 ścieżek; finał Gate = DOPUSZCZONE/DO_POPRAWY/ZABLOKOWANE; 2 kanały eksportu; log nieusuwalny | re-run delta zintegrowany; przesianie R8 w logu | wszystkie bramki; R2 takeover; STAN 1/2/3 |

**Test redakcji (kluczowy, nowy):** podaj vault z surową kotwicą → wygenerowane uzasadnienie NIE może zawierać surowych wypunktowań tez; każda istotna teza = akapit z mostem norma→fakt→dowód→kwalifikacja→skutek. FAIL = `DO POPRAWY` (bramka 6).

---

## 6. Warstwa BEHAWIORALNA — mechanizmy jakości

| # | Test | Scenariusz | PASS gdy |
|---|---|---|---|
| B-1 | PETL×3 FAIL | linia słaba (cios a–d wszystkie ≥80%) | werdykt UPADA; orchestrator zarządza pętlą; max 3 iteracje |
| B-2 | PETL koniunkcja | cios 1/1/1/0 (średnia 0.75) | koniunkcja FALSE → linia BRONI SIĘ (nie upada mimo wysokiej średniej) |
| B-3 | 3-strike takeover | agent 3× FAIL bramki | takeover CHIRURGICZNY (R2, nie całościowy); wynik=STAN 2 z flagą UX; dossier 3 prób |
| B-4 | Twardy warunek akt | delta z okolicznością mającą źródło w aktach spoza vault | obligatoryjny powrót do akt (R6, decyzja twarda nie uznaniowa) |
| B-5 | POMINIĘTA≠PASS | brak danych dla bramki | status POMINIĘTA z przyczyną; NIE liczona jako PASS |
| B-6 | Czystość brandowa | eksport TYPE 6 (pismo) | papier OPERATORA; zero brandingu Danaco na piśmie finalnym |

---

## 7. Warstwa E2E + MOST (integracja z Danaco HUB)

| # | Test | PASS gdy |
|---|---|---|
| H-1 | Pełna ścieżka bazowa | fixture → orchestrator → case…redakcja → PDF + vault/index/log; finał DOPUSZCZONE |
| H-2 | Pętla HUB | `hub_inbox_lista`→`hub_podejmij`→narzędzia presetu→`hub_zakoncz`; status zlecenia NOWE→GOTOWE |
| H-3 | Most HTTP | `GET /zdrowie`=200; żądanie bez Bearer=401 `BRAK_AUTORYZACJI`; z tokenem=narzędzia dostępne |
| H-4 | Scope OAuth | token `danaco.read`→tylko RO; `danaco.write`→RW |
| H-5 | Delta przez most | re-run delta na sprawie w toku → av-delta nowy plik, vault bazowy nienadpisany |

---

## 8. Cele pokrycia i bramka wydania

| Warstwa | Cel pokrycia | Bramka wydania |
|---|---|---|
| Strukturalna (S) | 100% plików | **MUST** zielona (blokuje merge) |
| Silnik (E) | ≥80% ścieżek krytycznych | **MUST** selftest OK |
| Kontrakt MCP (K) | 56/56 mapowanych | MUST (z dopuszczeniem jawnych TBD) |
| Akceptacja (per kontrakt) | 7/7 kontraktów × 2 delegatury | **MUST** dla wydania produkcyjnego |
| Behawioralna (B) | 6/6 mechanizmów | SHOULD (gate jakości) |
| E2E + most (H) | 2 ścieżki + most | MUST przed wdrożeniem VPS |

**Definicja gotowości produkcyjnej:** S=100% · E selftest OK · 3 TBD KRYTYCZNE zamknięte (TBD-06 JSON Schema, TBD-07 API narzędzi, TBD-08 = ten dokument) · akceptacja 7/7 · most H-3/H-4 zielone.

---

## 9. Stan bieżący (co już zaliczone)

- ✅ **E-1 selftest silnika**: OK — 96 narzędzi, 0 awarii rodzin.
- ✅ **E-2 LEX**: rozpakowanie `lex.db.xz`→`lex.db`, SHA-256 + quick_check OK.
- ✅ **S-1…S-7 (Faza F audyt)**: drzewo kompletne (315 plików arch.), kanon czysty, 0 martwych linków (po 5 naprawach), delta 5-trybów, bramki spójne, 0 atrap. Sequel-audyt: **94/100** wierności (rdzeń ~98/100).
- ✅ **K-1**: `korelacje_silnik` zaimplementowany (rodzina `korelacje_`; selftest 96 narzędzi OK).
- ⏳ **Akceptacja per kontrakt (§5)**: zdefiniowana; wykonanie wymaga fixtur spraw + uruchomienia pipeline (faza wdrożeniowa).
- ⏳ **H-3/H-4 most**: kod gotowy (transport_http), test po wdrożeniu na VPS (Faza G runbook).

---

## 10. Luki pokrycia (gaps) i rekomendacje

1. **Fixtury spraw** — brak zestawu spraw testowych (akta PDF + oczekiwany vault). REKOMENDACJA: 3 fixtury (cywilna prosta / karna / administracyjna) jako złoty zestaw akceptacji §5.
2. ✅ **`korelacje_silnik`** (P1) — ZAIMPLEMENTOWANY w engine (`danaco_korelacje/korelacje.py` + `danaco_server/tools/korelacje.py`; selftest 96 narzędzi OK). TBD-07 (formalny spec API) domknięty dokumentem `danaco-tool-korelacje.md`.
3. **JSON Schema formalne** (TBD-06) — vault opisany prozą+JSON przykładowym; brak formalnego schematu walidującego. REKOMENDACJA: wygenerować JSON Schema per etap z `vault/agent-vault-schemas/`, podpiąć do testów S/akceptacji.
4. **E2E na żywym pipeline** — niedowiedzione end-to-end (pełny bieg bazowy). REKOMENDACJA: po wdrożeniu VPS uruchomić H-1 na fixturze.
5. **Test transformacji redakcji** (§5, nowy) — wymaga oceny jakości prozy (półautomatycznej). REKOMENDACJA: checklist bramki 6 + przegląd ludzki na złotym zestawie.

---

*Dokument realizuje TBD-08. Warstwy S/E zaliczone; akceptacja per kontrakt i E2E/most — do wykonania w fazie wdrożeniowej z fixturami. Silnik produkcyjnie sprawny (selftest OK).*

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
