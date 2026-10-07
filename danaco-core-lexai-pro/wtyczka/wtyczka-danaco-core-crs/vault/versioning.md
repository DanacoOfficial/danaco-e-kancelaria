---
name: versioning
description: >-
  Reguły wersjonowania i integralności danych wspólne dla danaco-vault,
  danaco-index i danaco-log — zasada „1 zadanie (eksport orchestratora) = 1
  wersja”, niemutowalność wersji, klucz wersji w vault.meta (wersja, timestamp,
  wersja_bazowa, hash_vault), metodyka liczenia hash SHA-256 z kanoniczną
  serializacją, archiwizacja poprzednich wersji na VPS (read-only) oraz odrębna
  logika wersjonowania av-sad (w każdej iteracji) i av-delta (dla każdej
  sesji) jako dowód przebiegu prac pełnomocnika.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Wersjonowanie i integralność danych — danaco-vault

> Reguły wspólne dla [`danaco-vault`](_vault-master-schema.md), [`danaco-index`](danaco-index-schema.md)
> i [`danaco-log`](danaco-log-schema.md).

---

## 1. ROLA I CEL

Wersjonowanie w Danaco to **mechanizm dowodowy przebiegu prac**, nie wygoda techniczna.
Każdy stan vault, na podstawie którego wytworzono pismo lub podjęto decyzję, musi być
**zachowany i odtwarzalny** — tak by w razie sporu odtworzyć, na jakim materiale
opierało się dane rozstrzygnięcie. Architektura przyjmuje zasadę naczelną:

> **1 ZADANIE (eksport orchestratora) = 1 WERSJA vault.**
>
> Wersja jest **niemutowalna**: raz utworzona, nigdy nie jest nadpisywana ani kasowana.
> Nowa praca tworzy nową wersję; poprzednia trafia do archiwum na VPS.

### Metodyka prawnicza

Niemutowalność wersji odpowiada zasadzie **stałości akt** — materiał, na podstawie którego
sąd lub pełnomocnik podjął czynność, nie może zostać wstecznie zmieniony. Gdyby w trybie
delta zmodyfikować pismo i nadpisać poprzedni vault, utracilibyśmy dowód, że *poprzednie*
pismo opierało się na *poprzednim* stanie wiedzy. To zabezpiecza pełnomocnika przed
zarzutem działania na nieaktualnym materiale i jest fundamentem należytej staranności.

---

## 2. JEDNOSTKA WERSJI — CO LICZY SIĘ JAKO „1 ZADANIE"

| Operacja | Czy tworzy nową wersję? | Klucz wersji |
|---|---|---|
| Eksport bazowy (Gate 9 DOPUSZCZONE) | **TAK** | `timestamp` eksportu |
| Eksport delta (Gate DOPUSZCZONE) | **TAK** | `timestamp` eksportu |
| Delta analityczna (UTRZYMAJ, brak PDF) | **TAK** (wersja vault z `delta_[N]`) | `timestamp` |
| Takeover STAN 2 zakończony eksportem | **TAK** | `timestamp` |
| Retry bramki (wewnątrz etapu) | **NIE** | — (ślad w log/przesianie) |
| Iteracja sad (PETL×3) | **NIE** dla vault | — (`av-sad` ma własne wersjonowanie per iteracja) |
| Sygnalizacja nowego dokumentu | **NIE** dla vault | (index: nowy wpis dokumentu) |

> **Zasada graniczna:** wersję vault tworzy **wyłącznie eksport orchestratora** (zakończenie
> zadania bramką 9). Czynności wewnątrz etapu (retry, iteracje, przesiania) są śladowane w
> `danaco-log`, ale nie podbijają numeru wersji vault.

---

## 3. KLUCZ WERSJI I METRYCZKA

Wersja jest identyfikowana przez `vault.meta`:

```json
"meta": {
  "id_sprawy":  "DNC-2026-000123",
  "wersja":     7,                              // licznik monotoniczny (bieg bazowy + delta razem)
  "timestamp":  "2026-06-29T16:42:00+02:00",    // ISO-8601 z offsetem strefy — KLUCZ wersji
  "wywolanie":  "delta",
  "wersja_bazowa": 6,                            // wersja, na której oparto tę (łańcuch)
  "hash_vault": "sha256:…",
  "hash_sekcji":{ "case":"sha256:…", "akta":"sha256:…", "ratio":"sha256:…",
                  "strategia":"sha256:…", "redakcja":"sha256:…" }
}
```

- **`wersja`** — licznik całkowity, rosnący monotonicznie (nie resetuje się przy delta).
- **`timestamp`** — kanoniczny klucz wersji (ISO-8601 + offset). Dwa eksporty nigdy nie mają
  tego samego timestampu (gwarancja: orchestrator serializuje eksporty).
- **`wersja_bazowa`** — wersja-rodzic; buduje łańcuch pochodzenia (delta_N opiera się na N−1).

---

## 4. HASH INTEGRALNOŚCI — METODYKA

```
Algorytm:        SHA-256
hash_sekcji[X] = SHA-256( kanoniczna_serializacja( vault.[X] ) )
hash_vault     = SHA-256( hash_sekcji.case ‖ … ‖ hash_sekcji.redakcja ‖ meta_bez_hash )
hash_integ     = SHA-256( hash_vault ‖ hash_index ‖ hash_PDF )   // zapisywany w danaco-log
```

**Kanoniczna serializacja** (warunek powtarzalności hash): klucze sortowane alfabetycznie,
UTF-8, bez whitespace nieznaczącego, liczby w formacie kanonicznym. Bez kanonizacji ten sam
stan dałby różne hashe → hash bezużyteczny jako kotwica integralności.

### Zastosowania hash

1. **Wykrycie naruszenia** — ponowny odczyt wersji: przeliczony hash ≠ zapisany → STOP +
   `error_log` w `danaco-log` (sygnał uszkodzenia/podmiany archiwum).
2. **Kotwica wersjonowania** — `hash_vault` jednoznacznie identyfikuje treść wersji
   (dwie wersje o tym samym hash = identyczna treść).
3. **Audyt eksportu** — `hash_integ` w logu wiąże wersję vault z konkretnym index i PDF
   wytworzonym w tym eksporcie (dowód spójności kanału 1 i kanału 2).

---

## 5. ARCHIWIZACJA NA VPS

```
Lokalizacja:  /srv/danaco/vault/<id_sprawy>/
              ├── vault_v1_2026-03-14T10-00-00.json     (archiwum, read-only)
              ├── vault_v2_2026-03-20T11-30-00.json     (archiwum, read-only)
              ├── …
              └── vault_current.json                     (symlink → najnowsza wersja)
```

- **Poprzednie wersje NIE są kasowane** — przenoszone do archiwum (read-only).
- `vault_current.json` wskazuje aktualną wersję (to ją czyta Hub przez `danaco-most`).
- Archiwum jest **materiałem dowodowym** — podlega tej samej ochronie co akta; kasowanie
  archiwum = utrata audytu (zakaz analogiczny do nieusuwalności logu).

---

## 6. WERSJONOWANIE SZCZEGÓLNE — `av-sad` I `av-delta`

Dwa schematy mają **własną logikę wersjonowania** odmienną od głównego vault:

| Plik | Jednostka „wersji" | Reguła |
|---|---|---|
| [`av-sad`](agent-vault-schemas/av-sad.md) | **iteracja** (max 3 per sesja) | NIENADPISYWALNY per iteracja — każda iteracja zachowana odrębnie (append) |
| [`av-delta`](agent-vault-schemas/av-delta.md) | **sesja delta** | NOWY plik per sesja — NIE nadpisuje pliku bazowego av |

