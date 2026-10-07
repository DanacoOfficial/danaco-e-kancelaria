---
name: tools-index
description: >-
  Pełny indeks wszystkich narzędzi MCP pluginu z mapowaniem nazwy kanonicznej danaco-tool-[nazwa] na alias engine (rodzina + podkreślnik), etapem, trybem RO/RW i podkatalogiem, pogrupowany w osiem rodzin: LEX, SPRAWA, PDF/OCR, STYL, STUDIO, ORCHESTRATOR, SPECJALISTYCZNE, HUB. Wyjaśnia regułę mapowania nazw kanon-engine, rozdział dostępu OAuth read/write oraz rozbieżność liczby narzędzi ze specyfikacją (47 vs 55 — kanon rozstrzyga na 55).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Indeks narzędzi MCP — danaco-tool-*

> Indeks wszystkich narzędzi MCP pluginu: **nazwa kanoniczna ↔ alias engine**, etap,
> rodzina, tryb RO/RW, podkatalog. Kanon nazewnictwa **v1.4 + v3**.
> Format docelowy spec API per narzędzie: **TBD-07** (SPEC linie 3726–3790).

---

## 1. Zasada mapowania nazw (kanon ↔ engine)

| Warstwa | Konwencja | Przykład |
|---|---|---|
| **Kanon (docs/plugin)** | `danaco-tool-[nazwa]`, separator **myślnik** | `danaco-tool-lex-szukaj` |
| **Engine (serwer MCP)** | rodzina + nazwa, separator **podkreślnik** | `lex_szukaj` |

⚠ **Reguła architektoniczna (faza silnika):** NIE zmieniać nazw engine bezrefleksyjnie —
płaskie importy rodzeństwa + ~42 `sys.path.insert` powodują, że rename rozstraja
walidację. Most utrzymuje mapowanie kanon→engine (myślnik→podkreślnik) na warstwie
adaptera, nie przez refaktor silnika. Rodziny engine (registry.RODZINY): `tools_`,
`lex_`, `gate_`, `etap_`, `kontrakt_`, `studio_`, `sprawa_`, `orchestrator_`, `styl_`,
`koszty_`, `proc_`, `contra_`, `sedzia_`, `terminy_`, `wynik_`, `prognoza_`, `ugoda_`,
`intake_`, `doreczenia_`, `hub_`, `strategia_`, `egzekucja_`, `profil_`, `role_`,
`capabilities`.

---

## 2. Rozdział RO / RW (transport HTTP)

- **Token statyczny (Bearer):** pełny dostęp RO + RW.
- **OAuth scope `danaco.read`:** wyłącznie narzędzia **RO**.
- **OAuth scope `danaco.write`:** narzędzia **RW** (kontekst `envelope._DOSTEP_RW`).
- Narzędzie RW wywołane bez uprawnień → koperta błędu `BRAK_UPRAWNIEN_ZAPISU`.

---

## 3. NARZĘDZIA LEX — `tools/lex/`

| Kanon | Alias engine | Etap | Tryb | Cel (skrót) |
|---|---|---|:--:|---|
| `danaco-tool-lex-artykul` | `lex_artykul` | ratio | RO | pełna treść artykułu z bazy |
| `danaco-tool-lex-szukaj` | `lex_szukaj` | ratio | RO | normy / orzeczenia / komentarze per zagadnienie |
| `danaco-tool-lex-pakiet` | `lex_pakiet` | ratio | RO | paczka norm per zagadnienie |
| `danaco-tool-lex-wiernosc` | `lex_wiernosc_cytatu` | ratio, redakcja | RO | wierność cytatu vs. źródło (bramka 3) |
| `danaco-tool-lex-komentarz` | `lex_komentarz` | ratio | RO | komentarze i omówienia doktrynalne |
| `danaco-tool-lex-wzmocnij` | `lex_wzmocnij` | ratio, strategia | RO | powiązane normy i orzeczenia (rozszerzenie) |
| `danaco-tool-lex-trace` | `lex_stan` | ratio (M0) | RO | sonda diagnostyczna: dostępność i spójność bazy |

---

## 4. NARZĘDZIA SPRAWY (repo VPS) — `tools/sprawa/`

