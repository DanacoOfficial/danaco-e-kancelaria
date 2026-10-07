# Danaco Core CRS

**Case Reasoning System — ekosystem Danaco do prowadzenia polskich spraw procesowych.**

Wersja **0.6.5** · 3 maja 2026 · Danaco Holding Group sp. z o.o. (grupa kapitałowa Danaco Group)
**Status: ekosystem produkcyjny — 14/14 modułów silnika spójnie wpiętych (główny pipeline + opcjonalne etapy), mapy forum sądowego, LEX_TRACE persystowany per sygnatura, walidacja UKSC w Audit Gate 1, 924 testy regresyjne PASS.**

---

## Czym jest Danaco Core CRS

Cztery komponenty pod jednym parasolem:

| Komponent | Rola | Wersja | Stan |
|---|---|---|---|
| **Danaco LexAI Pro** | Silnik analizy prawnej (14 modułów workflow-driven — wszystkie wpięte) | v8.3.15 | ✅ aktywny |
| **Danaco LEX** | Bazy prawne — 53 ustawy + 2 163 tezy SN/SA + 60 linii orzeczniczych + 2 komentarze (Raglewski KK + Przybysz KPA) + 34 wzory | v0.1.13 | ✅ aktywny |
| **Danaco Docx** | MCP server — narzędzia do generowania pism procesowych w DOCX (szablon A–J wpięty w Draft) | v1.0.1 | ✅ aktywny |
| **Danaco OCR/PDF** | Skanowanie i ekstrakcja tekstu z dokumentów | v1.0.0 | ✅ aktywne |

## Czternaście modułów silnika

```
START → DanacoBrief → DanacoProc → DanacoCompas → DanacoRatio → DanacoDraft → DanacoAudit → GOTOWE
                                                                                          ↑
                                                            DanacoStrategia + DanacoMowa + DanacoEgzekucja
                                                                          (warstwy uzupełniające)
```

| Moduł | Rola |
|---|---|
| **DanacoBrief** | Wywiad o sprawie — sygnatura, reżim, rola, cel procesowy, tryb pracy |
| **DanacoProc** | Walidator procedury — właściwość rzeczowa/miejscowa, dopuszczalność środka, mapa forum (11 SA + 46 SO + 16 WSA + NSA + SN) |
| **DanacoCompas** | Mapowanie akt — tabela COVERAGE, oś chronologiczna, korelacja krossdok (entity tracking, timeline, cross-statement), argumenty nieoczywiste N-1..N-7 |
| **DanacoRatio** | Analiza prawna — subsumpcja (5-elementowa kotwica), PVP A/B/C, macierz ryzyka, auto-wzmocnienia z LEX, 7-warstwowa diagnostyka |
| **DanacoDraft** | Kompilacja pisma procesowego (komparycja → petitum → uzasadnienie → DOCX) z walidatorem placeholderów i obowiązkową bibliografią |
| **DanacoAudit** | 5 bramek Gate 0–4 + 15-punktowa lista kontrolna + system blokad + walidacja LEX_TRACE |
| **DanacoStyl** | Linguistic linter — 39 zwrotów zakazanych, 5 wzorców narracyjnych SN, most argumentacyjny, skala siły zarzutu 1–5 |
| **DanacoStrategia** | Plan długoterminowy sprawy — lista pism w cyklu, mapa decyzyjna, kosztorys (UKSC + taksy adwokackie), timeline klienta |
| **DanacoMowa** | Plan przesłuchań (własny ↔ obcy świadek), mowa końcowa (5 sekcji), anti-cross własnego świadka |
| **DanacoEgzekucja** | Klauzula wykonalności, wniosek egzekucyjny do komornika (6 sposobów), skarga 767 KPC, kalkulator opłaty komorniczej |
| **DanacoIndex** | Vault, checkpointy, wersjonowanie pism (v1, v2, ...) — infrastruktura |
| **DanacoContra** | Czerwony zespół — argumenty drugiej strony |
| **DanacoZarzuty** | Generator zarzutów apelacyjnych |
| **DanacoRender** | Renderer pism do HTML/PDF |

Plus **LexNavigator** — nawigator po bazach LEX z **LEX_TRACE** (pełna obserwowalność cytowań — każde wywołanie logowane, walidator audytowy weryfikuje że pismo cytuje tylko to, co rzeczywiście pobrano z bazy).

