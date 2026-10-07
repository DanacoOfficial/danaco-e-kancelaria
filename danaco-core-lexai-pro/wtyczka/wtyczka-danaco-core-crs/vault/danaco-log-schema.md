---
name: danaco-log
description: >-
  Schemat opisowy pliku prawdy danaco-log — nieusuwalny, append-only dziennik
  czynności orchestratora: wpisy eksportowe (timestamp, tryb bazowy/delta, zakres
  etapów, wynik, wykonawca, hash_integ) oraz sekcja przesianie[] rejestrująca
  decyzje PRZYJĘTA/FLAGOWANA/ODRZUCONA wobec treści agentów (reguła R8). Opisuje
  własność (orchestrator READ+APPEND, brak DELETE/UPDATE), słownik wyników i rolę
  logu jako dowodu należytej staranności pełnomocnika na potrzeby apelacji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat danaco-log (dziennik nieusuwalny)

> Append-only dziennik czynności orchestratora: nieusuwalny ślad każdego eksportu i każdej
> decyzji przesiania. Plik prawdy nr 3 — obok [`danaco-vault`](_vault-master-schema.md) i
> [`danaco-index`](danaco-index-schema.md).

---

## 1. ROLA I CEL

`danaco-log` to **dziennik podawczy systemu** — nieusuwalny zapis tego, co orchestrator
zrobił, kiedy, z jakim wynikiem i przez kogo (który agent / takeover). Pełni dwie funkcje
procesowe nie do zastąpienia przez vault ani index:

1. **Audytowalność czynności** — odtworzenie sekwencji decyzji systemu na potrzeby kontroli
   jakości, apelacji (art. 368 § 1 pkt 2–3 KPC) lub wykazania należytej staranności pełnomocnika.
2. **Audytowalność integracji** — sekcja `przesianie[]` rejestruje, co orchestrator
   PRZYJĄŁ / FLAGOWAŁ / ODRZUCIŁ z wyników agentów (R8), tak by decyzja „dlaczego tej tezy
   nie uwzględniono" była weryfikowalna.

### Metodyka prawnicza

Dziennik realizuje zasadę **nieusuwalności śladu** analogiczną do zakazu modyfikacji
protokołu rozprawy (art. 158–160 KPC). Wpis raz dokonany jest **niezmienialny i nieusuwalny** —
korekta następuje przez nowy wpis odsyłający do poprzedniego, nigdy przez nadpisanie.
To zabezpiecza integralność dowodu przebiegu prac: gdyby klient zarzucił pełnomocnikowi
zaniechanie, log wykazuje, że dana czynność (np. analiza terminu przedawnienia) została wykonana w określonym czasie.

---

## 2. CHARAKTER I WŁASNOŚĆ

```
Format:    JSON append-only (lista wpisów + sekcja przesianie[])
Charakter: NIEUSUWALNY — żadna operacja nie usuwa ani nie modyfikuje istniejących wpisów
Zasada:    1 wpis eksportowy = 1 eksport orchestratora
```

| Podmiot | Prawo | Uzasadnienie |
|---|---|---|
| `danaco_orchestrator` | **READ + APPEND** (NIE DELETE, NIE UPDATE) | jedyny autor wpisów; arbiter czynności |
| `danaco-agent-[etap]` | **READ ONLY** | mogą czytać historię (np. delta liczy stagnację z dat) |
| `danaco-most` (Hub) | **READ** | prezentacja przebiegu, oś czasu czynności |

> **Inwariant:** brak operacji DELETE/UPDATE w API logu. Implementacja `danaco-tool-orchestrator-log`
> wystawia wyłącznie `append`. Próba modyfikacji = naruszenie architektury.

---

## 3. STRUKTURA — WPIS EKSPORTOWY

