---
name: danaco-studio
user-invocable: false
description: >-
  Maszyneria warstwy artefaktów: produkuje artefakty Danaco (TYPE 1–5, branding Danaco Core CRS — w tym Draft pisma, spec `draft_pisma.md (A–G)`) ORAZ Pismo procesowe operatora (TYPE 6, wizualny DOCX operatora po Gate DOPUSZCZONE, napisane z Draftu pisma — nie 1:1), dobierając branding/szablon wg typu; jedyne miejsce wywołania danaco-tool-studio-analiza. Działa wyłącznie w M5 etapu redakcja, zasilając bramki 4, 6, 8; po M5 następuje pełny re-audyt DanacoGate 0–9.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-studio

> Etap: [`danaco-redakcja`](../../../stages/redakcja/SKILL.md) · Moduł: [`danaco-mod-pismo` (M5)](../../../stages/redakcja/modules/danaco-mod-pismo.md) · Kontrakt wywołania: [`contract.md`](./contract.md)
> **STUDIO WYŁĄCZNIE W REDAKCJI (M5)** · architektura pisma **A–G / A–D** · bramki **4, 6, 8** · po M5 → finał DanacoGate 0–9.

---

## Identyfikator kanonalny

`danaco-studio`

Alias kanonu: `skill`. Komponent finalnej produkcji pisma — **jedyne miejsce w całym systemie**,
gdzie wywoływane jest `danaco-tool-studio-analiza`.

---

## Rola

`danaco-studio` to **maszyneria warstwy artefaktów** — produkuje OBA strumienie warstwy artefaktów
(SEKCJA 5 SPEC), scalając WSZYSTKIE sekcje vault w jedną spójną narrację i **dobierając
branding/szablon PER TYP wyjścia**:

- **STRUMIEŃ A — artefakty Danaco (TYPE 1–5), branding Danaco Core CRS** (wspólny branding wizualny
  Danaco, `danaco_logo.png`; spec treści to nazwane pliki .md): karta sprawy (TYPE 1, `karta_kontrolna.md`)
  · mapa sprawy (TYPE 2, `mapa_sprawy.md`) · analiza prawna (TYPE 3, keystone, `analiza_prawna.md`)
  · memorandum/dossier (TYPE 4, `memorandum_dossier.md`) · **Draft pisma (TYPE 5, spec `draft_pisma.md
  (A–G)`)** — working draft pisma w strukturze A–G na wspólnym brandingu Danaco z watermarkiem „DRAFT —
  do zatwierdzenia", do akceptacji operatora.
- **STRUMIEŃ B — Pismo procesowe operatora (TYPE 6), wizualny DOCX operatora**: pismo procesowe pełne
  (A–G) / krótkie (A–D) na **papierze i tożsamości OPERATORA**, składane w sądzie pod firmą i
  odpowiedzialnością operatora — **napisane/rozwinięte z zatwierdzonego Draftu pisma (TYPE 5), NIE 1:1**,
  produkowane **po akceptacji Draftu pisma i werdykcie Gate DOPUSZCZONE**.

`danaco-studio` **nie jest** „producentem wyłącznie pisma operatora": jest wykonawcą formy obu
strumieni. `danaco-tool-studio-analiza` jest wywoływane **WYŁĄCZNIE w tym module** — w żadnym innym
etapie ani module systemu.

> **Dwa strumienie — nie pomylić brandingu.** Draft pisma (TYPE 5) i Pismo procesowe (TYPE 6) mają
> podobną strukturę A–G/A–D, lecz **różny branding/szablon**: Draft pisma = podgląd na wspólnym
> brandingu wizualnym **Danaco Core CRS** (wewnętrzny, watermark); Pismo procesowe = wizualny DOCX
> **OPERATORA** (do sądu). Pomylenie ich jest błędem architektury (ekspozycja procesowa: marka Danaco
> na piśmie sądowym albo draft bez marki).
>
> **Dwa znaczenia „szablonu".** Dla artefaktów Danaco (TYPE 1–5, w tym Draft pisma) „szablon" =
> **specyfikacja TREŚCI** (.md: `draft_pisma.md (A–G)`); warstwa wizualna = jeden wspólny branding
> Danaco. Dla Pisma procesowego (TYPE 6) „szablon" = **wizualny plik DOCX** operatora
> (`szablon_pism_obszerne.docx` / `szablon_pism_krotkie.docx`).

