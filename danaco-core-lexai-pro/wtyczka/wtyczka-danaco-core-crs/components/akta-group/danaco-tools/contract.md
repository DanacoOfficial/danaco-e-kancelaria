---
name: danaco-tools-contract
description: >-
  Kontrakt wywołania komponentu danaco-tools — zasób wykonawczy etapu
  danaco-akta w module danaco-mod-ocr (M1), używany też przy finalizacji
  dokumentów. Doprowadza surowy materiał akt (PDF, skany, obrazy) do postaci
  nadającej się do analizy: ekstrakcja tekstu i tabel, OCR, hash, porównanie
  wersji oraz skład DOCX→PDF na wyjściu. Dostarcza materiał, nie ustala faktów;
  bez bramek własnych. Agent wykonujący: danaco-agent-akta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — `danaco-tools`

> Kontrakt **wywołania komponentu** (alias `contract`). Pełna metodyka: [`SKILL.md`](SKILL.md).
> Kontrakt **dualny agenta etapu** (bieg bazowy + delta): [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md).

## Identyfikator kanonalny

`danaco-tools`

## Rola

Zasób wykonawczy etapu akta: rozpoznanie struktury PDF, ekstrakcja tekstu i tabel,
OCR skanów i obrazów, hash (prowenancja), porównanie wersji oraz skład DOCX→PDF
przy finalizacji. Dostarcza **surowy materiał**, nie ustala faktów.

## Etap i moduł

Etap: `danaco-akta` · Moduł: `danaco-mod-ocr` (M1 — wczytanie techniczne).
Wykorzystywany powtórnie na wyjściu toku przy finalizacji dokumentów (redakcja/studio).

## Warunek aktywacji (bieg bazowy / delta)

```
bazowy : ZAWSZE na początku etapu akta (M1) + przy finalizacji pisma.
delta  : WARUNKOWY — gdy zapalnik wnosi nowe dokumenty do wczytania
         (klasa „nowe dokumenty"); wczytanie WYŁĄCZNIE nowych plików.
```

## Kontrakt I/O

**Wejście:**
```
danaco-index (READ)  : katalog plików akt (lokalizacja na VPS)
vault.case (READ)    : strony, sygnatura (kontekst)
pliki                : PDF natywne / skany PDF / obrazy (JPG/PNG/TIFF) / DOCX (wyjście)
capabilities         : raport dostępności składników (OCR, skład PDF)
```

**Wyjście:**
```
surowy materiał      : tekst + tabele → danaco-diagnostic (M3/M4), danaco-streszczenia (M2)
danaco-index (WRITE) : index_dokumentow[] {id, nazwa, data, typ, hash, status}
eksport (WRITE)      : DOCX→PDF + SHA-256 eksportu; diff wersji
```

**Koperta zwrotki:** `{ok, dane|blad{kod, opis, szczegoly}, wersja, ostrzezenia?}`.
Braki składników → `ostrzezenia` / `blad.kod` (łagodna degradacja jawna).

## Narzędzia (kontrakt wywołania)

`danaco-tool-capabilities`, `danaco-tool-pdf-analiza`, `danaco-tool-pdf-tekst`,
`danaco-tool-pdf-tabele`, `danaco-tool-ocr-pdf`, `danaco-tool-ocr-obraz`,
`danaco-tool-hash`, `danaco-tool-diff`, `danaco-tool-docx-na-pdf`.

## Bramki per-modułowe

| Bramka | Status | Uwaga |
|---|---|---|
| — | brak | Komponent narzędziowy. Integralność materiału (hash) i pokrycie (próg P2 ≥30 wczytanych) egzekwowane **pośrednio** przez bramkę 2 i 7 realizowane w `danaco-diagnostic` (M3/M4). |

## Zależności

```
WCZEŚNIEJ: danaco-index (katalog akt z danaco-case)
PO        : danaco-streszczenia (M2) ← materiał tekstowy
            danaco-diagnostic   (M3/M4) ← materiał + tabele
            danaco-compas       (M1) ← index_dokumentow[] do pomiaru COVERAGE
NA WYJŚCIU: danaco-redakcja/danaco-studio ← skład DOCX→PDF + hash eksportu
```

## Błędy (kody i obsługa)

| Kod | Przyczyna | Obsługa |
|---|---|---|
| `E_TOOLS_OCR_NA` | Składnik OCR niedostępny (`capabilities`=false) | Dokument oznaczony „wymaga OCR", `ostrzezenie`, luka dla diagnostyki — NIE symuluj treści |
| `E_TOOLS_SKLAD_NA` | Składnik składu PDF niedostępny | Finalizacja torem alternatywnym (`danaco-studio`), adnotacja |
| `E_TOOLS_BRAK_HASH` | Próba zasilenia diagnostyki dokumentem bez hasha | Odmowa — wymuszenie `danaco-tool-hash` (brak prowenancji) |
| `E_TOOLS_PDF_USZK` | PDF uszkodzony / nieczytelny po `pdf-analiza` | Oznacz nieczytelny, `ostrzezenie`, eskalacja do operatora |

## Zasady specyficzne

- Na PDF **zawsze** najpierw `danaco-tool-pdf-analiza`; dobór ekstrakcji wg jej wyniku.
- Każdy dokument i eksport zahashuj — bez hasha nie ma prowenancji.
- Łagodna degradacja jawna: brak OCR/składu → dokument oznaczony, treść nigdy zmyślana.
- Nie interpretuj treści — dostarczasz materiał; fakty ustala `danaco-diagnostic`.

## Zakazy

- Udawanie treści nieodczytanego dokumentu.
- Wprowadzanie „faktów" do rejestru z pominięciem diagnostyki.
- Eksport bez sumy kontrolnej.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