## Architektura

```
danaco-core-crs/
├── SKILL.md                                ← entry-point ekosystemu
├── README.md                               ← TEN PLIK
├── INSTALACJA.md
├── CHANGELOG.md
├── LICENCJA.md
├── PACKAGE.json                            ← metadane release
├── MANIFEST.lock                           ← sumy SHA-256 wszystkich plików
├── version.json
├── requirements.txt
│
├── danaco-lexai-pro/                       ← silnik analizy (894 testy PASS)
│   ├── SILNIK.md                           ← entry-point silnika
│   ├── workflow.py                         ← router etapów + CLI (status/dashboard/versions)
│   ├── danaco_brief/
│   ├── danaco_proc/         ⭐             ← walidator procedury + mapa forum
│   ├── danaco_compas/                      ← COVERAGE + korelacje krossdok
│   ├── danaco_ratio/                       ← subsumpcja + PVP A/B/C
│   ├── danaco_draft/                       ← kompilacja pisma + szablon DOCX
│   ├── danaco_audit/                       ← Gate 0-4 + LEX_TRACE walidacja
│   ├── danaco_styl/         ⭐             ← linguistic linter
│   ├── danaco_strategia/    ⭐             ← plan długoterminowy
│   ├── danaco_mowa/         ⭐             ← przesłuchania + mowa końcowa
│   ├── danaco_egzekucja/    ⭐             ← wnioski egzekucyjne + komornicze
│   ├── danaco_index/                       ← vault + wersjonowanie pism
│   ├── danaco_contra/, danaco_zarzuty/, danaco_render/, danaco_koszty/, danaco_intake/
│   ├── danaco_lex/navigator.py             ← nawigator + LEX_TRACE
│   ├── skrypty/, schematy/
│   └── testy/                              ← 894 testów regresyjnych
│
└── danaco-tools/
    ├── danaco-lex/bazy/                    ← bazy prawne
    │   ├── przepisy/                       ← 53 ustawy (16 635 art., stan: luty 2026)
    │   ├── komentarze/                     ← komentarze doktrynalne
    │   ├── wzory/                          ← 34 wzory pism
    │   ├── orzecznictwo/SA/karne/          ← 698 wyroków SA-karnych
    │   ├── orzecznictwo/SA/cywilne/        ← 189 wyroków SA-cywilnych
    │   ├── orzecznictwo/SN/                ← orzecznictwo Sądu Najwyższego
    │   ├── linie_orzecznicze/              ← 21 linii
    │   └── (4 indeksy JSON: meta, sygnatury, przepisy)
    │
    └── danaco-docx/                        ← generator DOCX
        ├── server.py                       ← MCP server
        ├── szablony/
        └── manifest.json
```



## Quick Start — pierwsze użycie

### 1. Sprawdź status sprawy (lub wskaż nową)

```bash
python3 /mnt/skills/user/danaco-core-crs/danaco-lexai-pro/workflow.py \
    status --sygnatura "II K 1329/24"
```

Workflow odpowie w której fazie jesteś i co masz wczytać dalej.

### 2. Brief — wywiad o sprawie

```bash
python3 danaco-lexai-pro/danaco_brief/brief.py \
  --root /mnt/user-data/dane \
  --sygnatura "II K 1329/24" \
  --rezim karny \
  --rola oskarzony \
  --cel "uchylenie wyroku z umorzeniem postępowania (ne bis in idem)" \
  --tryb BOOTSTRAP \
  --akt-czyn "art. 300 §2 k.k. w zw. z art. 12 §1 k.k."
```

### 3. Proc — walidator procedury

Sprawdza dopuszczalność środka w reżimie, właściwość rzeczową (SR/SO/SA/SN/WSA/NSA), właściwość miejscową (umowna → wyłączna → przemienna → ogólna). Brakujące dane w nagłówku → ostrzeżenia, pipeline kontynuuje. Profil niedopuszczalny w reżimie → blokada.

### 4. Compas — mapowanie akt

```bash
python3 danaco-lexai-pro/danaco_compas/compas.py \
  --root /mnt/user-data/dane \
  --sygnatura "II K 1329/24" \
  --dokumenty-json /tmp/dokumenty.json
```

