---
name: danaco-tool-studio-artefakt
description: >-
  Kontrakt API narzędzia studio_artefakt (RW), wyłącznie etap redakcja. Dyspozytor DOCX/PDF dla dokument in {analiza_prawna, mapa_sprawy, karta_kontrolna, memorandum, draft}, TYPE 1-5, branding Danaco. Parametr branding NIE istnieje w realnym kontrakcie — dobór jest sztywny per typ, wewnętrzny. pismo (TYPE 6, DOCX operatora) NIE jest tu obsługiwane — osobny mechanizm (studio_draft). Wejście: dokument, katalog sprawy, sygnatura, ctx. Wyjście: dokument, wersja (int), sciezka/pdf, sha256, walidacja (braki miękkie raportowane, nieblokujące).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-studio-artefakt — specyfikacja API

---

## 1. Rola i cel

Narzędzie **generowania artefaktu DOCX/PDF** dla **TYPE 1–5, wyłącznie branding Danaco Core
CRS**: `karta_kontrolna` (TYPE 1, alias kanoniczny `karta_sprawy`), `mapa_sprawy` (TYPE 2),
`analiza_prawna` (TYPE 3), `memorandum` (TYPE 4), `draft` (TYPE 5 — Draft pisma, alias
kanoniczny `draft_pisma`, spec treści `draft_pisma.md (A–G)`, z watermarkiem „DRAFT — do
zatwierdzenia", podgląd do akceptacji operatora). Branding Danaco jest dla tych typów
**hardcoded** (szablon brandingowy + `danaco_logo`) — narzędzie NIE ma parametru wyboru
brandingu, dobór jest wewnętrzny i sztywny per `dokument`.

> **Pismo procesowe (TYPE 6) NIE jest obsługiwane przez to narzędzie.** `dokument="pismo"`
> nie istnieje w kontrakcie tego narzędzia — jedyne prawidłowe wartości to `analiza_prawna`,
> `mapa_sprawy`, `karta_kontrolna`/`karta_sprawy`, `memorandum`, `draft`/`draft_pisma`. Pismo
> procesowe na wizualnym DOCX operatora, napisane/rozwinięte z zatwierdzonego Draftu pisma
> (NIE 1:1), powstaje przez **osobny mechanizm** (narzędzie `studio_draft`, poza zakresem tej
> specyfikacji) — nie przez wywołanie tego narzędzia z innym `dokument`.

To **dyspozytor artefaktów** studia — jednym wywołaniem, parametryzowanym typem dokumentu,
materializuje wybrany produkt do `danaco-canvas/` i rejestruje jego wersję + hash w `.danaco-index`.
Tam, gdzie `studio-analiza` jest wyspecjalizowane w analizie prawnej, to narzędzie obejmuje
**pozostałe cztery typy artefaktów Danaco** (TYPE 1, 2, 4, 5) z tym samym brandingiem.

### Metodyka prawnicza

Różne momenty sprawy wymagają różnych nośników wiedzy:
- **karta sprawy / karta_kontrolna** — syntetyczny obraz statusu i ryzyk (dla operatora);
- **mapa_sprawy** — graf relacji: strony, roszczenia, dowody, terminy (orientacja w aktach);
- **analiza_prawna** — pełny wywód normatywny (jak w `studio-analiza`);
- **memorandum** — dokument decyzyjny / „na salę" (rekomendacja działania).

Macierz **etap × artefakt** (P9) przypisuje, który artefakt powstaje na którym etapie — to
nie dowolność, lecz reguła: np. mapa sprawy domyka etap `akta`, memorandum wieńczy
`strategia`. Autorem treści jest orchestrator (synteza przesianych wyników); studio
**redaguje** ją w formę. Każdy artefakt brandowany trafia na zewnątrz → standard formy
bezwzględny (zero placeholderów, zero błędów technicznych).

---

## 2. Pozycja w pipeline (macierz etap × artefakt — P9)

| Artefakt | TYPE | Branding / szablon | Domyślny etap powstania | Odbiorca |
|---|---|---|---|---|
| `karta_kontrolna` (alias `karta_sprawy`) | 1 | Danaco Core CRS | `akta` / `case` | operator (status, ryzyka) |
| `mapa_sprawy` | 2 | Danaco Core CRS | `akta` | operator / orientacja |
| `analiza_prawna` | 3 | Danaco Core CRS | `subsumpcja` / moduły | sąd / kancelaria |
| `memorandum` | 4 | Danaco Core CRS | `strategia` / `sad` | decydent („na salę") |
| `draft` (alias `draft_pisma`) | 5 | Danaco Core CRS + watermark (spec `draft_pisma.md (A–G)`) | `redakcja` (M5, krok DRAFT PISMA) | operator (akceptacja wewnętrzna) |

Pismo procesowe (TYPE 6, wizualny DOCX operatora) **NIE jest generowane przez to narzędzie**
— to zadanie osobnego mechanizmu (`studio_draft`), poza tabelą powyżej. Wyłączny wykonawca
renderu dla TYPE 1–5: **redakcja**. Branding jest wewnętrzny i identyczny (Danaco Core CRS)
dla wszystkich pięciu typów obsługiwanych tu — nie ma parametru wyboru brandingu.

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Opis |
|---|---|---|---|
| `dokument` | string (enum) | TAK | `analiza_prawna` / `mapa_sprawy` / `karta_kontrolna` (alias `karta_sprawy`) / `memorandum` / `draft` (alias `draft_pisma`) — TYLKO te wartości, `pismo` NIE jest obsługiwany (patrz §1) |
| `katalog_sprawy` | string (path) | TAK | katalog repo sprawy |
| `sygnatura` | string | TAK | sygnatura sprawy |
| `ctx` | dict \| null | NIE | dane dokumentu (treść artefaktu); struktura zależna od typu |

Uwaga: **nie ma parametru `branding`** w realnym kontrakcie — wcześniejsza wersja tego
dokumentu opisywała pole, które nie istnieje w sygnaturze narzędzia.

> Uwaga: parametr `ctx` (dane dokumentu) jest częścią publicznego kontraktu narzędzia —
> celowo przesłania ServerContext domknięcia; ciało go nie potrzebuje.

```json
{ "dokument": "mapa_sprawy", "katalog_sprawy": "/srv/danaco/sprawy/2026-0142", "sygnatura": "2026-0142", "ctx": { "strony": ["…"], "roszczenia": ["…"], "dowody": ["…"] } }
```

## 4. Wyjście (koperta)

Pole `dane` — realne nazwy pól silnika (jak w `danaco-tool-studio-analiza`; `dokument`, nie
`artefakt`; `sha256`, nie `hash`; `wersja` to liczba porządkowa, nie znacznik czasu; brak
pola `zarejestrowano_index`):

```json
{
  "dokument": "mapa_sprawy",
  "wersja": 2,
  "sciezka": "/srv/danaco/sprawy/2026-0142/danaco-canvas/mapa_sprawy_v2.pdf",
  "format": "pdf",
  "degradacja_pdf": false,
  "pdf": "/srv/danaco/sprawy/2026-0142/danaco-canvas/mapa_sprawy_v2.pdf",
  "sha256": "a71b…",
  "walidacja": { "braki_miekkie": [], "znormalizowano": [], "jakosc_tresci": { "dostepne": false } }
}
```

`jakosc_tresci.dostepne=false` dla typów bez sekcji analitycznych typu prozy (np. `mapa_sprawy`
opiera się na strukturach state/register/ledger, nie na wolnym tekście do oceny mostu).

---

## 5. Błędy

Braki treściowe (poza dwoma twardymi wymogami niżej) **nie blokują** renderu — trafiają do
`walidacja.braki_miekkie`:

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BLAD_WEWNETRZNY` | `dokument` spoza zbioru {`analiza_prawna`, `mapa_sprawy`, `karta_kontrolna`/`karta_sprawy`, `memorandum`, `draft`/`draft_pisma`} — brak dedykowanego kodu dla nieznanego typu | dobierz właściwy typ artefaktu z listy w §3 |
| `BRAK_KONTRAKTU_ARTEFAKTU` | brak twardo wymaganej sekcji: `state` dla `karta_kontrolna`/`mapa_sprawy`; `analiza`+`analiza.streszczenie` dla `analiza_prawna`; **brak twardych wymogów** dla `memorandum` i `draft` | uzupełnij sekcję wskazaną w `szczegoly.braki` |
| `BRAK_UPRAWNIEN_ZAPISU` | wywołanie spoza scope zapisu (token RO) | wymagany scope `danaco.write` |

---

## 6. Kontrakt I/O

- Idempotentność: **NIE** (nowa wersja + wpis index per wywołanie).
- Timeout: 60 000 ms.
- Retry: NIE automatycznie.
- Efekty uboczne: zapis PDF/DOCX do `danaco-canvas/`, rejestracja wersji+hash w `.danaco-index`.

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| SR-1 | **WYŁĄCZNIE redakcja** wywołuje studio (rozdział: treść tworzą etapy wcześniejsze, studio redaguje). |
| SR-2 | Typ artefaktu musi zgadzać się z macierzą etap×artefakt (P9) — nie generuj memorandum na etapie `case`. |
| SR-3 | Braki treściowe (poza `state` dla karty/mapy, `analiza.streszczenie` dla analizy) **nie blokują** renderu — trafiają do `walidacja.braki_miekkie`. Sprawdzaj raport sam, nie licz na twardą blokadę. |
| SR-4 | Autor treści = orchestrator (synteza); studio to wykonawca formy. |
| SR-5 | RW — token RO dostaje `BRAK_UPRAWNIEN_ZAPISU`. |
| SR-6 | To narzędzie generuje **wyłącznie TYPE 1–5** na brandingu Danaco Core CRS. Pismo procesowe (TYPE 6, wizualny DOCX operatora) NIE jest osiągalne przez żadną wartość `dokument` tutaj — nie próbuj `dokument="pismo"`, użyj `studio_draft`. |

---

## 8. Zależności

- **Engine:** `studio.generuj` (`danaco_studio/`).
- **Repo:** `danaco-canvas/`, `.danaco-index`.
- **Assets:** szablon + logo (`assets/`).
- **Orchestrator:** autor treści (synteza), eksporter (KANAŁ 1/2).
- **LEX:** pinpointy w treści (bramka 3, gdy artefakt zawiera cytaty).

---

## 9. Treść learningowa

**Wzorzec „macierz etap×artefakt" (P9):** artefakt nie powstaje, kiedy się komuś zachce —
powstaje wtedy, gdy etap go domyka. Mapa sprawy wieńczy `akta` (mamy obraz akt), memorandum
wieńczy `strategia`/`sad` (mamy rekomendację po konfrontacji). Generowanie artefaktu poza
swoim etapem to przedwczesna materializacja niedojrzałej treści.

**Wzorzec „autor = orchestrator, wykonawca = studio":** treść artefaktu to **synteza
przesianych wyników** dokonana przez orchestratora. Studio tej syntezy nie robi — przyjmuje
gotowe dane (`ctx`) i nadaje im formę brandową. To dlatego studio jest „głupie i wierne":
jego inteligencja to forma, nie treść.

**Pułapka „jeden artefakt na wszystko":** karta kontrolna ≠ analiza prawna ≠ memorandum.
Każdy ma innego odbiorcę i inny rygor. Wciśnięcie pełnej analizy w kartę kontrolną zaciemnia
status; streszczenie analizy do karty gubi wywód. Dobierz typ do odbiorcy i etapu.

**Pułapka „to narzędzie zrobi też pismo procesowe":** nie zrobi. Draft pisma (TYPE 5) i
Pismo procesowe (TYPE 6) mają wspólną strukturę treści A–G, ale **różny mechanizm i różną
papeterię**: Draft pisma powstaje tu, na brandingu Danaco, jako podgląd do akceptacji
wewnętrznej; Pismo procesowe — napisane/rozwinięte z zatwierdzonego Draftu (NIE 1:1), na
wizualnym DOCX operatora — powstaje przez `studio_draft`, osobne narzędzie z osobnym
kontraktem wejścia (profil pisma, komparycja, petitum, uzasadnienie). Nie szukaj `dokument`
o wartości `pismo` w tym narzędziu — nie istnieje.

---

## 10. Powiązania

- `./danaco-tool-studio-analiza.md` — wyspecjalizowana analiza prawna.
- `./danaco-tool-studio-render.md` — dostosowanie do audytorium.
- `./danaco-tool-docx-pdf.md` — konwersja na papier brandowy.
- `../../components/` — warstwa artefaktów (strumień A: artefakty Danaco TYPE 1–5; strumień B: pismo operatora TYPE 6; P9).
- `../../stages/redakcja/` — wyłączny etap-właściciel.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
