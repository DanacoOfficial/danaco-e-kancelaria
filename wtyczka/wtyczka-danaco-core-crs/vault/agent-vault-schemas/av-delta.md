---
name: av-delta
description: >-
  Schemat JSON nowego pliku roboczego dla każdej sesji delta (av-delta), wspólnego dla delegatury delta — nie nadpisuje vaulta bazowego, integrowany przez merge do vault.delta_N i sekcji bazowych wg wyniku. Definiuje pola: identyfikator sesji, opis zapalnika z klasą A-E i celem adwersaryjnym, twardy warunek powrotu do akt R6 (FALSE/UNCERTAIN/TRUE), wynik dla każdego etapu w pięciu trybach R5 (UTRZYMAJ, KORYGUJ, UZUPEŁNIJ, DODATKOWY, WYCOFANIE) z zakresem i uzasadnieniem oraz listę pism.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat danaco-agent-vault-delta (wynik delta)

> **Charakter:** NOWY plik per każda sesja `danaco-delta`. **NIE nadpisuje** `danaco-agent-vault`
> z sesji bazowej. Vault roboczy wszystkich agentów w delegaturze delta. Po PASS orchestrator
> integruje przez merge do `vault.delta_[N]` i — wg wyniku — do sekcji bazowych.

---

## 1. ROLA SCHEMATU — DLACZEGO OSOBNY PLIK PER SESJA

Tryb DELTA to **ponowne uruchomienie pipeline'u** wywołane zapalnikiem (nowe okoliczności:
doręczony wyrok, nowy dokument, stagnacja, wątek równoległy). Delegatura delta każdego agenta
zapisuje wynik NIE do swojego vaulta bazowego, lecz do **wspólnego pliku sesji delta** — bo:

1. **Nienadpisywalność wyniku bazowego** — wynik bazowy pozostaje nienaruszony jako stan na dzień
   pierwotnego pisma (audyt, należyta staranność).
2. **Spójność sesji** — wszystkie wyniki delta jednej sesji (case→akta→ratio→strategia→sad→
   redakcja) żyją w jednym pliku, co odzwierciedla atomowość operacji delta.
3. **Przyrostowość** — delta to warstwa nad wynikiem bazowym; merge do vault zachowuje obie warstwy.

### Metodyka prawnicza

- **Zapalnik OTWARTY** (nieenumeratywny) — klasy A–E to przykłady, nie taksonomia. System
  reaguje na każdą istotną zmianę okoliczności, nie tylko na skatalogowane przypadki.
- **Twardy warunek powrotu do akt (R6, v2 + filtr relacyjny):** trójstanowy
  FALSE/UNCERTAIN/TRUE z domniemaniem FALSE — decyzja TWARDA (if/then), nie uznaniowa.
- **Pięć trybów wyniku (R5):** UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / **WYCOFANIE**.

---

## 2. WŁASNOŚĆ I PRAWA

```
Format:     JSON — NOWY plik per sesja delta (id = timestamp + zapalnik)
WRITE:      danaco-agent-[etap] (delegatura delta) → danaco-agent-vault-delta (sesja)
READ:       vault.[etap] (poprzedni wynik bazowy), danaco-log (daty — stagnacja), zapalnik z promptu
INTEGRACJA: orchestrator → merge do vault.delta_[N] + sekcje bazowe wg wyniku
NIE nadpisuje: danaco-agent-vault z sesji bazowej
```

---

## 3. SCHEMAT (per sesja delta)

