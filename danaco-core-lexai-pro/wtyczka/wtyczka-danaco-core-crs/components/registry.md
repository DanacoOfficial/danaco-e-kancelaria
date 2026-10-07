---
name: components-registry
description: >-
  Rejestr-mapa 37 komponentów Danaco Core CRS (8 grup, 0 sierot): tabela pokrycia z etapem,
  slugiem kanonicznym i statusem, pokrycie wg grupy (case 5, akta 5, ratio 6, strategia 5,
  sad 1, redakcja 5, delta 4, infra 6), dwa komponenty NOWE z plikiem TBD (korelacje,
  streszczenia), nota o nieaktywnych danaco-entry/danaco-dissect i o danaco-orchestrator
  bez własnego katalogu component (spec w orchestrator/ w katalogu głównym wtyczki),
  pipeline i status budowy.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Mapa Pokrycia — 37 Komponentów Danaco Core CRS

> Źródło prawdy: SPEC sekcja 8 (linie 3246–3296). Kanon nazewnictwa: v1.4 + v3.

Ten plik to **rejestr-mapa** wszystkich komponentów systemu Danaco Core CRS. Komponent (`danaco-[nazwa]`) to jednostka kompetencyjna pluginu: silnik konkretnej zdolności prawniczej, osadzony w etapie i obsługiwany przez moduły operacyjne tego etapu. Plik referencyjny (`SKILL.md` + `contract.md`), konsumowany przez agenta etapu przez odczyt — NIE samodzielny, niezależnie wywoływalny skill (`plugin.json` rejestruje wyłącznie 7 etapów + orchestrator + SKILL główny (jedyny punkt wejścia); komponenty mają `user-invocable: false`). Katalog `components/` nie jest magazynem plików — jest **mapą domeny kompetencji**. Na każdej nazwie ciąży **zasada unikalności**: jeden slug = jeden element systemu, zero sierot.

---

## 1. Zasada organizacji rejestru

```
components/
  ├── registry.md            ← TEN PLIK (mapa 37 komponentów)
  ├── case-group/        (5)  ── etap danaco-case
  ├── akta-group/        (5)  ── etap danaco-akta
  ├── ratio-group/       (6)  ── etap danaco-ratio (subsumpcja)
  ├── strategia-group/   (5)  ── etap danaco-strategia
  ├── sad-group/         (1)  ── etap danaco-sad
  ├── redakcja-group/    (5)  ── etap danaco-redakcja
  ├── delta-group/       (4)  ── ścieżka danaco-delta
  └── infra-group/       (6)  ── infrastruktura (2 nieaktywne, tylko dokumentacja)
                        ════
                         37   (35 aktywnych + 2 nieaktywne = 37 pozycji, 0 sierot)
```

Każdy **aktywny** komponent ma katalog `[komponent]/` z plikami:
- `SKILL.md` — definicja kompetencji (rola, etap+moduł, aktywacja, wywołanie, I/O, zasady specyficzne) w jakości v1.0 (metodyka + learning).
- `contract.md` — kontrakt **wywołania** komponentu (warunek aktywacji bieg bazowy/delta, kontrakt I/O, bramki per-modułowe, zależności, błędy).
- `TBD.md` — **tylko** dla komponentów ze świadomym znacznikiem decyzji (2 NOWE).