```json
{
  "log": {
    "id_sprawy": "DNC-2026-000123",
    "wpisy": [
      {
        "timestamp":    "2026-06-29T16:42:00+02:00",
        "wywolanie":    "bazowe",
        "zapalnik":     null,
        "klasa":        null,
        "cel_adwers":   null,
        "zakres":       ["case", "akta", "ratio", "strategia", "sad", "redakcja"],
        "artefakty":    [
          { "etap": "redakcja", "pdf": "pismo_pozew_v1.pdf", "hash": "sha256:…" }
        ],
        "wynik":        "DOPUSZCZONE",
        "wyniki_delta": null,
        "wykonawca":    {
          "case": "danaco-agent-case", "akta": "danaco-agent-akta",
          "ratio": "danaco-agent-ratio", "strategia": "danaco-agent-strategia",
          "sad": "danaco-agent-sad", "redakcja": "danaco-agent-redakcja"
        },
        "error_log":    null,
        "hash_integ":   "sha256:… (vault + index + PDF)"
      },
      {
        "timestamp":    "2026-07-02T09:15:00+02:00",
        "wywolanie":    "delta",
        "zapalnik":     "Doręczenie wyroku Sądu Okręgowego oddalającego powództwo",
        "klasa":        "A",
        "cel_adwers":   "sad",
        "zakres":       ["akta", "ratio", "strategia", "redakcja"],
        "artefakty":    [ { "etap": "redakcja", "pdf": "apelacja_v1.pdf", "hash": "sha256:…" } ],
        "wynik":        "DOPUSZCZONE",
        "wyniki_delta": { "akta": "UZUPEŁNIJ", "ratio": "KORYGUJ",
                          "strategia": "DODATKOWY", "redakcja": "UZUPEŁNIJ" },
        "wykonawca":    { "akta": "danaco-agent-akta", "ratio": "danaco_orchestrator",
                          "strategia": "danaco-agent-strategia", "redakcja": "danaco-agent-redakcja" },
        "error_log":    null,
        "hash_integ":   "sha256:…"
      }
    ],
    "przesianie": [ /* patrz §5 */ ]
  }
}
```

### Pola wpisu eksportowego — typy, semantyka, walidacja

| Pole | Typ | Semantyka | Walidacja |
|---|---|---|---|
| `timestamp` | datetime ISO-8601 | czas eksportu | strefa `+02:00`/`+01:00`; monotonicznie rosnący |
| `wywolanie` | enum | tryb operacji | ∈ {`bazowe`, `delta`} |
| `zapalnik` | string\|null | opis okoliczności (jeśli delta) | `null` IFF `wywolanie=bazowe` |
| `klasa` | enum\|null | klasa zapalnika delta | ∈ {`A`,`B`,`C`,`D`,`E`,`otwarta`}\|null; `null` IFF wywołanie bazowe |
| `cel_adwers` | enum\|null | kto jest adwersarzem delty | ∈ {`przeciwnik`,`sad`,`organ`}\|null; `null` IFF wywołanie bazowe |
| `zakres` | array<enum> | etapy objęte operacją | ⊆ {case,akta,ratio,strategia,sad,redakcja}; niepusty |
| `artefakty` | array<object> | PDF per etap | `[]` jeśli brak (np. delta analityczna) |
| `wynik` | enum | rozstrzygnięcie końcowe | ∈ {`DOPUSZCZONE`,`DO_POPRAWY`,`ZABLOKOWANE`,`STOP`,`PETL_3xFAIL_PRZEPUSC`} |
| `wyniki_delta` | object\|null | wynik per etap (delta) | `{etap: UTRZYMAJ\|KORYGUJ\|UZUPEŁNIJ\|DODATKOWY\|WYCOFANIE}`\|null |
| `wykonawca` | object | autor per etap | wartości: `danaco-agent-[etap]` \| `danaco_orchestrator` (takeover STAN 2) |
| `error_log` | array\|null | opisy błędów | `null` jeśli brak błędów |
| `hash_integ` | string | SHA-256 vault+index+PDF po eksporcie | format `sha256:[64 hex]` |

### Słownik `wynik` — mapowanie na stany wyjścia

