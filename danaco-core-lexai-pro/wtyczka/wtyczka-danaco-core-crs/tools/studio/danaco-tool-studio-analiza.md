---
name: danaco-tool-studio-analiza
description: >-
  Kontrakt API narzędzia studio_analiza_prawna (RW), wyłącznie etap redakcja. Generuje brandowany PDF „Danaco Core — Analiza prawna” z sekcji analiza (wymagane: analiza.streszczenie, reszta opcjonalna, uzupełniana z .danaco-index). Wyjście: dokument, wersja (int), sciezka/pdf, format, degradacja_pdf, sha256, walidacja{braki_miekkie, jakosc_tresci}. Brak streszczenia → BRAK_KONTRAKTU_ARTEFAKTU (blokujący). Słaba jakość mostu argumentacyjnego jest RAPORTOWANA w walidacji, NIE blokuje renderu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-studio-analiza — specyfikacja API

---

## 1. Rola i cel

Narzędzie **generowania brandowanego dokumentu „Danaco Core — Analiza prawna"** (PDF do
katalogu `danaco-canvas/`) z ustrukturyzowanych danych pojedynczego modułu. To uniwersalny
**artefakt-nośnik analizy**: składa streszczenie, podstawy LEX, subsumpcję, dekonstrukcję
linii, ujęcie kreatywne, kontrargumentację i rekomendację w jeden czytelny dokument na
papierze firmowym. Jest zwornikiem studia — kanałem, którym wynik rozumowania prawniczego
materializuje się w postać prezentowalną operatorowi i sądowi.

> **Strumień A — artefakt Danaco (TYPE 3).** Analiza prawna należy do strumienia artefaktów Danaco
> (TYPE 1–5, obok m.in. Draftu pisma TYPE 5, spec `draft_pisma.md (A–G)`) i nosi wspólny branding
> wizualny **Danaco Core CRS** (szablon brandingowy + logo). To **nie** jest Pismo procesowe operatora
> (TYPE 6) — Pismo procesowe na wizualnym DOCX operatora produkuje krok PISMO PROCESOWE M5 osobnym
> torem, napisane z zatwierdzonego Draftu pisma (nie 1:1) (por. `./danaco-tool-studio-artefakt.md`,
> `dokument="pismo"`). Branding tej analizy = zawsze Danaco.

### Metodyka prawnicza

Analiza prawna to nie luźny zbiór uwag — to **zwarty wywód**: od stanu faktycznego, przez
podstawę normatywną i jej wykładnię, po wniosek i rekomendację działania. Struktura
narzędzia (streszczenie → lex → subsumpcja → dekonstrukcja → kreatywna → contra → wnioski →
rekomendacja) odwzorowuje **dyscyplinę opinii prawnej**: każdy wniosek poprzedzony jest
podstawą (LEX) i subsumpcją (kotwica 5-elementowa), a przed rekomendacją staje sekcja
*contra* — antyteza, która testuje własną linię (zalążek konfrontacji SAD). Sekcja
*kreatywna* otwiera pole na argumenty nieoczywiste, ale zawsze zakotwiczone w normie.
Artefakt jest brandowany, bo trafia na zewnątrz — musi spełniać standard formy. Twardo
wymagane jest wyłącznie `analiza.streszczenie` (bez niego render nie powstaje); pozostałe
sekcje są oczekiwane, ale ich brak lub słaba jakość mostu argumentacyjnego trafia do
raportu walidacji — **nie blokuje** wygenerowania PDF (patrz §4–§5).

---

## 2. Pozycja w pipeline

| Etap / komponent | Użycie |
|---|---|
| `redakcja` (WYŁĄCZNY właściciel) | materializacja analizy modułu do PDF brandowego |
| `studio` | uniwersalny artefakt dla wyników Zarzuty/Koszty/Egzekucja/Proof/Terminy/Orzecznictwo |
| orchestrator (eksport) | PDF jako KANAŁ 1 (operator); rejestracja wersji+hash → KANAŁ 2 |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Opis |
|---|---|---|---|
| `katalog_sprawy` | string (path) | TAK | katalog repo sprawy (gdzie powstanie `danaco-canvas/`) |
| `sygnatura` | string | TAK | sygnatura sprawy (identyfikacja artefaktu) |
| `analiza` | dict | TAK | dane analizy — **twardo wymagane wyłącznie `streszczenie`**, reszta opcjonalna (struktura niżej) |

Struktura `analiza` (tylko `streszczenie` jest twardym wymogiem; pozostałe pola są
oczekiwane — ich brak trafia do raportu walidacji, nie blokuje renderu):

```json
{
  "streszczenie": "…",
  "lex": [ { "norma": "art. 471 KC", "tresc": "…", "pinpoint": "…" } ],
  "subsumpcja": [ { "norma": "…", "prog": "…", "fakt": "…", "dowod": "…", "skutek": "…" } ],
  "dekonstrukcja": "…rozbiór linii przeciwnika…",
  "kreatywna": "…argumenty nieoczywiste…",
  "contra": "…antyteza / kontrargumentacja…",
  "wnioski": "…",
  "rekomendacja": "…"
}
```

## 4. Wyjście (koperta)

Pole `dane` — realne nazwy pól silnika (`dokument`, nie `artefakt`; `sha256`, nie `hash`;
`wersja` jest liczbą porządkową, NIE znacznikiem czasu; brak pola `zarejestrowano_index`):