Komponenty **nieaktywne jako osobne byty** (`danaco-entry`, `danaco-dissect`) mają katalog **wyłącznie dokumentacyjny** — ich logika operacyjna żyje w `SKILL.md` komponentu `danaco-orchestrator` (delegatura bazowa, CZĘŚĆ I), a katalog zachowuje metodykę tego toru. Nie mają osobnego agenta ani sluga kanonicznego (kolumna „Slug kanoniczny" = —). Pozostają w rejestrze **jako pozycje** dla zachowania ciągłości historycznej i dowodu „zero sierot".

---

## 2. Tabela Pokrycia — 37 Komponentów

| # | Etap | Komponent | Slug kanoniczny | Status | TBD |
|---|---|---|---|---|---|
| 1 | case | danaco-wszczecie | `danaco-wszczecie` | ✓ (zmiana nazwy: ←danaco-case) | — |
| 2 | case | danaco-forum | `danaco-forum` | ✓ istniejący | — |
| 3 | case | danaco-terminy | `danaco-terminy` | ✓ istniejący | — |
| 4 | case | danaco-koszty | `danaco-koszty` | ✓ istniejący | — |
| 5 | case | danaco-korelacje | `danaco-korelacje` | 🆕 NOWY | ⚠ portfolio-indeks (P1) |
| 6 | akta | danaco-tools | `danaco-tools` | ✓ istniejący | — |
| 7 | akta | danaco-compas | `danaco-compas` | ✓ istniejący | — |
| 8 | akta | danaco-diagnostic | `danaco-diagnostic` | ✓ istniejący | — |
| 9 | akta | danaco-proof | `danaco-proof` | ✓ istniejący | — |
| 10 | akta | danaco-streszczenia | `danaco-streszczenia` | 🆕 NOWY | ⚠ narzędzie per-dok. |
| 11 | ratio | danaco-sentinel | `danaco-sentinel` | ✓ istniejący | — |
| 12 | ratio | danaco-lex | `danaco-lex` | ✓ istniejący | — |
| 13 | ratio | danaco-orzecznictwo | `danaco-orzecznictwo` | ✓ istniejący | — |
| 14 | ratio | danaco-zgodnosc | `danaco-zgodnosc` | ✓ warunkowy | — |
| 15 | ratio | danaco-subsumpcja | `danaco-subsumpcja` | ✓ (zmiana nazwy: ←danaco-ratio) | — |
| 16 | ratio | danaco-flow | `danaco-flow` | ✓ istniejący | — |
| 17 | strategia | danaco-contra | `danaco-contra` | ✓ istniejący | — |
| 18 | strategia | danaco-armata | `danaco-armata` | ✓ istniejący | — |
| 19 | strategia | danaco-trigger | `danaco-trigger` | ✓ istniejący | — |
| 20 | strategia | danaco-prognoza | `danaco-prognoza` | ✓ istniejący | — |
| 21 | strategia | danaco-ugoda | `danaco-ugoda` | ✓ istniejący | — |
| **22** | **sad** | **danaco-sedzia** | **`danaco-sedzia`** | **✓ istniejący** | **—** |
| 23 | redakcja | danaco-styl | `danaco-styl` | ✓ istniejący | — |
| 24 | redakcja | danaco-zarzuty | `danaco-zarzuty` | ✓ warunkowy | — |
| 25 | redakcja | danaco-zabezpieczenie | `danaco-zabezpieczenie` | ✓ warunkowy | — |
| 26 | redakcja | danaco-studio | `danaco-studio` | ✓ istniejący | — |
| 27 | redakcja | danaco-doreczenia | `danaco-doreczenia` | ✓ istniejący | — |
| 28 | delta | danaco-update | `danaco-update` | ✓ istniejący | — |
| 29 | delta | danaco-event | `danaco-event` | ✓ istniejący | — |
| 30 | delta | danaco-egzekucja | `danaco-egzekucja` | ✓ istniejący | — |
| 31 | delta | danaco-reach | `danaco-reach` | ✓ istniejący | — |
| 32 | infra | danaco-orchestrator ² | — (katalog główny wtyczki, brak katalogu component) | pełna specyfikacja w `orchestrator/` (katalog główny wtyczki), NIE w `components/infra-group/` | — |
| 33 | infra | danaco-rejestr | `danaco-rejestr` | ✓ istniejący | — |
| 34 | infra | danaco-gate | `danaco-gate` | ✓ istniejący | — |
| 35 | infra | danaco-most | `danaco-most` | ✓ istniejący | — |
| 36 | infra | danaco-entry ¹ | — (nieaktywny) | logika przeniesiona do danaco-orchestrator (delegatura bazowa) | — |
| 37 | infra | danaco-dissect ¹ | — (nieaktywny) | logika przeniesiona do danaco-orchestrator (delegatura bazowa) | — |

```
SUMA: 35 aktywnych komponentów + 2 nieaktywne = 37 pozycji rejestru
      = (34 istniejące, w tym danaco-sentinel + danaco-compas) + 2 NOWE (korelacje, streszczenia)
        + danaco-entry + danaco-dissect (logika przeniesiona do delegatury bazowej orchestratora) − (entry/dissect liczone już w 34)
      0 SIEROT
¹ logika przeniesiona do delegatury bazowej orchestratora (żywa w jego SKILL.md, CZĘŚĆ I);
  katalog zachowany WYŁĄCZNIE jako dokumentacja metodyki (bez osobnego agenta/sluga kanonicznego)
² danaco-orchestrator NIE ma katalogu components/infra-group/danaco-orchestrator/ z plikami
  SKILL.md+contract.md (weryfikacja 01.07.2026: katalog istnieje, jest pusty — relikt struktury).
  Pełna specyfikacja (SKILL.md, routing.md, gate-system.md, takeover.md, exit-states.md,
  kanaly-wyjscia.md, tools/, learning/) leży wyłącznie w `orchestrator/` w katalogu głównym wtyczki.
  Wiersz 32 pozostaje w rejestrze dla ciągłości numeracji SPEC, bez własnego pliku component.
```

> **Nota liczbowa (rozliczenie 37).** SPEC liczy **37 pozycji rejestru**: 35 aktywnych komponentów (case 5 + akta 5 + ratio 6 + strategia 5 + sad 1 + redakcja 5 + delta 4 + infra 4) + 2 nieaktywne pozycje (`danaco-entry`, `danaco-dissect`). Formuła SPEC „34 istniejące + 2 NOWE = 37" sumuje **istniejące komponenty merytoryczne** (34, w tym `danaco-entry`/`danaco-dissect` jako logika historyczna) z 2 NOWYMI (`danaco-korelacje`, `danaco-streszczenia`); `danaco-sentinel` i `danaco-compas` są policzone w 34 mimo braku osobnego wiersza-grupy w drzewie. **Stan budowy (zweryfikowany na dysku 01.07.2026):** **36** z 37 pozycji mają katalog `[komponent]/` z `SKILL.md`+`contract.md` (72 pliki); wiersz 32 (`danaco-orchestrator`) jest **wyjątkiem** — jego katalog istnieje, ale jest pusty (zob. nota ² wyżej), bo specyfikacja żyje w `orchestrator/` w katalogu głównym wtyczki. Rzeczywisty spis plików w drzewie `components/`: 72 (36×SKILL.md+contract.md) + 2×`TBD.md` + 2 pliki narzędziowe (`danaco-most/tools/hub/danaco-tool-hub-akta-lista.md`, `danaco-tool-hub-pojednaj.md`, poza schematem 37-komponentowym) + `registry.md` = **77 plików łącznie** — liczba zbieżna z poprzednią wersją noty, ale z inną, zweryfikowaną przyczyną (nie „37×2", lecz 36×2 skompensowane dwoma plikami narzędziowymi spoza schematu). Katalogi `danaco-entry`/`danaco-dissect` są **dokumentacją tego (dziś nieaktywnego) toru** (logika żyje w `danaco-orchestrator`, delegatura bazowa), nie osobnymi agentami — stąd kolumna „Slug kanoniczny" = —. Niezależnie od metody liczenia: **0 sierot, 37 pozycji rejestru, każda pozycja ma właściciela** (36 przez własny plik component, 1 — `danaco-orchestrator` — przez `orchestrator/` w katalogu głównym wtyczki).