| Kanon | Alias engine | Etap | Tryb | Cel (skrót) |
|---|---|---|:--:|---|
| `danaco-tool-sprawa-init` | `sprawa_init` | case (M1) / orchestrator | RW | inicjacja repo: vault/index/log |
| `danaco-tool-sprawa-zapisz` | `sprawa_zapisz_sekcje` | wszystkie (agent) | RW | zapis sekcji do `danaco-agent-vault` |
| `danaco-tool-sprawa-odczytaj` | `sprawa_odczytaj_sekcje` | wszystkie | RO | odczyt sekcji z vault |
| `danaco-tool-sprawa-projekcja` | `sprawa_projekcja` | wszystkie / orchestrator | RO | odczyt aktualnego stanu sprawy (projekcja) |
| `danaco-tool-sprawa-diff` | `sprawa_diff` | delta / orchestrator | RO | delta między wersjami vault |
| `danaco-tool-sprawa-podgraf` | `sprawa_dodaj_podgraf` | akta, ratio | RW | dodanie węzła do grafu sprawy |
| `danaco-tool-sprawa-waliduj` | `sprawa_graf_waliduj` | wszystkie | RO | walidacja spójności grafu |

> Powiązane engine (nieujęte 1:1 w kanonie tools, lecz w rodzinie `sprawa_`):
> `sprawa_dopisz_log`, `sprawa_watek`, `sprawa_zapisz_sekcje` — patrz nota §10.

---

## 5. NARZĘDZIA PDF / OCR — `tools/pdf-ocr/`

| Kanon | Alias engine | Etap | Tryb | Cel (skrót) |
|---|---|---|:--:|---|
| `danaco-tool-pdf-analiza` | `tools_pdf_analiza` | akta (M1) | RO | struktura i metadane PDF |
| `danaco-tool-pdf-tekst` | `tools_pdf_tekst` | akta (M1) | RO | ekstrakcja tekstu (warstwa tekstowa) |
| `danaco-tool-pdf-tabele` | `tools_pdf_tabele` | akta (M1) | RO | ekstrakcja tabel i danych strukturalnych |
| `danaco-tool-ocr-pdf` | `tools_ocr_pdf` | akta (M1) | RO | OCR skanów PDF bez warstwy tekstowej |
| `danaco-tool-ocr-obraz` | `tools_ocr_obraz` | akta (M1) | RO | OCR obrazów i zdjęć |
| `danaco-tool-hash` | `tools_hash` | akta, orchestrator | RO | sumy kontrolne dokumentów |
| `danaco-tool-diff` | `tools_diff` | delta, orchestrator | RO | porównanie wersji plików |
| `danaco-tool-docx-na-pdf` | `tools_docx_na_pdf` | akta (finalizacja), redakcja | RW | skład DOCX→PDF z wiernością układu |
| `danaco-tool-capabilities` | `capabilities` | akta (M1), wszystkie | RO | raport dostępności składników środowiska (OCR, skład PDF) |

---

## 6. NARZĘDZIA STYL — `tools/styl/`

| Kanon | Alias engine | Etap | Tryb | Cel (skrót) |
|---|---|---|:--:|---|
| `danaco-tool-styl-waliduj` | `styl_waliduj` | redakcja (M2) | RO | walidacja standardu stylistycznego |
| `danaco-tool-styl-diagnozuj` | `styl_diagnozuj` | redakcja (M2) | RO | diagnoza uchybień stylistycznych |
| `danaco-tool-styl-most` | `styl_most_argumentacyjny` | redakcja (M2) | RO | weryfikacja mostu argumentacyjnego (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM) |

> ⚠ SPEC (sekcja 9) wymienia narzędzia `styl-*` pod nagłówkiem „SPECJALISTYCZNE",
> lecz drzewo katalogów (sekcja 2) lokuje je w osobnym `tools/styl/`. Kanon
> rozstrzyga na korzyść **drzewa** → podkatalog `styl/`.

---

## 7. NARZĘDZIA STUDIO (WYŁĄCZNIE redakcja) — `tools/studio/`

| Kanon | Alias engine | Etap | Tryb | Cel (skrót) |
|---|---|---|:--:|---|
| `danaco-tool-studio-analiza` | `studio_analiza_prawna` | redakcja (M5) | RW | analiza prawna na potrzeby pisma |
| `danaco-tool-studio-artefakt` | `studio_artefakt` | redakcja (M5) | RW | generowanie artefaktu DOCX |
| `danaco-tool-studio-render` | `studio_render` | redakcja (M5) | RW | render finalnego dokumentu |
| `danaco-tool-docx-pdf` | `tools_docx_na_pdf` | redakcja (M5) | RW | konwersja DOCX → PDF (papier brandowy) |