### Rozwinięcie roli i celu (metodyka)

Wcześniejsze etapy produkują **materiał**: case daje strony i reżim, akta dają dowody, ratio daje
subsumpcję i orzecznictwo, strategia daje linię i armatę, sad daje werdykt obrony linii. `danaco-studio`
**nie tworzy nowego materiału** — **scala** istniejący w jedną narrację pisma. To jest cecha
konstytutywna: studio to nie generator treści, lecz **kompozytor** gotowych, przetestowanych elementów.

Gdyby studio działało wcześniej, system produkowałby „pismo" z niedokończonego materiału — przed
sadem, przed strategią — czyli pismo na fundamencie, który jeszcze się nie obronił. **Wyłączność M5**
gwarantuje, że pismo powstaje **raz**, z **kompletnego i przetestowanego** materiału. Dlatego
naruszenie wyłączności (wywołanie studio poza M5) jest **naruszeniem architektury bezwzględnym**,
wyłapywanym przez orchestratora.

> **Czystość wyjścia i dwa kroki.** Studio rozdziela **DRAFT PISMA** (TYPE 5, spec `draft_pisma.md
> (A–G)`, wspólny branding Danaco, watermark — podgląd do akceptacji operatora) od **PISMA
> PROCESOWEGO** (TYPE 6, wizualny DOCX operatora). Pismo procesowe na papierze operatora jest
> **napisane/rozwinięte z zatwierdzonego Draftu pisma (nie 1:1)** i powstaje **dopiero po akceptacji
> Draftu pisma i po werdykcie DanacoGate 0–9 = DOPUSZCZONE**; finalny PDF emituje **orchestrator** po
> pełnym audycie (zasada czystości). Draft pisma (TYPE 5) służy ocenie wewnętrznej i nie jest pismem
> składanym do sądu.

---

## Etap i moduł

Etap: `danaco-redakcja` | Moduł: `danaco-mod-pismo` (**M5 z 6**) | Bramki modułowe: **4, 6, 8**.

Po M5 następuje **pełny re-audyt DanacoGate 0–9** (audit-final). `danaco-studio` jest ostatnim
modułem produkcyjnym przed finałem; M6 (`danaco-doreczenia`) działa po finale dla samego pisma.

---

## Warunek aktywacji

**ZAWSZE** (moduł finalnej produkcji) — w obu ścieżkach.

| Ścieżka | Aktywacja | Uwaga |
|---|---|---|
| **BIEG BAZOWY** | ZAWSZE — generuje pismo A–G lub A–D | studio wywołane TU |
| **DELTA** | generowanie pisma delta (studio jak w biegu bazowym); przy trybie **UTRZYMAJ** moduł nie produkuje artefaktu (brak PDF; wpis do log) | tryb WYCOFANIE (R5) → brak pisma |

---

## Wywołanie

```
# Sekwencja bazowa (M5 — produkcja pisma):
1. danaco-tool-studio-analiza [WYŁĄCZNIE TU] → scal wszystkie sekcje vault w narrację pisma:
     case (strony/reżim) + akta (dowody) + ratio (subsumpcja+orzecznictwo) +
     strategia (linia+armata) + sad (werdykt) → jedna spójna analiza prawna pisma
2. ZBUDUJ strukturę A–G lub A–D (per brief.architektura):
     petitum (D) precyzyjny + uzasadnienie (E) z mostem P5 + dowody (F)
3. KROK DRAFT PISMA (TYPE 5) — danaco-tool-studio-artefakt(WRITE) → Draft pisma (spec `draft_pisma.md
     (A–G)`) na wspólnym brandingu **Danaco Core CRS** (watermark „DRAFT — do zatwierdzenia"); podgląd
     do akceptacji operatora
4. KROK PISMO PROCESOWE (TYPE 6, po akcepcie Draftu pisma) — danaco-tool-studio-artefakt(WRITE) →
     pełne pismo NAPISANE/ROZWINIĘTE z zatwierdzonego Draftu pisma (NIE 1:1) na **wizualnym DOCX
     operatora** → danaco-tool-docx-pdf(WRITE) → PDF na papierze operatora
     (emisja po DOPUSZCZONE finału 0–9)
5. danaco-tool-gate-audyt(bramki 4, 6, 8):
     4 — formalia pisma (zgodność z briefem, elementy art. 126 KPC)
     6 — warstwa językowa finalna (most kompletny, poziom ≥ EKSPERT)
     8 — wierność cytatu (WSKAZUJE + POPIERA = norma i ratio 1:1 z bazy)
6. → przekazanie do FINAŁU DanacoGate 0–9 (audit-final.md)
```

