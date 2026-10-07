---
name: danaco-tool-hash
description: >-
  Kontrakt API narzędzia tools_hash (RO): liczy SHA-256 dowolnego pliku sprawy jako dowód integralności — ten sam hash potwierdza, że dokument jest bit-w-bit tożsamy z wniesionym, różny sygnalizuje podmianę. Wejście: sciezka (bez ograniczenia rozszerzenia). Wyjście: sciezka, sha256, bajty — nazwa algorytmu jest częścią nazwy pola, nie osobnym atrybutem. Orchestrator wpina hash_integ do wpisu eksportowego danaco-log jako dowód zgodności treści wysłanej z zatwierdzoną — fundament chain of custody, wsparcie bramki 3.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-hash — specyfikacja API

---

## 1. Rola i cel

Narzędzie **sumy kontrolnej dokumentu** — liczy SHA-256 dowolnego pliku. Służy
**prowenancji źródeł** i **teście integralności**: ten sam hash dowodzi, że dokument w
aktach jest bit-w-bit tym samym, który wniesiono; różny hash sygnalizuje podmianę lub
modyfikację. Jest cichym filarem audytowalności całego pipeline — orchestrator wpina hash
do `danaco-log` przy eksporcie (inwariant integralności artefaktu).

### Metodyka prawnicza

Tożsamość dokumentu jest przesłanką jego mocy dowodowej. Gdy strona przeciwna zarzuca, że
„to nie jest ta umowa, którą podpisano", odpowiedzią jest **niezmienność cyfrowego odcisku**.
Hash realizuje też wymóg `danaco-log` (R8 — dziennik decyzji): wpis eksportowy niesie
`hash_integ` jako dowód, że treść wysłana == treść zatwierdzona. W łańcuchu pochodzenia
dowodu (chain of custody) hash jest pieczęcią: od wniesienia, przez przetworzenie, po
eksport — każdy etap może zweryfikować, że pracuje na nienaruszonym pliku. To
techniczny odpowiednik zasady wierności źródła leżącej u podstaw bramki 3.

---

## 2. Pozycja w pipeline

| Etap / komponent | Użycie |
|---|---|
| `akta` | pieczęć prowenancji wniesionych załączników |
| orchestrator (eksport) | `hash_integ` we wpisie `danaco-log` (1 eksport = 1 wpis) |
| `danaco-vault` / wersjonowanie | identyfikacja wersji pliku prawdy |
| `redakcja` | hash finalnego artefaktu (PDF) dla kanału wyjścia |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Opis |
|---|---|---|---|
| `sciezka` | string (path) | TAK | ścieżka do dowolnego pliku |

Format wejścia: **path**. Walidacja istnienia PRZED czytaniem (jak `tools_diff`),
bez ograniczenia rozszerzenia.

```json
{ "sciezka": "/srv/danaco/sprawy/2026-0142/canvas/pismo_final.pdf" }
```

## 4. Wyjście (koperta)

Pole `dane` — dokładne nazwy pól silnika, bez osobnego pola `algorytm`:

```json
{
  "sciezka": "/srv/danaco/sprawy/2026-0142/canvas/pismo_final.pdf",
  "sha256": "9f2c…(64 hex)…a1",
  "bajty": 248113
}
```

---

## 5. Błędy

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BRAK_PLIKU` | ścieżka nie istnieje | przerwij, zgłoś braki |
| `BLAD_WEWNETRZNY` | brak praw odczytu / błąd I/O (brak dedykowanego kodu, ten sam ogólny) | eskaluj problem środowiska, powtórz raz |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK** (deterministyczny dla tej samej zawartości).
- Timeout: 30 000 ms.
- Retry: NIE.
- Efekty uboczne: brak (RO).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| HS-1 | Hash liczony z **zawartości binarnej** — różne formaty tej samej treści dają różny hash (to cecha, nie błąd). |
| HS-2 | `hash_integ` we wpisie eksportowym `danaco-log` jest **obowiązkowy** (R8). |
| HS-3 | Zmiana hashu między etapami bez zarejestrowanej operacji = sygnał `ERROR` (możliwa podmiana). |
| HS-4 | Hash NIE szyfruje i NIE chroni treści — to wyłącznie odcisk integralności. |

---

## 8. Zależności

- **Repo:** dowolny plik sprawy.
- **Engine:** `narzedzia.hash_pliku` (hashlib SHA-256).
- **Orchestrator:** konsument hashu (`hash_integ` → `danaco-log`).
- **LEX/Hub:** brak bezpośredniej.

---

## 9. Treść learningowa

**Wzorzec „pieczęć przy każdym przejściu":** policz hash przy wniesieniu, przy eksporcie i
przy każdym istotnym przejściu odpowiedzialności. Zgodność hashu to dowód, że nikt
(przypadkiem ani celowo) nie zmienił pliku. To tania asekuracja o ogromnej wartości
audytowej na apelacji.

**Wzorzec „integralność eksportu":** orchestrator przy eksporcie liczy hash treści
wchodzącej i wychodzącej — jeśli się różnią bez powodu, eksport jest `ZABLOKOWANY`. To
realizacja testu integralności (treść zatwierdzona == treść wysłana).

**Pułapka „hash to bezpieczeństwo":** hash NIE chroni poufności ani nie uwierzytelnia
nadawcy — to tylko odcisk zawartości. Do autentyczności potrzeba podpisu/łańcucha
pochodzenia; hash jest jednym z jego ogniw, nie całością.

---

## 10. Powiązania

- `./danaco-tool-diff.md` — porównanie treści (gdy hashe różne — co konkretnie się zmieniło).
- `../../orchestrator/tools/danaco-tool-orchestrator-log.md` — `hash_integ` we wpisie eksportowym.
- `../../vault/` — wersjonowanie plików prawdy.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