```json
{
  "dokument": "analiza_prawna",
  "wersja": 3,
  "sciezka": "/srv/danaco/sprawy/2026-0142/danaco-canvas/analiza_prawna_v3.pdf",
  "format": "pdf",
  "degradacja_pdf": false,
  "pdf": "/srv/danaco/sprawy/2026-0142/danaco-canvas/analiza_prawna_v3.pdf",
  "sha256": "9f2c…",
  "walidacja": {
    "braki_miekkie": [],
    "znormalizowano": [],
    "jakosc_tresci": { "dostepne": true, "plaskie": false }
  }
}
```

`pdf` i `sciezka` niosą tę samą wartość (`pdf` to alias wsteczno-zgodny). Gdy LibreOffice/
Word są niedostępne, `degradacja_pdf=true`, `format` to `docx` (nie `pdf`), a `dane` zyskuje
dodatkowe pole `ostrzezenie` — render **nie jest blokowany**, artefakt po prostu nie jest PDF.

---

## 5. Błędy

Kontrakt jakości treści (most argumentacyjny, sekcje oczekiwane) jest **raportowany w
`walidacja.braki_miekkie`, NIE blokujący** — nie ma tu żadnego kodu błędu typu „placeholder":

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BRAK_KONTRAKTU_ARTEFAKTU` | brak sekcji `analiza` lub `analiza.streszczenie` (jedyne twarde wymogi) | uzupełnij `analiza.streszczenie`, ponów |
| `BRAK_UPRAWNIEN_ZAPISU` | wywołanie spoza scope zapisu (token RO) | wymagany scope `danaco.write` |
| `BLAD_WEWNETRZNY` | nieoczekiwany wyjątek silnika | powtórz raz, eskaluj jeśli się powtarza |

---

## 6. Kontrakt I/O

- Idempotentność: **NIE** (każde wywołanie = nowa wersja + wpis index).
- Timeout: 60 000 ms.
- Retry: NIE automatycznie (efekt uboczny — wersjonowanie).
- Efekty uboczne: zapis PDF do `danaco-canvas/`, rejestracja wersji+hash w `.danaco-index`.

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| SA-1 | **WYŁĄCZNIE redakcja** — żaden inny etap nie wywołuje studia (rozdział: analiza powstaje wcześniej, studio ją *redaguje*). |
| SA-2 | Twardy wymóg to wyłącznie `analiza.streszczenie` — brak pozostałych sekcji (lex, subsumpcja, dekonstrukcja...) lub słaby most argumentacyjny NIE blokują renderu, trafiają do `walidacja.braki_miekkie`. Nie licz na blokadę — sprawdź raport sam. |
| SA-3 | Każda sekcja `lex`/`subsumpcja` musi nieść pinpoint (prowenancja, bramka 3) — narzędzie tego nie egzekwuje twardo, to dyscyplina agenta. |
| SA-4 | RW: wymaga scope zapisu — token RO dostaje `BRAK_UPRAWNIEN_ZAPISU`. |
| SA-5 | Artefakt jest brandowany → trafia na zewnątrz → standard formy jest odpowiedzialnością agenta, nie twardą blokadą narzędzia. |

---

## 8. Zależności

- **Engine:** `studio.analiza_prawna` (`danaco_studio/`).
- **Repo:** zapis do `danaco-canvas/`, rejestracja w `.danaco-index`.
- **Assets:** szablon brandowy + logo (`assets/`).
- **LEX:** dane `lex`/pinpointy pochodzą z bazy (bramka 3).
- **Orchestrator:** PDF → KANAŁ 1; wersja+hash → KANAŁ 2 / `danaco-log`.

---

## 9. Treść learningowa

**Wzorzec „studio redaguje, nie myśli":** analiza merytoryczna powstaje na etapach
wcześniejszych (subsumpcja, sad, moduły specjalistyczne). Studio **składa** ją w formę — nie
jest miejscem tworzenia argumentu. Dlatego należy wyłącznie do redakcji: separacja
*rozumowania* od *redagowania* chroni jakość obu.

**Pułapka „narzędzie mnie ochroni":** artefakt brandowy z niedopracowaną treścią (płaska
argumentacja, brakujące sekcje) **nie jest blokowany** przez narzędzie — trafia tylko do
`walidacja.braki_miekkie` w odpowiedzi i do `.danaco-index`. Render PDF się wykona mimo to.
Sprawdzaj raport walidacji sam, zanim uznasz artefakt za gotowy do wysłania — brak błędu w
kopercie nie znaczy „treść jest kompletna".

**Wzorzec „contra przed rekomendacją":** sekcja *contra* (antyteza) musi poprzedzać
rekomendację — to dyscyplina samokrytyki. Rekomendacja, która nie przeszła przez własną
kontrargumentację, jest życzeniowa. To metodyczny most do etapu SAD (konfrontacja PETL).

---

## 10. Powiązania

- `./danaco-tool-studio-artefakt.md` — pozostałe typy artefaktów (mapa/karta/memorandum).
- `./danaco-tool-studio-render.md` — dostosowanie widoku do audytorium.
- `./danaco-tool-docx-pdf.md` — finalna konwersja na papier brandowy.
- `../lex/danaco-tool-lex-wiernosc.md` — wierność pinpointów (bramka 3).
- `../../stages/redakcja/` — wyłączny etap-właściciel studia.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