Trzy obowiązkowe operacje korelacyjne: entity tracking, timeline as proof, cross-statement impeachment.

### 5. Ratio — analiza prawna z auto-wzmocnieniami z LEX

```bash
python3 danaco-lexai-pro/danaco_ratio/ratio.py \
  --root /mnt/user-data/dane \
  --sygnatura "II K 1329/24" \
  --analiza-json /tmp/analiza.json \
  --auto-wzmocnij-z-lex
```

Flag `--auto-wzmocnij-z-lex` sprawia że dla każdej normy w subsumpcjach silnik wyszukuje 2 najnowsze orzeczenia SN + 1 linię orzeczniczą z bazy 2163 tez. Każde wywołanie nawigatora logowane w `LEX_TRACE` — DanacoAudit Gate 3 weryfikuje, że cytowania w piśmie pochodzą faktycznie z bazy, nie z pamięci modelu.

### 6. Draft — kompilacja pisma + DOCX

```bash
python3 danaco-lexai-pro/danaco_draft/draft.py \
  --root /mnt/user-data/dane \
  --sygnatura "II K 1329/24" \
  --draft-json /tmp/draft.json \
  --generuj-docx
```

Plik DOCX (Cambria 11 pt, interlinia 1.15, sekcje A–J) zapisany w `<vault>/<sygnatura>/pisma/v{N}/draft.json`. Wersjonowanie automatyczne — każda iteracja to nowy katalog v{N}.

### 7. Audit — bramki Gate 0–4

```bash
python3 danaco-lexai-pro/danaco_audit/audit.py \
  --root /mnt/user-data/dane \
  --sygnatura "II K 1329/24"
```

Wynik: `5/5 bramek pass` + `15/15 punktów listy kontrolnej` + `ostateczna_zgodnosc: True` = **pismo gotowe do złożenia**.

## Dashboard CLI

```bash
python3 danaco-lexai-pro/workflow.py dashboard
```

Zbiorczy widok wszystkich spraw w vault: sygnatura, reżim, etap, tryb, liczba wersji pism, ostatnia aktualizacja. Sprawy w trybie EMERGENCY oznaczone bannerem 🚨.

```bash
python3 danaco-lexai-pro/workflow.py versions --sygnatura "II K 1329/24"
```

Historia wersji pism dla danej sprawy.

## EMERGENCY fast-path

Dla terminów <48h: skrócona ścieżka pipeline pomijająca DanacoStrategia, DanacoMowa, oraz okrajająca DanacoCompas i DanacoAudit do walidatorów krytycznych. Aktywacja: `tryb_pracy: EMERGENCY` w Briefie. Pierwsza komenda automatycznie wyświetla baner z ostrzeżeniem.

## Bezpośredni dostęp do baz LEX

Bez prowadzenia sprawy:

```bash
# Wyciąg z artykułu (logowany w LEX_TRACE)
python3 danaco-lexai-pro/danaco_lex/navigator.py --artykul "KK:300"

# Orzecznictwo dla przepisu
python3 danaco-lexai-pro/danaco_lex/navigator.py --przepis "art. 286 § 1 k.k."

# Lista 53 dostępnych ustaw
python3 danaco-lexai-pro/danaco_lex/navigator.py --lista-kodeksow

# Lista 665 przepisów z orzecznictwem w bazie
python3 danaco-lexai-pro/danaco_lex/navigator.py --lista-przepisow
```

## Reżimy prawne wspierane

Cywilny (KPC, KC) · karny (KPK, KK, KW) · administracyjny (KPA, PPSA) · podatkowy (OP) · pracowniczy (KP) · ubezpieczeniowy.

## Profile pism (11)

`pozew` · `apelacja` · `zazalenie` · `skarga_kasacyjna` · `skarga_wsa` · `odpowiedz_na_pozew` · `sprzeciw` · `wniosek` · `odwolanie` · `subsydiarny_akt_oskarzenia` · `oswiadczenie`

DanacoProc weryfikuje dopuszczalność profilu w reżimie (np. pozew tylko cywilny/pracowniczy/ubezpieczeniowy, skarga_wsa tylko admin/podatkowy, subsydiarny_akt_oskarzenia tylko karny). DanacoAudit Gate 0 powtarza walidację jako kontrolę spójności.