| `wynik` | Znaczenie | Stan wyjścia |
|---|---|---|
| `DOPUSZCZONE` | Gate 9 PASS → eksport PDF + vault | STAN 1 (autor: agent) lub STAN 2 (takeover) |
| `DO_POPRAWY` | Gate 9 wskazuje etap do zawrócenia | (operacja niezakończona — brak eksportu) |
| `ZABLOKOWANE` | Gate 9 STOP — błąd krytyczny | STAN 3 (error terminalny) |
| `STOP` | STOP konsultacyjny (sad: żadna linia nie przechodzi) | eskalacja do operatora (Danaco Chat) |
| `PETL_3xFAIL_PRZEPUSC` | 3×FAIL w sad + brak lepszej linii → przepuszczenie z adnotacją | STAN 1 z flagą „3×FAIL" |

---

## 4. ZWIĄZEK WPISU Z EKSPORTEM (1:1)

```
   Gate 9 = DOPUSZCZONE
        │
        ├──► KANAŁ 1: PDF dla operatora
        │
        ├──► KANAŁ 2: vault (nowa wersja) + index (jeśli nowe dok.)
        │
        └──► danaco-log.wpisy[] += 1 wpis   (NIEUSUWALNY)
                  │
              hash_integ = SHA-256(vault ‖ index ‖ PDF)
```

**Reguła 1:1** — dokładnie jeden wpis eksportowy na jeden eksport. Operacje niezakończone
eksportem (`DO_POPRAWY`, wewnętrzne retry bramek) **nie** tworzą wpisu eksportowego; ich
ślad (jeśli wymagany) trafia do sekcji `przesianie[]` lub do `error_log` przy najbliższym wpisie.

---

## 5. SEKCJA `przesianie[]` — DZIENNIK INTEGRACJI (R8)

Odrębna, append-only sekcja `danaco-log` — **nie miesza się z wpisami eksportowymi**.
Rejestruje każdą decyzję orchestratora o przyjęciu/odrzuceniu treści z `danaco-agent-vault`.

```json
"przesianie": [
  {
    "timestamp":   "2026-06-29T15:30:00+02:00",
    "sekcja":      "subsumpcja",
    "etap":        "ratio",
    "decyzja":     "PRZYJĘTA",
    "tor":         "automatyczny",
    "przyczyna":   "kotwica 5-elementowa kompletna; cytat zweryfikowany 1:1 (bramka 3 PASS)",
    "bramki_wynik":{ "3": "PASS", "8": "PASS" }
  },
  {
    "timestamp":   "2026-06-29T15:31:00+02:00",
    "sekcja":      "argumentacja_niezbo",
    "etap":        "ratio",
    "decyzja":     "FLAGOWANA",
    "tor":         "orchestrator",
    "przyczyna":   "teza nieoczywista — przyjęta warunkowo, wymaga potwierdzenia w sad",
    "bramki_wynik":{ "7": "PASS" }
  },
  {
    "timestamp":   "2026-06-29T15:32:00+02:00",
    "sekcja":      "orzecznictwo",
    "etap":        "ratio",
    "decyzja":     "ODRZUCONA",
    "tor":         "orchestrator",
    "przyczyna":   "powołane orzeczenie nieaktualne (linia zmieniona uchwałą SN) — pominięte",
    "bramki_wynik":{ "8": "FAIL" }
  }
]
```

### Pola wpisu przesiania

| Pole | Typ | Semantyka |
|---|---|---|
| `timestamp` | datetime ISO-8601 | czas decyzji integracji |
| `sekcja` | string | nazwa przesiewanej sekcji `danaco-agent-vault` |
| `etap` | enum | etap źródłowy |
| `decyzja` | enum | ∈ {`PRZYJĘTA`, `FLAGOWANA`, `ODRZUCONA`} |
| `tor` | enum | ∈ {`automatyczny`, `orchestrator`} (R8 — dwutorowość) |
| `przyczyna` | string | uzasadnienie decyzji (audytowalne) |
| `bramki_wynik` | object | wyniki bramek istotnych dla decyzji |