```json
{
  "agent_vault_delta": {
    "sesja_id":  "2026-07-02T09:00:00+02:00 | zapalnik: wyrok SO oddalający powództwo",
    "zapalnik":  { "opis": "Doręczenie wyroku Sądu Okręgowego oddalającego powództwo w całości",
                   "klasa": "A", "cel_adwers": "sad",
                   "twardy_warunek_akt": { "stan": "TRUE", "uzasadnienie": "wyrok wymaga analizy uzasadnienia w aktach" } },
    "wywolanie": "delta",
    "per_etap": {
      "delta-case": {
        "wynik": "KORYGUJ", "zakres": ["rezim_procesowy.instancja"],
        "uzasadnienie": "środek zaskarżenia → instancja II (SA); właściwość zmieniona" },
      "delta-akta": {
        "wynik": "UZUPEŁNIJ", "zakres": ["dekompozycja_narracji"],
        "uzasadnienie": "6-wymiarowa dekompozycja uzasadnienia wyroku jako narracji adwersaryjnej (sąd)" },
      "delta-ratio": {
        "wynik": "DODATKOWY", "zakres": ["subsumpcja"],
        "uzasadnienie": "kotwica 5-el. PER ZARZUT: naruszenie 484 §2 KC (materialne) + art. 233 KPC (procesowe)" },
      "delta-strategia": {
        "wynik": "DODATKOWY", "zakres": ["linia_wiodaca"],
        "uzasadnienie": "nowa linia per apelacja (additive); prognoza: utrzymanie 0.4 / zmiana 0.45 / uchylenie 0.15" },
      "delta-sad": {
        "wynik": "KORYGUJ", "zakres": ["iteracja_delta"],
        "uzasadnienie": "konfrontacja nowej linii apelacyjnej z tezą sądu II instancji" },
      "delta-redakcja": {
        "wynik": "UZUPEŁNIJ", "zakres": ["apelacja"],
        "uzasadnienie": "apelacja z zarzutami zaskarżeniowymi (hierarchia KPC: 379→materialne→procesowe→fakty)" }
    },
    "pismo": [ { "typ": "apelacja", "plik": "apelacja_v1.pdf", "hash": "sha256:…" } ]
  }
}
```

> Gdy delta nie wymaga pisma: `"pismo": "brak pisma — delta analityczna"`.

### Pola — typy, semantyka, walidacja

| Pole | Typ | Semantyka | Walidacja |
|---|---|---|---|
| `sesja_id` | string | timestamp + opis zapalnika | unikalny; format `ISO \| opis` |
| `zapalnik.opis` | string | opis nowych okoliczności | niepusty |
| `zapalnik.klasa` | enum | klasa (przykładowa, nie taksonomia) | ∈ {A,B,C,D,E,otwarta} |
| `zapalnik.cel_adwers` | enum | adwersarz delty | ∈ {przeciwnik, sad, organ} |
| `zapalnik.twardy_warunek_akt.stan` | enum | R6 — trójstanowy | ∈ {FALSE, UNCERTAIN, TRUE}; domniemanie FALSE |
| `wywolanie` | const | zawsze `delta` | `"delta"` |
| `per_etap.delta-[etap].wynik` | enum | tryb wyniku (R5) | ∈ {UTRZYMAJ, KORYGUJ, UZUPEŁNIJ, DODATKOWY, WYCOFANIE} |
| `per_etap.delta-[etap].zakres` | array\|null | zmienione sekcje | `null` jeśli UTRZYMAJ |
| `per_etap.delta-[etap].uzasadnienie` | string | opis delty | niepusty |
| `pismo` | array\|string | artefakty PDF lub adnotacja | lista lub `"brak pisma — delta analityczna"` |

---

## 4. PIĘĆ TRYBÓW WYNIKU (R5) — SEMANTYKA MERGE

| Wynik | Co znaczy | Operacja merge na vault |
|---|---|---|
| **UTRZYMAJ** | sekcja bez zmian | brak zmian w sekcji bazowej; adnotacja w delta_[N] |
| **KORYGUJ** | sekcja wymaga aktualizacji | zastąpienie wskazanego `zakres` |
| **UZUPEŁNIJ** | nowe dane additive | dopisanie elementów (stare zachowane) |
| **DODATKOWY** | równoległa nowa treść | nowa gałąź obok dotychczasowej (np. linia per zaskarżenie) |
| **WYCOFANIE** | obalenie wcześniejszej tezy/linii | flaga `status:"wycofana"` + uzasadnienie (NIE delete) |

---

## 5. TWARDY WARUNEK POWROTU DO AKT (R6) — DECYZJA TWARDA

```
   zapalnik
      │
   twardy_warunek_akt.stan = ?
      │
   ┌──┴───────────────┬──────────────────┐
 FALSE (domniemanie) UNCERTAIN          TRUE
   │                  │                  │
 brak powrotu     filtr relacyjny →   OBLIGATORYJNY powrót do akt
 (delta lekka)    rozstrzygnięcie     (delta-akta pełna)
                  TRUE/FALSE
```

To **decyzja binarna kodowana w kontraktach** (if/then), nie uznaniowa. Filtr relacyjny (v2)
rozstrzyga przypadki UNCERTAIN przez analizę relacji zapalnika do dotychczasowego materiału.
Szczegóły: `../../stages/delta/twardy-warunek-akt.md`.

---