## Tryby pracy (6)

`BOOTSTRAP` (nowa sprawa) · `DELTA` (nowe dokumenty) · `ANALIZA` (mapa aktualna) · `PISMO` (redakcja) · `INTAKE` (wczytanie) · `EMERGENCY` (termin <48h, fast-path)

## Mapa forum sądowego

11 sądów apelacyjnych · 46 sądów okręgowych · 16 wojewódzkich sądów administracyjnych · NSA · SN. Pełne mapowanie SR dla SO Bielsko-Biała (siedziba operatora: SR Bielsko-Biała, SR Cieszyn, SR Żywiec). Stan prawny: rozporządzenie MS z 28 grudnia 2018 r. (Dz.U. 2018 poz. 2548 ze zm.).

## Stan baz LEX (3 maja 2026, weryfikacja v0.6.5)

| Baza | Stan rzeczywisty | Komentarz |
|---|---|---|
| Przepisy | 53 ustawy | Pełne brzmienia kodeksów + ustaw szczegółowych (KK, KPC, KPK, KC, KPA, PPSA, UKSC, KP, KKS, KKW, KW, KSH, KRO, KPSW, OP, PWP, PrAdw, PrBank, PrPoczt, PrProk, PrPrzed, PrRD, PrUpadl, RPSW, RSWS, Reg-Prok, Reg-USP, UDIP, UDU, UInf, UKAS i 22 inne) |
| Orzecznictwo | 2 163 tezy | SA/karne 698, SA/cywilne 189, SN/karne 1013, SN/uchwały 263. SN/cywilne — niedostępne |
| Linie orzecznicze | 60 linii | Cywilne 58, karne 1, administracyjne 1. Plus 5 indeksów JSON |
| Komentarze doktrynalne | 2 komentarze | Raglewski, KK część szczególna t. II (29 stron, art. 212–277d) + Przybysz, KPA komentarz aktualizowany (614 stron, 158 artykułów, stan 1.02.2026) |
| Wzory pism | 34 wzory | Pełen zestaw aktualny |

**Stan brzmień kodeksów (front-matter):**

| Kodeks | wersja_od | Publikator |
|---|---|---|
| KK | 2026-01-29 | Dz.U.2025.383 t.j. |
| KPC | 2026-02-05 | Dz.U.2024.1568 t.j. |
| KPK | 2026-01-29 | Dz.U.1997.89.556 ze zm. |
| KC | 2025-12-04 | Dz.U.1964.16.94 ze zm. |
| KPA | 2025-12-03 | Dz.U.2025.1691 t.j. |
| PPSA | 2026-02-09 | Dz.U.2002.153.1271 ze zm. |
| UKSC | 2025-09-23 | Dz.U.2025.1228 t.j. |

Każdy plik w `bazy/przepisy/` zawiera front-matter YAML z polami `publikator`, `wersja_od`, `data_konwersji`, `status`.

## Testy regresyjne

```bash
cd danaco-lexai-pro
python3 -m pytest testy/ -q --tb=no
```

**924 testy PASS** (1 skipped). 894 baseline + 4 testy S14 (Gate 6 DanacoStyl) + 26 testów S15 (LEX_TRACE persystencja, korelacje Compas, Gate 5 KRYTYCZNA, opłaty UKSC w Gate 1, workflow optional). Run time: ~22s.

## Wymagania techniczne

```bash
pip install -r requirements.txt
```

Python 3.10+ (testowane na 3.12). Główne zależności: `pyyaml`, `python-docx`. Moduły mają graceful degradation (gdy `python-docx` brak, DanacoDraft generuje Markdown zamiast DOCX).

## Operator

**Adw. Dariusz Naharnowicz** — kancelaria adwokacka, ul. gen. J. Hallera 81, 43-400 Cieszyn  
ePUAP: DariuszNaharnowicz · eDoreczenia: AE:PL-70381-43221-RDVWF-16 · tel. +48 511 768 001  
e-mail: dnaharnowicz@naharnowicz.com.pl

---

© 2026 Danaco Holding Group sp. z o.o. — grupa kapitałowa Danaco Group. Wszelkie prawa zastrzeżone.