---

## 3. Pokrycie per grupa (8 grup)

| Grupa | Etap / warstwa | Liczba | Komponenty |
|---|---|---|---|
| `case-group` | danaco-case (bramki 0·1·7) | 5 | wszczecie · forum · terminy · koszty · **korelacje 🆕** |
| `akta-group` | danaco-akta (bramki 1·2·7) | 5 | tools · compas · diagnostic · proof · **streszczenia 🆕** |
| `ratio-group` | danaco-ratio/subsumpcja (bramki 3·7·8) | 6 | sentinel · lex · orzecznictwo · zgodnosc· · subsumpcja · flow |
| `strategia-group` | danaco-strategia (bramki 7·9) | 5 | contra · armata · trigger · prognoza · ugoda |
| `sad-group` | danaco-sad (bramki 7·9) | **1** | **sedzia** |
| `redakcja-group` | danaco-redakcja (bramki 1·2·4·5·6·8) | 5 | styl · zarzuty· · zabezpieczenie· · studio · doreczenia |
| `delta-group` | danaco-delta (ścieżka 2) | 4 | update · event · egzekucja · reach |
| `infra-group` | infrastruktura | 6 | orchestrator² · rejestr · gate · most · entry¹ · dissect¹ |
| | | **37** | (35 aktywnych + 2 nieaktywne) |

`·` = komponent WARUNKOWY (aktywacja zależna od reżimu/podstawy sprawy: `danaco-zgodnosc`, `danaco-zarzuty`, `danaco-zabezpieczenie`).
`🆕` = komponent NOWY (z plikiem `TBD.md`).
`¹` = komponent nieaktywny jako osobny byt operacyjny (logika przeniesiona do delegatury bazowej orchestratora).
`²` = komponent bez własnego katalogu SKILL.md+contract.md w `components/infra-group/` — specyfikacja w `orchestrator/` w katalogu głównym wtyczki (zob. nota ² w sekcji 2).

---

## 4. Komponenty NOWE i znaczniki TBD

Tylko **dwa** komponenty są nowe względem dojrzałej bazy — i tylko one mają plik `TBD.md` (świadomy znacznik decyzji, NIE atrapa treści):