## 6. PRZYPADKI SZCZEGÓLNE ZAPALNIKA

| Zapalnik | Adwersarz | Charakterystyka delty |
|---|---|---|
| Niekorzystne rozstrzygnięcie sądu | `sad` | sąd = narracja adwersaryjna; 6-wym. dekompozycja; kotwica per zarzut; pismo = apelacja/kasacja |
| Stagnacja procesowa | `organ` | czas bezczynności z `danaco-log`; skarga na przewlekłość (ustawa 17.06.2004 art. 2 §1, 4, 12); pismo = skarga/ponaglenie |
| Nowy dokument | `przeciwnik` | OCR + streszczenie + aktualizacja narracji; pismo = odpowiedź/stanowisko |
| Wątek równoległy | wg wątku | UTRZYMAJ główny + DODATKOWY ocena wątku |

---

## 7. POWIĄZANIE Z TBD-06

```jsonc
"wywolanie": { "const": "delta" },
"twardy_warunek_akt.stan": { "enum": ["FALSE","UNCERTAIN","TRUE"], "default": "FALSE" },
"per_etap.*.wynik": { "enum": ["UTRZYMAJ","KORYGUJ","UZUPEŁNIJ","DODATKOWY","WYCOFANIE"] },  // R5
// reguła: wynik==UTRZYMAJ ⟹ zakres==null
// reguła: nowy plik per sesja — NIE nadpisuje pliku bazowego av
```

---

## 8. REGUŁY BRZEGOWE I LEARNING

1. **Nowy plik, nie nadpisanie.** Każda sesja delta = osobny plik; wynik bazowy nietknięty.
2. **Zapalnik otwarty.** Klasy A–E to przykłady — system reaguje na każdą istotną zmianę,
   także spoza listy (`klasa: "otwarta"`).
3. **Twardy warunek = if/then (R6).** Domniemanie FALSE; UNCERTAIN rozstrzyga filtr relacyjny;
   TRUE = obligatoryjny powrót do akt. Decyzja nie jest uznaniowa.
4. **WYCOFANIE nie kasuje (R5).** Wycofana teza dostaje flagę + uzasadnienie; pozostaje materiałem audytu.
5. **Delta analityczna ≠ pusta.** Brak pisma to też wynik — wpis w log „delta analityczna —
   pismo niewymagane"; vault dostaje nową wersję z `delta_[N]`.
6. **Merge wg wyniku.** Orchestrator integruje per tryb (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/
   WYCOFANIE) — patrz [`../_vault-master-schema.md`](../_vault-master-schema.md) §5.

> **Learning — delta to dyscyplina przyrostu, nie przepisywanie:** pokusą jest „przerobienie"
> sprawy od nowa po każdym zdarzeniu. Architektura tego zabrania: delta odpowiada na pytanie
> „co KONKRETNIE zmienia ten zapalnik", sekcja po sekcji, z twardym warunkiem powrotu do akt.
> Kontrprzykład: agent po doręczeniu wyroku nadpisuje całą strategię bazową → traci się dowód
> pierwotnej linii i jej zasadności na dzień pozwu. Wzorzec: UTRZYMAJ to, co aktualne;
> KORYGUJ/UZUPEŁNIJ/DODATKOWY to, co zmienia zapalnik; WYCOFAJ to, co zapalnik obalił —
> wszystko w nowym pliku sesji, z zachowaniem wyniku bazowego.

---

## 9. POWIĄZANIA

- Master vault (merge §5): [`../_vault-master-schema.md`](../_vault-master-schema.md) (`vault.delta_[N]`)
- Etap delta: `../../stages/delta/` · Zapalnik: `../../stages/delta/zapalnik.md`
- Twardy warunek: `../../stages/delta/twardy-warunek-akt.md` · Zasada delta: `../../stages/delta/zasada-delta.md`
- Sad jako adwersarz: `../../stages/delta/sad-jako-adwersarz.md` · Stagnacja: `../../stages/delta/stagnacja-procesowa.md`
- Wersjonowanie (nowy plik per sesja): [`../versioning.md`](../versioning.md) (§6)
- Wszystkie schematy etapów: [`av-case.md`](av-case.md) · [`av-akta.md`](av-akta.md) · [`av-ratio.md`](av-ratio.md) · [`av-strategia.md`](av-strategia.md) · [`av-sad.md`](av-sad.md) · [`av-redakcja.md`](av-redakcja.md)
- TBD: `../../tbd/tbd-06-vault-json-schema.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