---

## 8. NARZĘDZIA ORCHESTRATORA — `tools/orchestrator/`

| Kanon | Alias engine | Etap | Tryb | Cel (skrót) |
|---|---|---|:--:|---|
| `danaco-tool-orchestrator-router` | `orchestrator_router` | orchestrator | RO | routing i rozpoznanie etapu |
| `danaco-tool-orchestrator-armata` | `orchestrator_armata` | orchestrator / strategia | RO | kalkulacja siły linii (min + geom-EV, P8) |
| `danaco-tool-orchestrator-checkpoint` | `orchestrator_checkpoint` | orchestrator | RO | punkt decyzji operatora (Danaco Chat) |
| `danaco-tool-orchestrator-takeover` | `orchestrator_petla` *(takeover R2)* | orchestrator | RW | inicjacja 3-strike takeover |
| `danaco-tool-orchestrator-log` | `sprawa_dopisz_log` | orchestrator | RW | generowanie wpisu `danaco-log` |
| `danaco-tool-gate-audyt` | `gate_audyt` | wszystkie (orchestrator) | RO | podzbiór DanacoGate 0–9 per moduł |

---

## 9. NARZĘDZIA SPECJALISTYCZNE — `tools/specjalistyczne/` *(14 plików — ten katalog)*

| Kanon | Alias engine | Etap | Tryb | Cel (skrót) |
|---|---|---|:--:|---|
| `danaco-tool-compas` | *silnik wewn. akta* | akta (M1) | RO | silnik COVERAGE — kompletność i spójność akt |
| `danaco-tool-sentinel` | `lex_stan` / `lex_aktualnosc` | ratio (M0) | RO | sonda LEX — dostępność/aktualność (go/no-go, R1/R9) |
| `danaco-tool-diagnostic` | *silnik wewn. akta* | akta (M4) | RO | deep analysis — 6-wymiarowa dekompozycja |
| `danaco-tool-proof` | *silnik wewn. akta* | akta (M6) | RO | mapa tez i dowodów, ciężar dowodu (art. 6 KC) |
| `danaco-tool-korelacje` | `korelacje_silnik` ✅ | akta (M4, BLOK B) | RO | korelacja krzyżowa faktów → `hipotezy_niewiarygodnosci[]` (P1 — zaimplementowany) |
| `danaco-tool-sedzia-szkielet` | `sedzia_szkielet` | sad (M1) | RO | szkielet jednego ciosu (4 elementy) |
| `danaco-tool-sedzia-werdykt` | `sedzia_werdykt` | sad (M2) | RW | werdykt próbnego sądu per iteracja (PETL×3) |
| `danaco-tool-prognoza` | `prognoza_ilosciowa` | strategia (M4) | RW | prognoza i scenariusze (profil ryzyka ogona R4) |
| `danaco-tool-ugoda` | `ugoda_analiza` (+`ugoda_zbiorcza`) | strategia (M5) | RW | widełki ugodowe, BATNA, ocena oferty |
| `danaco-tool-terminy-rejestr` | `terminy_zarejestruj` (+`terminy_manager_rejestruj_doreczenie`) | case (M3), delta | RW | rejestracja terminów i alertów |
| `danaco-tool-doreczenia-pakiet` | `doreczenia_pakiet` | redakcja (M6) | RO | pakiet e-doręczeń + checklista |
| `danaco-tool-doreczenia-rejestr` | `doreczenia_zarejestruj` | redakcja (M6), delta | RW | rejestracja doręczenia (bieg terminu) |
| `danaco-tool-kontrakt` | `kontrakt_etap` | wszystkie | RO | walidacja i uruchomienie kontraktu etapu |
| `danaco-tool-etap-waliduj` | `etap_waliduj` | wszystkie | RO | walidacja warunków wejścia/wyjścia etapu |

---

## 10. NARZĘDZIA HUB (danaco-most) — `tools/hub/`