| Komponent | Etap | Powód NOWOŚCI (metodyka) | TBD |
|---|---|---|---|
| `danaco-korelacje` | case | **Ocena powiązań i kontekst portfela (P3)** — case M4: blokady formalne (res iudicata art. 366, litispendencja art. 192, związanie art. 386 § 6 KPC) + cross-portfolio jako **sygnał systemowy** do silnika hipotezy obalającej wiarygodność (P1). NB: sam silnik P1 (`danaco-tool-korelacje`, 4-krokowy BLOK B) jest **hostowany w akta** (`danaco-proof` / `danaco-mod-dekompozycja`), nie tutaj — case-group dostarcza mu jedynie wzorzec cross-portfolio. | ⚠ wymaga decyzji o **portfolio-indeksie** (zakres korelacji cross-portfolio między sprawami portfela). |
| `danaco-streszczenia` | akta | **Narzędzie streszczeń per-dokument** w fazie budowy akt — kondensacja materiału dowodowego do postaci operacyjnej dla dalszych etapów. | ⚠ wymaga decyzji o granularności **narzędzia per-dok.** (jeden dokument vs. paczka). |

Wszystkie pozostałe 35 pozycji to komponenty **istniejące** (adaptowane do nowej struktury) lub **nieaktywne** — bez znaczników TBD.

---

## 5. Nota o komponentach nieaktywnych (danaco-entry / danaco-dissect)

```
danaco-entry   — logika WEJŚCIA (rozpoznanie nowa-sprawa vs. sprawa-w-toku, klasyfikacja intencji)
danaco-dissect — logika DEKOMPOZYCJI wejścia (rozbiór materiału na fakty/role/relacje)
```

W architekturze v1.0 obie zdolności **przestały być osobnymi komponentami** — ich logika **została przeniesiona do `danaco-orchestrator`** (delegatura bazowa w jego `SKILL.md`, CZĘŚĆ I). Uzasadnienie: rozpoznanie ścieżki (BIEG BAZOWY vs. DELTA) i pierwotny rozbiór wejścia to **akty arbitra**, nie kompetencje domenowe agenta etapowego — należą do orchestratora, który jest właścicielem rozpoznania ścieżki i plików prawdy. Pozostawienie ich jako osobnych komponentów rozmywałoby zasadę „orchestrator NIE jest agentem, lecz rozpoznaje i kieruje". Pozycje pozostają w rejestrze **dla ciągłości i dowodu zero-sierot**; ich katalog (`SKILL.md`+`contract.md`) ma charakter **wyłącznie dokumentacyjny** — operacyjnie odpowiada za nie `danaco-orchestrator` (delegatura bazowa), bez osobnego agenta i bez sluga kanonicznego.

---

## 6. Pipeline a komponenty (gdzie w sekwencji)

```
BAZOWY: case ──→ akta ──→ ratio ──→ strategia ⇄ sad ──→ redakcja
         │        │         │           │        │          │
    korelacje  proof    subsumpcja   contra   SEDZIA      studio
    forum      tools    lex          armata   (próbny     styl
    terminy    compas   orzecznictwo trigger   sąd)       doreczenia
    koszty     diagnost zgodnosc·    prognoza  ↑          zarzuty·
    wszczecie  streszcz flow         ugoda     PETL×3     zabezp.·

DELTA:  identyczna sekwencja, delegatura delta — update · event · egzekucja · reach
INFRA (poprzeczna): orchestrator² · rejestr · gate · most  (+ entry¹ · dissect¹)
```

`danaco-sedzia` (sad-group) jest **jedynym komponentem etapu z pętlą zarządzaną przez orchestratora** (PETL×3) i jedynym, który **nie buduje** sprawy, lecz **testuje ją na zniszczenie**.

---

## 7. Status budowy rejestru (postęp autorski)

| Grupa | Zbudowane (SKILL+contract) | Pozostaje |
|---|---|---|
| sad-group | ✅ danaco-sedzia | — |
| case-group | ✅ wszczecie · forum · terminy · koszty · korelacje (+TBD) | — |
| akta-group | ✅ tools · compas · diagnostic · proof · streszczenia (+TBD) | — |
| ratio-group | ✅ sentinel · lex · orzecznictwo · zgodnosc · subsumpcja · flow | — |
| strategia-group | ✅ contra · armata · trigger · prognoza · ugoda | — |
| redakcja-group | ✅ styl · zarzuty · zabezpieczenie · studio · doreczenia | — |
| delta-group | ✅ update · event · egzekucja · reach | — |
| infra-group | ✅ rejestr · gate · most (+ entry/dissect: katalog dokumentacyjny, nieaktywne) · orchestrator: BEZ katalogu component, spec w `orchestrator/` w katalogu głównym wtyczki | — |

> Ten rejestr jest **żywą mapą** — w miarę budowy kolejnych grup status w sekcji 7 jest aktualizowany. Tabela pokrycia (sekcja 2) jest **stała** (odzwierciedla SPEC); zmienia się wyłącznie kolumna postępu tutaj.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