---

## Wejście / Wyjście

### Wejście

**Wszystkie sekcje vault** (case/akta/ratio/strategia/sad) + `vault.redakcja.brief` (zatwierdzony) +
`vault.redakcja.jezyk` (most z M2) + `vault.redakcja.zarzuty*` (M3, jeśli aktywne) +
`vault.redakcja.zabezpieczenie*` (M4, jeśli aktywne).

### Wyjście

```
vault.redakcja.pismo = {
  typ: "A-G | A-D",
  draft:  { sciezka, hash, szablon: "draft_pisma.md (A-G)", branding: "danaco_core_crs",
            watermark: "DRAFT — do zatwierdzenia" },              // TYPE 5 — Draft pisma (Danaco)
  pismo:  { sciezka, hash, branding: "operator", szablon: "szablon_pism_obszerne.docx|szablon_pism_krotkie.docx",
            zrodlo: "rozwiniecie zatwierdzonego draftu (nie 1:1)" },  // TYPE 6 — Pismo procesowe (operator)
  artefakt_pdf:  { sciezka, hash, papier_operatora: true },  // TYPE 6, po DOPUSZCZONE finału
  most_argumentacyjny: true,
  studio_wywolane: "M5"
}
```

### Zależności

- **Wejściowe:** wszystkie sekcje vault + produkty M1–M4 redakcji.
- **Wyjściowe:** finał DanacoGate 0–9 (audit-final), następnie M6 (doręczenia), KANAŁ 1 (PDF
  operatora) i KANAŁ 2 (vault+index+log).
- **Narzędzia:** `danaco-tool-studio-analiza` (WYŁĄCZNIE M5), `danaco-tool-studio-artefakt`,
  `danaco-tool-docx-pdf`, `danaco-tool-gate-audyt`.

---

## Architektura pisma pełnego (A–G)

```
A: OZNACZENIE SĄDU / ORGANU / ADRESATA (pełna nazwa + adres)
B: STRONY i ich oznaczenia (powód / pozwany / pełnomocnicy — dane z vault/case)
C: RODZAJ PISMA i sygnatura sprawy
D: WNIOSKI / ŻĄDANIA — PETITUM (precyzyjne, mierzalne, bez wieloznaczności)
   struktura: żądanie główne → żądanie ewentualne (jeśli aktywne) →
              wnioski dowodowe → wniosek o koszty (art. 98 KPC)
E: UZASADNIENIE — MOST ARGUMENTACYJNY (P5 — dwa człony per twierdzenie):
   CZŁON 1 — WSKAZUJE NORMĘ:      przepis + brzmienie + zakres + wersja temporalna
   CZŁON 2 — POPIERA AUTORYTETEM: orzeczenie / komentarz + ratio decidendi + pinpoint
   FORMAT: NIE monolit "NORMA→FAKT→SUBSUMPCJA→WNIOSEK"
           lecz: NORMA z AUTORYTETEM → FAKT z DOWODEM → KWALIFIKACJA → SKUTEK
   R3 PINPOINT-ADWERSARYJNY: każdy cytat autorytetu + każde twierdzenie sądu z sygn./str./akapit
F: DOWODY i wnioski dowodowe (lista ze wskazaniem strony/dokumentu)
G: PODPIS i lista załączników
```

## Architektura pisma krótkiego (A–D) — pisma incydentalne / wnioski / odpowiedzi

```
A: nagłówek (sąd + strony + sygnatura)
B: petitum skrócony (żądanie w 1–2 akapitach)
C: uzasadnienie skrócone (most argumentacyjny — uproszczony, lecz kompletny)
D: podpis i załączniki
```

> **Kiedy A–G, kiedy A–D.** A–G dla pism nośnych argumentacyjnie (pozew, apelacja, skarga kasacyjna,
> odpowiedź na pozew) — pełne uzasadnienie z mostem wielowarstwowym. A–D dla pism incydentalnych
> (zażalenie krótkie, wniosek dowodowy, wniosek o przywrócenie terminu). Wybór ustalony w M1
> (brief: `architektura`).