> **Dlaczego osobno:** iteracje sad to dowód przebiegu konfrontacji (PETL×3) — orchestrator
> musi mieć wszystkie 3 tezy obalające dla takeover-dossier (reguła 3-strike). Gdyby
> iteracja nadpisywała poprzednią, utracilibyśmy materiał do wzmocnienia linii. Analogicznie
> sesja delta to odrębny przyrost — nie wolno jej zlać z wynikiem bazowym.

---

## 7. DIAGRAM CYKLU WERSJI

```
   wersja N-1 (archiwum)
        │
   delta / bieg bazowy → przesianie → integracja (merge)
        │
   wersja N:  meta.wersja=N · timestamp · wersja_bazowa=N-1 · hash_vault · hash_sekcji
        │
   ┌────┴─────────────────────────┐
   │ archiwizacja: vault_vN.json   │  (read-only, na VPS)
   │ symlink vault_current → vN    │
   │ wpis danaco-log + hash_integ  │
   └──────────────────────────────┘
```

---

## 8. REGUŁY BRZEGOWE I PUŁAPKI

1. **Nigdy „w miejscu".** Edycja istniejącej wersji jest zakazana — zawsze nowa wersja.
2. **Timestamp unikalny.** Serializacja eksportów gwarantuje brak kolizji timestampów.
3. **Hash bez kanonizacji = bezużyteczny.** Implementacja MUSI używać kanonicznej serializacji.
4. **Licznik nie resetuje się przy delta.** `wersja` rośnie przez bieg bazowy i deltę wspólnie.
5. **Archiwum chronione jak akta.** Kasowanie archiwum = naruszenie audytu (zakazane).
6. **`av-sad`/`av-delta` mają własny cykl.** Nie podlegają regule „1 eksport = 1 wersja
   vault" — mają wersjonowanie per iteracja / per sesja.
7. **Wersja powstaje tylko na eksporcie.** Retry/iteracje nie podbijają `meta.wersja`.

---

## 9. LEARNING — WERSJA JAKO STAN WIEDZY W CZASIE

> **Pytanie kontrolne:** „Na jakim stanie wiedzy opierało się pismo z dnia X?"
> Odpowiedź musi pochodzić z konkretnej, niemutowalnej wersji vault z tamtego timestampu.

- Wersjonowanie pozwala odpowiedzieć na pytanie sądu/klienta: *czym pełnomocnik dysponował,
  gdy podejmował decyzję* — kluczowe dla oceny należytej staranności.
- **Kontrprzykład:** w trybie delta agent „poprawia" pozew i nadpisuje vault v3 → traci się
  dowód, że pierwotny pozew (v3) był poprawny na dzień złożenia; zarzut przeciwnika
  „pełnomocnik działał na błędnym materiale" staje się nie do odparcia.
- **Wzorzec:** delta tworzy v4 jako przyrost nad v3; v3 pozostaje w archiwum jako stan na
  dzień złożenia pozwu, v4 jako stan po doręczeniu nowego dokumentu. Łańcuch
  `wersja_bazowa` wiąże je w spójną historię.

---

## 10. POWIĄZANIA

- Schemat master vault (sekcja `meta`): [`_vault-master-schema.md`](_vault-master-schema.md)
- Indeks (wersjonowanie wpisów dokumentów): [`danaco-index-schema.md`](danaco-index-schema.md)
- Dziennik (1 wpis = 1 eksport): [`danaco-log-schema.md`](danaco-log-schema.md)
- Sad (wersjonowanie per iteracja): [`agent-vault-schemas/av-sad.md`](agent-vault-schemas/av-sad.md)
- Delta (nowy plik per sesja): [`agent-vault-schemas/av-delta.md`](agent-vault-schemas/av-delta.md)
- Wdrożenie VPS archiwum: `../meta/` · kontrakt orchestratora SEKCJA 6
- TBD: `../tbd/tbd-06-vault-json-schema.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