> **Cel (R8 — przesianie dwutorowe + dziennik):** audytowalność decyzji integracji na
> apelację (**art. 368 § 1 pkt 2–3 KPC**). Strona przeciwna lub sąd musi móc zweryfikować,
> dlaczego pewna teza/cytat nie znalazła się w piśmie — `ODRZUCONA` z przyczyną daje tę odpowiedź.

---

## 6. POWIĄZANIE Z TBD-06

Formalny JSON Schema dla `danaco-log` (wpisy + przesianie) powstaje w **TBD-06**
(`../tbd/tbd-06-vault-json-schema.md`). Kluczowe ograniczenia do zakodowania:

```jsonc
"wynik": { "enum": ["DOPUSZCZONE","DO_POPRAWY","ZABLOKOWANE","STOP","PETL_3xFAIL_PRZEPUSC"] },
"decyzja": { "enum": ["PRZYJĘTA","FLAGOWANA","ODRZUCONA"] },
"tor": { "enum": ["automatyczny","orchestrator"] },
// reguła warunkowa: if wywolanie==bazowe then zapalnik==null AND klasa==null AND cel_adwers==null
```

---

## 7. REGUŁY BRZEGOWE I PUŁAPKI

1. **Zero DELETE/UPDATE.** API logu wystawia wyłącznie `append`. Korekta = nowy wpis z
   odwołaniem do poprzedniego, nigdy modyfikacja.
2. **Rozdział wpisów eksportowych i przesiania.** To dwie odrębne listy w tym samym pliku —
   nie wolno ich mieszać (różny cel audytowy).
3. **`null` dla pól delta przy wywołaniu bazowym.** Spójność: `zapalnik/klasa/cel_adwers/wyniki_delta`
   są `null` wtedy i tylko wtedy, gdy `wywolanie=bazowe`.
4. **Takeover zmienia `wykonawca`.** STAN 2 → dla przejętego etapu `wykonawca` = `danaco_orchestrator`.
5. **`error_log` ≠ STAN 3.** Wpis może mieć `error_log` przy `DOPUSZCZONE` (np. POMINIĘTA
   bramka z adnotacją); STAN 3 to dopiero `wynik=ZABLOKOWANE`.
6. **`hash_integ` liczony PO eksporcie.** Obejmuje finalny vault, index i PDF — kotwica integralności całego eksportu.

---

## 8. LEARNING — LOG JAKO PAMIĘĆ PROCESOWA SYSTEMU

> **Zasada:** „Czego nie ma w logu, tego — procesowo — nie zrobiono."

- Log jest jedynym miejscem, gdzie żyje **historia czynności**. Vault pokazuje *stan obecny*,
  log pokazuje *jak do niego doszło*.
- **Stagnacja procesowa** (delta) liczona jest z `timestamp` wpisów logu — to log dostarcza
  dat do obliczenia czasu bezczynności i terminu skargi na przewlekłość (ustawa z 17.06.2004).
- **Kontrprzykład:** orchestrator odrzuca tezę agenta, ale nie zapisuje wpisu `ODRZUCONA`.
  Na apelacji nie da się wykazać, że teza była rozważona → naruszenie R8, ryzyko zarzutu
  nienależytej staranności.
- **Wzorzec:** każda decyzja integracji (PRZYJĘTA/FLAGOWANA/ODRZUCONA) i każdy eksport ma
  swój wpis z czasem, autorem, przyczyną i hashem.

---

## 9. POWIĄZANIA

- Schemat master vault: [`_vault-master-schema.md`](_vault-master-schema.md)
- Katalog akt: [`danaco-index-schema.md`](danaco-index-schema.md)
- Wersjonowanie: [`versioning.md`](versioning.md)
- Narzędzie zapisu: `../orchestrator/tools/danaco-tool-orchestrator-log.md`
- Kontrakt orchestratora (SEKCJA 6): `../contracts/danaco-contract-orchestrator.md`
- TBD: `../tbd/tbd-06-vault-json-schema.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