---

## Metodyka (learning) — jak myśleć jak kompozytor pisma

### Wzorzec rozumowania (scalenie, nie tworzenie)

```
materiał:  case → strony+reżim KPC
           akta → faktura k.14, uznanie długu k.21
           ratio → art. 471 KC + SN III CSK 12/19 (para WSKAZUJE+POPIERA) + kotwica 5-elem.
           strategia → linia wiodąca: odpowiedzialność kontraktowa
           sad → werdykt: linia BRONI SIĘ
           ↓ studio scala ↓
PETITUM (D):  "zasądzenie 200 000 zł z odsetkami + koszty (art. 98 KPC)"
UZASADNIENIE (E): most P5 zbudowany z pary ratio + faktów akt + kwalifikacji subsumpcji
DOWODY (F):   faktura k.14, uznanie długu k.21
→ jeden spójny dokument; studio NIE dodało żadnej nowej normy ani faktu.
```

### Kontrprzykład (czego NIE robić)

> Studio „dopisuje" w uzasadnieniu nowe orzeczenie, którego nie ma w `vault.ratio`. — **naruszenie
> roli:** studio scala, nie tworzy. Nowe orzeczenie spoza vault nie przeszło bramki 8 etapu ratio →
> bramka 8 w M5 je odrzuci jako cytat spoza bazy. Studio czerpie WYŁĄCZNIE z vault.

### Pułapki

- **Studio poza M5** = naruszenie bezwzględne architektury (wyłapywane przez orchestratora).
- **PDF przed DOPUSZCZONE** — łamie zasadę czystości; PDF brandowany emituje orchestrator po finale
  0–9.
- **Petitum nieprecyzyjne** — art. 321 § 1 KPC wiąże sąd granicami żądania; petitum musi być
  mierzalne.

---

## Zasady specyficzne

1. **`danaco-tool-studio-analiza` WYŁĄCZNIE w M5** — wywołanie poza M5 = naruszenie architektury
   bezwzględne (cecha konstytutywna etapu).
2. **Studio scala, nie tworzy** — czerpie WYŁĄCZNIE z sekcji vault; zero treści spoza vault.
3. **Branding per typ + dwa kroki** — DRAFT PISMA (TYPE 5, spec `draft_pisma.md (A–G)`) na wspólnym
   brandingu Danaco Core CRS z watermarkiem (podgląd wewnętrzny); PISMO PROCESOWE (TYPE 6) na wizualnym
   DOCX operatora, napisane z Draftu pisma (nie 1:1). Pismo procesowe na papierze operatora dopiero po
   akcepcie Draftu pisma i po DOPUSZCZONE finału 0–9 — finalny PDF emituje orchestrator.
4. **Petitum (D) mierzalne** — art. 321 § 1 KPC (sąd związany granicami żądania).
5. **Most w E sprzężony z bramką 8** — co E *wskazuje*, bramka 8 *weryfikuje* 1:1 z bazą LEX.
6. **Po M5 → pełny re-audyt DanacoGate 0–9** (audit-final).

---

## Powiązania

- Moduł: [`../../../stages/redakcja/modules/danaco-mod-pismo.md`](../../../stages/redakcja/modules/danaco-mod-pismo.md)
- Etap: [`../../../stages/redakcja/SKILL.md`](../../../stages/redakcja/SKILL.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) (M5)
- Warstwa językowa (wejście): [`../danaco-styl/SKILL.md`](../danaco-styl/SKILL.md) (M2 — most P5)
- Zarzuty / zabezpieczenie (wejście warunkowe): [`../danaco-zarzuty/SKILL.md`](../danaco-zarzuty/SKILL.md), [`../danaco-zabezpieczenie/SKILL.md`](../danaco-zabezpieczenie/SKILL.md)
- Doręczenia (następny): [`../danaco-doreczenia/SKILL.md`](../danaco-doreczenia/SKILL.md) (M6)
- Bramki (infra): [`../../infra-group/danaco-gate/SKILL.md`](../../infra-group/danaco-gate/SKILL.md)
- Zasada czystości brandowej (learning): [`../../../learning/zasada-czystosci-brandowej.md`](../../../learning/zasada-czystosci-brandowej.md)
- Kontrakt wywołania: [`contract.md`](./contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