| Kanon | Alias engine | Etap | Tryb | Cel (skrót) |
|---|---|---|:--:|---|
| `danaco-tool-hub-plan` | `hub_plan` | most | RO | pobranie planu zadań z Hub |
| `danaco-tool-hub-inbox` | `hub_inbox_lista` | most | RO | lista zadań w skrzynce |
| `danaco-tool-hub-podejmij` | `hub_podejmij` | most | RW | podjęcie zadania z Hub (lease) |
| `danaco-tool-hub-outbox` | `hub_outbox_zapisz` | most | RW | zapis wyniku do skrzynki wyjściowej (KANAŁ 2) |
| `danaco-tool-hub-zakoncz` | `hub_zakoncz` | most | RW | zamknięcie zadania |
| `danaco-tool-hub-sync` | `hub_sync_vault` | most | RW | synchronizacja vault z Hub |
| `danaco-tool-hub-brief` | `hub_brief_akceptuj` | most | RW | pobranie / zatwierdzenie briefu |

---

## 11. Zliczenie i nota o liczbie (rozbieżność ze SPEC „47")

| Rodzina / podkatalog | Liczba |
|---|---:|
| LEX (`lex/`) | 7 |
| SPRAWA (`sprawa/`) | 7 |
| PDF/OCR (`pdf-ocr/`) | 7 |
| STYL (`styl/`) | 3 |
| STUDIO (`studio/`) | 4 |
| ORCHESTRATOR (`orchestrator/`) | 6 |
| SPECJALISTYCZNE (`specjalistyczne/`) | 14 |
| HUB (`hub/`) | 7 |
| **RAZEM (kanon kompletny)** | **55** |

> ⚠ **ROZBIEŻNOŚĆ vs SPEC.** TBD-07 (SPEC linia 3735) mówi o **„47 tool-*"**, podczas
> gdy pełna enumeracja katalogu (SPEC sekcja 9, linie 3334–3405) daje **55** wpisów
> kanonalnych. Źródło rozbieżności:
> 1. liczba „47" pochodzi z wcześniejszej rewizji katalogu (przed dodaniem części
>    narzędzi specjalistycznych/styl/hub);
> 2. część narzędzi kanonalnych mapuje się na **wspólny alias engine** (np.
>    `danaco-tool-sentinel` i `danaco-tool-lex-trace` → oba `lex_stan`;
>    `danaco-tool-orchestrator-log` → `sprawa_dopisz_log`), więc liczba **unikalnych
>    aliasów engine < liczby nazw kanonalnych**.
>
> **Rozstrzygnięcie kanonu:** wiążąca jest **enumeracja katalogu (55 nazw kanonalnych)**;
> „47" w TBD-07 traktować jako liczbę historyczną do aktualizacji przy zatwierdzaniu
> spec API. Rekomendacja: zsynchronizować TBD-07 z faktyczną liczbą po domknięciu
> mapowania kanon↔engine (część kanonalnych narzędzi to **fasady** nad współdzielonymi
> funkcjami silnika — to świadoma, nie błędna, relacja n:1).

### Nota o aliasach współdzielonych (fasady)

| Nazwa kanoniczna | Współdzielony alias engine | Charakter |
|---|---|---|
| `danaco-tool-sentinel` | `lex_stan` (+`lex_aktualnosc`) | sentinel = lex-trace + gate aktualności |
| `danaco-tool-lex-trace` | `lex_stan` | sonda dostępności |
| `danaco-tool-orchestrator-log` | `sprawa_dopisz_log` | log = wpis dziennika sprawy |
| `danaco-tool-orchestrator-takeover` | `orchestrator_petla` (gałąź takeover) | takeover = tryb pętli |
| `danaco-tool-compas` / `-diagnostic` / `-proof` | *silniki wewnętrzne akta* | analityka inline (wynik → vault, nie osobne MCP) |
| `danaco-tool-korelacje` | `korelacje_silnik` ✅ | **ZAIMPLEMENTOWANY** (P1, rodzina `korelacje_`) |

---

## 12. Powiązania

`../tbd/tbd-07-tools-api-spec.md` (format spec API) ·
`../meta/kanon-nazewnictwa-v1.4.md` (kanon nazw) ·
`../learning/segregacja-narzedzi.md` (RO/RW, studio wyłącznie redakcja) ·
ENGINE-BRIDGE-RECON (mapowanie rodzin engine, faza silnika/mostu).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
